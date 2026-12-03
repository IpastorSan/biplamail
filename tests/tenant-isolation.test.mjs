import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import * as z from "zod";
import { activate, addLiveWebsiteDomain, addVerifiedDomain, anonymous, as, callApi, catchNotFound, catchRedirect, mockStripe, signIn, startTestApp } from "./helpers/app.mjs";

// Tenant isolation over everything, not by example. Alpha and Bravo each have one of everything. Bravo then calls every
// action of the registry, on every surface (REST, MCP, the dashboard), with each of Alpha's IDs in turn, and every route
// and signed link that takes one. Each call has to refuse, answer without anything of Alpha's in it, leave Alpha's data
// exactly as it was and leave nothing in Bravo's account that points at Alpha's. Fields, actions and routes are found
// on their own: a new one fails here until it's covered or said not to take an ID, with the reason.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
// A reader of both newsletters, at the same address.
const SHARED_READER = "shared-reader@example.org";
const PENDING_READER = "pending-reader@example.org";
const DORMANT_READER = "dormant-reader@example.org";

// What an ID-taking field points at: one of the fixtures each account has. Alpha's first value goes to every surface,
// the others (a slug for an ID, an address for a contact) to one.
const RESOURCE_KINDS = {
	newsletters: "newsletter",
	campaigns: "campaign",
	authors: "author",
	contacts: "contact",
	imports: "import",
	segments: "segment",
	domains: "domain",
	"api-keys": "apiKey",
	"connected-apps": "connectedApp",
};
const SLUG_KINDS = { newsletters: "newsletterSlug", campaigns: "archiveSlug" };

// The resource an action's path names: the one its {id} belongs to, else its first segment.
function getResource(action) {
	const parts = action.http.path.split("/").filter(Boolean);
	const at = parts.indexOf("{id}");
	return at > 0 ? parts[at - 1] : parts[0];
}

const ID_FIELDS = {
	id: (action) => RESOURCE_KINDS[getResource(action)],
	slug: (action) => SLUG_KINDS[getResource(action)],
	archiveSlug: "archiveSlug",
	newsletter: "newsletter",
	memberId: "member",
	segment: "segment",
	"filter.segment": "segment",
	inSegments: "segment",
	groups: "sectionGroup",
	contact: "contact",
	contacts: "contact",
	author: "author",
	importId: "import",
	ids: "notification",
	key: "field",
	image: "upload",
	domain: "domainName",
	host: "websiteHost",
	fromEmail: "senderAddress",
};

// Fields that name nothing of an account's, by why. A path ending in .* covers everything under it.
const DATA_FIELDS = {
	"text, numbers, dates and choices the action stores or filters by in the caller's own data": [
		"additional",
		"all",
		"archiveEnabled",
		"audienceLimit",
		"checkTips",
		"conditions.*",
		"consent",
		"content",
		"contentType",
		"days",
		"description",
		"duplicates",
		"fields",
		"fileName",
		"filter",
		"filter.search",
		"filter.signedUpBefore",
		"filter.signedUpSince",
		"filter.source",
		"filter.status",
		"filter.tag",
		"firstName",
		"format",
		"from",
		"includeRanks",
		"interval",
		"isDefault",
		"label",
		"language",
		"level",
		"limit",
		"match",
		"name",
		"period",
		"pinned",
		"plan",
		"postalAddress",
		"previewText",
		"publishTo",
		"query",
		"requireConfirmation",
		"resubscribe",
		"revision",
		"role",
		"saveAsDefault",
		"scheduledAt",
		"search",
		"showInEmails",
		"showOnWeb",
		"signedUpBefore",
		"signedUpSince",
		"socialLinks",
		"source",
		"status",
		"subject",
		"tag",
		"tags",
		"timeZone",
		"title",
		"total",
		"type",
		"until",
		"fromName",
	],
	"a newsletter's settings, stored on the caller's own newsletter": [
		"author.*",
		"cleanup.*",
		"confirmation.*",
		"customCode",
		"lastChance.*",
		"notifications.*",
		"signupForm.*",
		"theme.*",
		"welcome.*",
	],
	"another service's IDs, which the newsletter's website loads": ["analytics.*"],
	"email addresses, not contacts: who gets a test, joins a team or signs up, and an author's or reply address": ["email", "emails", "replyTo", "to"],
	"rows of a file the caller imports into their own newsletter": ["contacts.*"],
	"a picture by its public https:// link, which any page can show": ["imageUrl", "url", "base64"],
	"a position in the caller's own list, which its query stays in": ["cursor"],
	"where a contact signed up from, which the caller says": ["ip"],
};
// Data fields whose description says ID, and aren't one of Biplamail's.
const OUTSIDE_IDS = new Set(["analytics.googleAnalytics", "analytics.googleTagManager", "analytics.metaPixel"]);

const REFUSED = ["not_found", "forbidden"];
// What a call with another account's value answers, when it isn't not found: values the whole platform shares, where
// another account's is taken, and values the action checks against the caller's own data.
const EXPECTED = {
	domainName: ["conflict"],
	websiteHost: ["conflict"],
	newsletterSlug: ["conflict"],
	archiveSlug: ["conflict"],
	senderAddress: ["sender_not_allowed"],
	upload: ["validation_failed"],
};
// Fields where the action answers whoever's value it gets, with why that's right: it picks among the caller's own data,
// which another account's ID matches none of, or it's about a value the whole platform shares.
const ANSWERS = {
	"mark_notifications_read.ids": "marks the caller's notifications with these IDs: none",
	"clear_notifications.ids": "clears the caller's notifications with these IDs: none",
	"update_contacts_status.contacts": "changes the caller's contacts among these: none",
	"tag_contacts.contacts": "tags the caller's contacts among these: none",
	"untag_contacts.contacts": "untags the caller's contacts among these: none",
	"delete_contacts.contacts": "deletes the caller's contacts among these: none",
	"search_contacts.inSegments": "says which of these of the caller's segments each contact is in: none",
	"count_section_readers.groups": "counts the readers of the caller's segments among these: none, with no name",
	"check_newsletter_slug.slug": "slugs are public addresses: it says this one is taken, which its website already shows",
	"create_campaign.archiveSlug": "takes a free variant of a slug that's taken (alpha-issue-2), never another account's",
};

// Inputs for actions whose example doesn't make a valid call with Bravo's IDs: b, Bravo's fixtures, and path, the field
// Alpha's value goes in next (none for the call with Bravo's own).
const IN_AN_HOUR = new Date(Date.now() + 3_600_000).toISOString();
const PICK_CONTACTS = (fields) => (b, path) => ({
	newsletter: b.newsletter[0],
	...(path === "filter.segment" ? { filter: {} } : { contacts: [b.contact[0]] }),
	...fields,
});
// contacts and filter pick the contacts one or the other, so they can't both be Alpha's in one call.
const ONE_ID_AT_A_TIME = new Set(["update_contacts_status", "tag_contacts", "untag_contacts", "delete_contacts"]);
const BASE_INPUTS = {
	schedule_campaign: (b) => ({ id: b.campaign[0], scheduledAt: IN_AN_HOUR }),
	add_contact: (b) => ({ newsletter: b.newsletter[0], email: "jane@example.com", consent: true }),
	update_contacts_status: PICK_CONTACTS({ status: "dormant" }),
	tag_contacts: PICK_CONTACTS({ tags: ["vip"] }),
	untag_contacts: PICK_CONTACTS({ tags: ["vip"] }),
	delete_contacts: PICK_CONTACTS({}),
	upload_image: () => ({ base64: Buffer.from(PNG).toString("base64"), fileName: "cover.png" }),
};

// Actions no call here can run, with the reason.
const NOT_RUN = {
	change_plan: "takes no ID: it asks Stripe about the caller's own customer (tests/billing.test.mjs)",
	open_billing_portal: "takes no ID: it asks Stripe about the caller's own customer (tests/billing.test.mjs)",
};

let app;
let m;
let alpha;
let bravo;
let alphaData;
let alphaMarkers;
let keys = [];
let keyIndex = 0;
let mcpId = 0;

function isDataField(path) {
	return Object.values(DATA_FIELDS).some((paths) => paths.some((entry) => entry === path || (entry.endsWith(".*") && path.startsWith(entry.slice(0, -1)))));
}

// Each leaf of an action's input: { path, description, isArray }.
function listLeaves(schema, path = "", isArray = false, leaves = []) {
	if (schema.anyOf) {
		for (const option of schema.anyOf) listLeaves(option, path, isArray, leaves);
	} else if (schema.type === "array" && schema.items) {
		listLeaves(schema.items, path, true, leaves);
	} else if (schema.type === "object" && schema.properties) {
		for (const [key, value] of Object.entries(schema.properties)) listLeaves(value, path ? `${path}.${key}` : key, false, leaves);
	} else if (path && !leaves.some((leaf) => leaf.path === path)) {
		leaves.push({ path, description: schema.description ?? "", isArray });
	}
	return leaves;
}

function getFields(action) {
	const schemas = [action.input, action.dashboardInput].filter(Boolean);
	return schemas.flatMap((schema) => listLeaves(z.toJSONSchema(schema, { io: "input" }))).map((leaf) => {
		const rule = ID_FIELDS[leaf.path];
		const kind = typeof rule === "function" ? rule(action) : rule;
		return { ...leaf, kind: kind ?? null, isClassified: Boolean(kind) || (rule === undefined && isDataField(leaf.path)) };
	});
}

function getAt(input, path) {
	return path.split(".").reduce((value, key) => value?.[key], input);
}

function setAt(input, path, value) {
	const [head, ...rest] = path.split(".");
	return { ...input, [head]: rest.length ? setAt(input[head] ?? {}, rest.join("."), value) : value };
}

function isRequired(action, path) {
	return !path.includes(".") && path in action.input.shape && !action.input.shape[path].safeParse(undefined).success;
}

// A valid call with Bravo's own IDs: the action's example, its ID fields Bravo's.
function getBaseInput(action, fields, field = null) {
	if (BASE_INPUTS[action.name]) return BASE_INPUTS[action.name](bravo.fixtures, field);
	let input = structuredClone(action.example);
	for (const { path, kind, isArray } of fields) {
		if (!kind || (getAt(input, path) === undefined && !isRequired(action, path))) continue;
		const value = bravo.fixtures[kind][0];
		input = setAt(input, path, isArray ? [value] : value);
	}
	return input;
}

// One call per Alpha value of each ID field, then one with all of them at once.
function getCases(action, fields) {
	const base = getBaseInput(action, fields);
	const idFields = fields.filter(({ kind }) => kind);
	const cases = idFields.flatMap(({ path, kind, isArray }) =>
		alpha.fixtures[kind].map((value, index) => ({
			label: `${path}: Alpha's ${kind}${index ? ` (#${index + 1})` : ""}`,
			input: setAt(getBaseInput(action, fields, path), path, isArray ? [value] : value),
			sent: [value],
			allowed: getAllowed(action, [{ path, kind }]),
			surfaces: index === 0 ? ["rest", "mcp", "dashboard"] : ["rest"],
		}))
	);
	if (idFields.length > 1 && !ONE_ID_AT_A_TIME.has(action.name)) {
		let input = base;
		for (const { path, kind, isArray } of idFields) input = setAt(input, path, isArray ? [alpha.fixtures[kind][0]] : alpha.fixtures[kind][0]);
		cases.push({
			label: "every ID field Alpha's",
			input,
			sent: idFields.map(({ kind }) => alpha.fixtures[kind][0]),
			allowed: getAllowed(action, idFields),
			surfaces: ["rest"],
		});
	}
	return { base, cases };
}

function getAllowed(action, fields) {
	const allowed = new Set();
	for (const { path, kind } of fields) {
		for (const code of EXPECTED[kind] ?? REFUSED) allowed.add(code);
		if (ANSWERS[`${action.name}.${path}`]) allowed.add("ok");
	}
	for (const code of REFUSED) allowed.add(code);
	return [...allowed];
}

function nextKey() {
	keyIndex = (keyIndex + 1) % keys.length;
	return keys[keyIndex];
}

function isScalar(value) {
	return value === null || ["string", "number", "boolean"].includes(typeof value);
}

// null when a query string can't carry the input (GET and DELETE take no body).
async function callRest(action, input) {
	const { method } = action.http;
	let path = action.http.path;
	const rest = { ...input };
	for (const [, param] of path.matchAll(/\{([a-zA-Z]+)\}/g)) {
		path = path.replace(`{${param}}`, encodeURIComponent(input[param]));
		delete rest[param];
	}
	const hasBody = method === "POST" || method === "PATCH";
	if (!hasBody && !Object.values(rest).every(isScalar)) return null;
	const query = hasBody ? "" : `?${new URLSearchParams(Object.entries(rest).map(([key, value]) => [key, String(value)]))}`;
	const response = await callApi(method, `/api/v1${path}${query}`, { key: nextKey(), ...(hasBody && { body: rest }) });
	if (response.status >= 400) return { code: response.body?.error?.code ?? String(response.status), message: response.body?.error?.message };
	return { output: response.body };
}

async function callMcp(action, input) {
	const request = new Request("http://localhost:3000/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2025-06-18",
			authorization: `Bearer ${nextKey()}`,
		},
		body: JSON.stringify({ jsonrpc: "2.0", id: ++mcpId, method: "tools/call", params: { name: action.name, arguments: input } }),
	});
	const text = await (await anonymous(() => m.mcpRoute.POST(request))).text();
	const body = JSON.parse(text.split("\n").find((line) => line.startsWith("data: "))?.slice(6) ?? text);
	if (body.error) return { code: "invalid_params", message: body.error.message };
	if (body.result.isError) return JSON.parse(body.result.content[0].text).error;
	return { output: body.result.structuredContent };
}

async function callDashboard(action, input) {
	const { output, failure } = await as(bravo, () => m.dashboard.runDashboardAction(action.name, input));
	return failure ? { code: failure.code, message: failure.message } : { output };
}

const SURFACES = { rest: callRest, mcp: callMcp, dashboard: callDashboard };

// Everything stored for an account or its owner, as JSON.
async function readAccountData(user) {
	const ids = [user.accountId, user.userId].flatMap((id) => [new mongoose.Types.ObjectId(String(id)), String(id)]);
	const filter = { $or: ["accountId", "_id", "userId", "ownerId"].map((field) => ({ [field]: { $in: ids } })) };
	const { db } = mongoose.connection;
	const names = (await db.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name).sort();
	const found = await Promise.all(names.map((name) => db.collection(name).find(filter).sort({ _id: 1 }).toArray()));
	return JSON.parse(JSON.stringify(Object.fromEntries(names.map((name, index) => [name, found[index]]).filter(([, docs]) => docs.length > 0))));
}

// Alpha's IDs, and the word every one of its texts carries, in text that isn't what the caller sent: an address goes
// with its domain.
function findAlpha(text, sent = [], { ids = true, words = true } = {}) {
	let rest = text;
	for (const value of sent.flatMap((value) => [String(value), String(value).split("@")[1]]).filter(Boolean)) rest = rest.split(value).join("");
	const found = ids ? alphaMarkers.filter((marker) => rest.includes(marker)) : [];
	return words && /alpha/i.test(rest) ? [...found, "alpha"] : found;
}

function collectIds(value, ids = new Set()) {
	if (typeof value === "string" && /^[a-f0-9]{24}$/.test(value)) ids.add(value);
	else if (value && typeof value === "object") for (const item of Object.values(value)) collectIds(item, ids);
	return ids;
}

async function upload(user) {
	const request = new Request("http://localhost:3000/api/uploads", {
		method: "POST",
		headers: { "content-type": "image/png", "x-file-name": "cover" },
		body: PNG,
	});
	const response = await as(user, () => m.uploadsRoute.POST(request));
	assert.equal(response.status, 200);
	return (await response.json()).url;
}

// One of everything, through the actions where there's one, named after the account so its texts carry its tag.
async function seed(user, tag) {
	const run = async (name, input) => {
		const { output, failure } = await as(user, () => m.dashboard.runDashboardAction(name, input));
		assert.ok(output, `${tag} ${name}: ${failure?.message}`);
		return output;
	};
	const { accountId } = user;
	const domain = `${tag}-mail.com`;
	const host = `news.${tag}-site.com`;
	const newsletter = await run("create_newsletter", { name: `${tag} letter`, slug: `${tag}-letter`, postalAddress: `${tag} Ltd, 1 Main St, Paris`, language: "en" });
	await addVerifiedDomain(user, domain);
	const domainDoc = await m.Domain.findOne({ accountId, domain }).lean();
	await addLiveWebsiteDomain(user, host, newsletter.id);
	await run("update_newsletter", { id: newsletter.id, fromEmail: `hello@${domain}` });
	const author = await run("create_author", { newsletter: newsletter.id, name: `${tag} author`, email: user.email });
	const reader = await run("add_contact", { newsletter: newsletter.id, email: `${tag}-reader@example.org`, consent: true });
	await run("add_contact", { newsletter: newsletter.id, email: SHARED_READER, consent: true });
	const newsletterId = new mongoose.Types.ObjectId(newsletter.id);
	await m.Contact.create([
		{ accountId, newsletterId, email: PENDING_READER, status: "pending" },
		{ accountId, newsletterId, email: DORMANT_READER, status: "dormant" },
	]);
	const imported = await run("import_contacts", { newsletter: newsletter.id, consent: true, contacts: [{ email: `${tag}-imported@example.org` }] });
	const segment = await run("create_segment", { newsletter: newsletter.id, name: `${tag} segment`, conditions: [{ field: "opened", op: "within", value: 30 }] });
	const field = await run("create_contact_field", { label: `${tag} field`, type: "text" });
	const draft = await run("create_campaign", { newsletter: newsletter.id, subject: `${tag} draft`, content: `${tag} words`, segment: segment.id, author: author.id });
	const sent = await m.Campaign.create({
		accountId,
		newsletterId,
		subject: `${tag} sent issue`,
		status: "sent",
		startedAt: new Date(),
		sentAt: new Date(),
		archiveSlug: `${tag}-issue`,
		authorId: author.id,
	});
	const apiKey = await run("create_api_key", { name: `${tag} key`, level: "full" });
	const member = await run("invite_team_member", { id: newsletter.id, name: `${tag} mate`, email: `${tag}-mate@example.net`, role: "admin" });
	await m.notifications.notifyCampaignSent({ accountId, _id: sent._id, subject: sent.subject, stats: { sent: 1 } });
	const notification = await m.Notification.findOne({ accountId }).lean();
	const uploadUrl = await upload(user);
	const consent = await mongoose.connection.db.collection("oauthConsent").insertOne({
		clientId: `${tag}-app`,
		userId: new mongoose.Types.ObjectId(String(user.userId)),
		scopes: ["openid"],
		createdAt: new Date(),
		updatedAt: new Date(),
	});
	user.newsletterId = newsletter.id;
	user.contactIds = Object.fromEntries(
		(await m.Contact.find({ accountId, email: { $in: [SHARED_READER, PENDING_READER, DORMANT_READER] } }).lean()).map(({ email, _id }) => [email, String(_id)])
	);
	user.fixtures = {
		newsletter: [newsletter.id, newsletter.slug],
		campaign: [draft.id, String(sent._id)],
		author: [author.id],
		contact: [reader.id, reader.email],
		import: [imported.importId],
		segment: [segment.id],
		domain: [String(domainDoc._id)],
		apiKey: [apiKey.apiKey.id],
		connectedApp: [String(consent.insertedId)],
		member: [member.id],
		notification: [String(notification._id)],
		field: [field.key],
		sectionGroup: [`segment:${segment.id}`],
		upload: [uploadUrl],
		domainName: [domain],
		websiteHost: [host],
		newsletterSlug: [newsletter.slug],
		archiveSlug: [`${tag}-issue`],
		senderAddress: [`hello@${domain}`],
	};
}

before(async () => {
	app = await startTestApp();
	m = {
		registry: await import("../lib/actions/registry.js"),
		dashboard: await import("../lib/actions/dashboard.js"),
		notifications: await import("../lib/notifications.js"),
		mcpRoute: await import("../app/mcp/route.js"),
		uploadsRoute: await import("../app/api/uploads/route.js"),
		Campaign: (await import("../models/Campaign.js")).default,
		Contact: (await import("../models/Contact.js")).default,
		Domain: (await import("../models/Domain.js")).default,
		Notification: (await import("../models/Notification.js")).default,
	};
	alpha = await signIn("alpha@example.com");
	bravo = await signIn("bravo@example.com");
	await activate(alpha);
	await activate(bravo);
	await seed(alpha, "alpha");
	await seed(bravo, "bravo");
	await activate(alpha);
	await activate(bravo);
	for (const name of ["Bravo agent one", "Bravo agent two", "Bravo agent three"]) {
		const { output } = await as(bravo, () => m.dashboard.runDashboardAction("create_api_key", { name, level: "full" }));
		keys.push(output.key);
	}
	alphaData = await readAccountData(alpha);
	alphaMarkers = [...collectIds(alphaData)];
});

after(() => app?.stop());

describe("every action keeps to the caller's account", () => {
	test("every input field is an ID of a kind both accounts have, or says why it isn't one", () => {
		const problems = [];
		for (const action of m.registry.ACTIONS) {
			for (const field of getFields(action)) {
				if (!field.isClassified) problems.push(`${action.name}.${field.path}: add it to ID_FIELDS or DATA_FIELDS`);
				else if (field.kind && !alpha.fixtures[field.kind]) problems.push(`${action.name}.${field.path}: seed a ${field.kind} for both accounts`);
				else if (!field.kind && /\bIDs?\b/.test(field.description) && !OUTSIDE_IDS.has(field.path)) {
					problems.push(`${action.name}.${field.path} says it takes an ID: add it to ID_FIELDS`);
				}
			}
		}
		assert.deepEqual(problems, []);
	});

	test("every action, with each of the other account's IDs, on every surface", async (t) => {
		for (const action of m.registry.ACTIONS) {
			await t.test(action.name, async (t) => {
				if (NOT_RUN[action.name]) return t.skip(NOT_RUN[action.name]);
				const fields = getFields(action);
				const { base, cases } = getCases(action, fields);
				if (cases.length === 0) {
					cases.push({ label: "no ID field", input: base, sent: [], allowed: ["ok"], surfaces: action.readOnly ? ["rest", "mcp", "dashboard"] : ["rest"] });
				} else if (action.readOnly) {
					// The same call with Bravo's own IDs works, so a refusal above is about whose they are.
					cases.unshift({ label: "Bravo's own IDs", input: base, sent: [], allowed: ["ok"], surfaces: ["dashboard"] });
				}
				const problems = [];
				for (const { label, input, sent, allowed, surfaces } of cases) {
					for (const surface of surfaces) {
						const answer = (await SURFACES[surface](action, input)) ?? (await callMcp(action, input));
						const where = `${label}, ${surface}`;
						if (answer.code && !allowed.includes(answer.code)) problems.push(`${where}: ${answer.code} (${answer.message}), expected ${allowed.join(" or ")}`);
						if (!answer.code && !allowed.includes("ok")) problems.push(`${where}: ran: ${JSON.stringify(answer.output).slice(0, 200)}`);
						const leaked = findAlpha(JSON.stringify(answer), sent);
						if (leaked.length > 0) problems.push(`${where}: answered with Alpha's ${leaked.join(", ")}`);
						if (JSON.stringify(await readAccountData(alpha)) !== JSON.stringify(alphaData)) {
							problems.push(`${where}: changed Alpha's data`);
							alphaData = await readAccountData(alpha);
						}
					}
				}
				const pointing = findAlpha(JSON.stringify(await readAccountData(bravo)), [], { words: false });
				if (pointing.length > 0) problems.push(`Bravo's data now holds Alpha's ${pointing.join(", ")}`);
				assert.deepEqual(problems, []);
			});
		}
	});
});

// Route handlers, pages that read an ID from their path or query, and server actions outside the dashboard (whose own
// only run registered actions: tests/parity.test.mjs). Each is tested below or says why it takes no account's ID.
const COVERED = "tested below";
const ROUTES = {
	"app/(account)/billing/checkout/route.js": "takes a plan, no ID: Checkout for the signed-in account",
	"app/(account)/billing/return/route.js": COVERED,
	"app/api/admin/postmaster/callback/route.js": "admins only: Google's OAuth answer for the platform's Postmaster Tools",
	"app/api/admin/postmaster/connect/route.js": "admins only, no ID",
	"app/api/auth/[...all]/route.js": "Better Auth's sign-in, sessions and OAuth: the signed-in user's own (tests/auth.test.mjs, tests/oauth.test.mjs)",
	"app/api/campaigns/[id]/presence/route.js": COVERED,
	"app/api/cron/hourly/route.js": "needs CRON_SECRET, takes no ID",
	"app/api/cron/list-hygiene/route.js": "needs CRON_SECRET, takes no ID",
	"app/api/cron/postmaster/route.js": "needs CRON_SECRET, takes no ID",
	"app/api/embed/[id]/route.js": "a newsletter's public signup form, which anyone may post to by design, from the sites its owner lists",
	"app/api/health/route.js": "takes nothing",
	"app/api/jobs/assess-account/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/check-first-send/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/import-contacts/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/purge-account/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/resume-send/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/send-batch/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/send-scheduled/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/jobs/send-summary/route.js": "QStash-signed: the IDs come from Biplamail's own queue",
	"app/api/mcp/route.js": "MCP: every action, covered above",
	"app/api/summary/unsubscribe/route.js": COVERED,
	"app/api/unsubscribe/route.js": COVERED,
	"app/api/uploads/route.js": COVERED,
	"app/api/v1/contacts/export.csv/route.js": COVERED,
	"app/api/v1/openapi.json/route.js": "the public API document",
	"app/api/v1/[...path]/route.js": "REST: every action, covered above",
	"app/api/views/route.js": "a public page's view, counted for whoever reads it",
	"app/api/webhooks/postshiba/route.js": "signed by PostShiba: events of the messages Biplamail sent",
	"app/api/webhooks/ses/route.js": "signed by Amazon SNS: events of the messages Biplamail sent",
	"app/api/webhooks/ses-tenants/route.js": "signed by Amazon SNS: events of SES tenants",
	"app/api/webhooks/stripe/route.js": "signed by Stripe",
	"app/api/website-code/route.js": "a newsletter's public website code, answered only on its own domain",
	"app/(app)/newsletters/[id]/route.js": COVERED,
	"app/(app)/newsletters/new/route.js": "takes nothing: the signed-in user's own new newsletter",
	"app/archive/[slug]/og/route.js": "a newsletter's public website, by its public slug",
	"app/archive/[slug]/robots/route.js": "a newsletter's public website, by its public slug",
	"app/archive/[slug]/sitemap/route.js": "a newsletter's public website, by its public slug",
	"app/c/[token]/route.js": "a click link the server signed for one message: it records on that message only (tests/tracking.test.mjs)",
	"app/embed/botid/route.js": "takes nothing",
	"app/embed/[id]/done/route.js": "a newsletter's public signup form's answer, signed",
	"app/embed/[id]/route.js": "a newsletter's public signup form",
	"app/llms-full.txt/route.js": "takes nothing",
	"app/llms.txt/route.js": "takes nothing",
	"app/mcp/route.js": "MCP: every action, covered above",
	"app/o/[token]/route.js": "an open pixel the server signed for one message: it records on that message only (tests/tracking.test.mjs)",
	"app/p/[slug]/route.js": "a public issue page, by its public slug",
	"app/search-index/[locale]/route.js": "the help center's public search index",
	"app/site.webmanifest/route.js": "takes nothing",
	"app/.well-known/oauth-authorization-server/route.js": "public OAuth metadata",
	"app/.well-known/oauth-protected-resource/mcp/route.js": "public OAuth metadata",
	"app/.well-known/oauth-protected-resource/route.js": "public OAuth metadata",
	"app/.well-known/openid-configuration/route.js": "public OAuth metadata",
	"app/admin/campaigns/[id]/page.js": COVERED,
	"app/admin/newsletters/[id]/page.js": COVERED,
	"app/admin/page.js": "admins only: every account's by design, and nobody else's (tests/admin.test.mjs)",
	"app/(app)/campaigns/[id]/page.js": COVERED,
	"app/(app)/campaigns/[id]/web/page.js": COVERED,
	"app/(app)/contacts/[id]/page.js": COVERED,
	"app/(app)/contacts/segments/[id]/page.js": COVERED,
	"app/(app)/contacts/page.js": COVERED,
	"app/(app)/(overview)/page.js": COVERED,
	"app/(app)/newsletters/sender/page.js": COVERED,
	"app/(app)/newsletters/design/page.js": "reads ?customize=, no ID",
	"app/(account)/billing/page.js": "reads what checkout answered, no ID",
	"app/archive/[slug]/authors/[author]/page.js": "a newsletter's public website, by its public slug",
	"app/archive/[slug]/page.js": "a newsletter's public website, by its public slug",
	"app/archive/[slug]/p/[post]/page.js": "a newsletter's public website, by its public slug",
	"app/confirm/page.js": "shows the confirm button: confirmSubscription acts, tested below",
	"app/keep/page.js": "shows the keep button: keepSending acts, tested below",
	"app/unsubscribe/page.js": "shows the unsubscribe button: the unsubscribe route acts, tested below",
	"app/join/[token]/page.js": "an invitation's random secret, found by its hash, for the address it was sent to only (tests/team.test.mjs)",
	"app/summary/[token]/page.js": "a signed summary settings link: saveSummaryChoice acts, tested below",
	"app/oauth/consent/page.js": "Better Auth's consent request, for the signed-in user's own account",
	"app/signin/page.js": "reads where to go next, no ID",
	"app/(account)/account/actions.js": "the signed-in user's own profile and account",
	"app/actions/locale.js": "the visitor's language cookie",
	"app/admin/actions.js": COVERED,
	"app/archive/actions.js": "a newsletter's public signup, by its public slug, on its own website only",
	"app/confirm/actions.js": COVERED,
	"app/join/actions.js": "an invitation's random secret (tests/team.test.mjs)",
	"app/keep/actions.js": COVERED,
	"app/oauth/consent/actions.js": "Better Auth's consent request, for the signed-in user's own account (tests/oauth.test.mjs)",
	"app/restore/actions.js": "the signed-in user's own account",
	"app/signin/actions.js": "sign-in, no ID",
	"app/summary/[token]/actions.js": COVERED,
	"app/welcome/actions.js": COVERED,
};
const DASHBOARD_ACTION_DIRECTORIES = ["app/(app)/", "app/(account)/"];

async function listRouteFiles() {
	const files = (await readdir(`${ROOT}app`, { recursive: true })).map((file) => `app/${file}`);
	const found = [];
	for (const file of files) {
		const name = file.split("/").at(-1);
		if (name === "route.js") found.push(file);
		else if (name === "page.js" && (file.includes("[") || (await readFile(`${ROOT}${file}`, "utf8")).includes("searchParams"))) found.push(file);
		else if (name.endsWith(".js") && /^["']use server["']/.test(await readFile(`${ROOT}${file}`, "utf8"))) {
			if (!DASHBOARD_ACTION_DIRECTORIES.some((directory) => file.startsWith(directory)) || file === "app/(account)/account/actions.js") found.push(file);
		}
	}
	return found.sort();
}

function page(params = {}, searchParams = {}) {
	return { params: Promise.resolve(params), searchParams: Promise.resolve(searchParams) };
}

describe("routes, pages and server actions keep to the caller's account", () => {
	test("every one is tested or says why it takes no account's ID", async () => {
		const files = await listRouteFiles();
		assert.deepEqual(files.filter((file) => !ROUTES[file]), [], "add these to ROUTES");
		assert.deepEqual(Object.keys(ROUTES).filter((file) => !files.includes(file)), [], "these are gone: take them out of ROUTES");
	});

	test("dashboard pages with one of Alpha's IDs are not found", async () => {
		const pages = {
			"campaigns/[id]": (await import("../app/(app)/campaigns/[id]/page.js")).default,
			"campaigns/[id]/web": (await import("../app/(app)/campaigns/[id]/web/page.js")).default,
			"contacts/[id]": (await import("../app/(app)/contacts/[id]/page.js")).default,
			"contacts/segments/[id]": (await import("../app/(app)/contacts/segments/[id]/page.js")).default,
			"admin/campaigns/[id]": (await import("../app/admin/campaigns/[id]/page.js")).default,
			"admin/newsletters/[id]": (await import("../app/admin/newsletters/[id]/page.js")).default,
		};
		const { campaign, contact, segment, newsletter } = alpha.fixtures;
		const ids = {
			"campaigns/[id]": campaign,
			"campaigns/[id]/web": campaign,
			"contacts/[id]": [contact[0]],
			"contacts/segments/[id]": segment,
			"admin/campaigns/[id]": campaign,
			"admin/newsletters/[id]": [newsletter[0]],
		};
		for (const [name, render] of Object.entries(pages)) {
			for (const id of ids[name]) assert.equal(await as(bravo, () => catchNotFound(render(page({ id })))), true, `${name} ${id}`);
		}
		const own = { "campaigns/[id]": bravo.fixtures.campaign[0], "contacts/[id]": bravo.fixtures.contact[0], "contacts/segments/[id]": bravo.fixtures.segment[0] };
		for (const [name, id] of Object.entries(own)) assert.equal(await as(bravo, () => catchNotFound(pages[name](page({ id })))), false, `Bravo's own ${name}`);
		assert.equal(JSON.stringify(await readAccountData(alpha)), JSON.stringify(alphaData));
	});

	test("pages reading an ID from the query don't open or show Alpha's", async () => {
		const overview = (await import("../app/(app)/(overview)/page.js")).default;
		const contacts = (await import("../app/(app)/contacts/page.js")).default;
		const sender = (await import("../app/(app)/newsletters/sender/page.js")).default;
		const visits = [
			[overview, { newsletter: alpha.fixtures.newsletter[0] }],
			[contacts, { newsletter: alpha.fixtures.newsletter[0] }],
			[sender, { domain: alpha.fixtures.domain[0] }],
		];
		for (const [render, query] of visits) {
			let shown;
			try {
				shown = await as(bravo, () => render(page({}, query)));
			} catch (error) {
				assert.ok(!String(error.url ?? error.message).includes(Object.values(query)[0]), `${JSON.stringify(query)} opened Alpha's: ${error.url ?? error.message}`);
				continue;
			}
			assert.deepEqual(findAlpha(JSON.stringify(shown), Object.values(query)), [], JSON.stringify(query));
		}
		// ?segment= goes on to the segment's page, which is not found for Bravo (above).
		const toSegment = await as(bravo, () => catchRedirect(contacts(page({}, { segment: alpha.fixtures.segment[0] }))));
		assert.equal(toSegment, `/contacts/segments/${alpha.fixtures.segment[0]}`);
	});

	test("the newsletter cookie and /newsletters/<id> only open Bravo's own newsletters", async () => {
		const selected = await import("../lib/selected-newsletter.js");
		const route = await import("../app/(app)/newsletters/[id]/route.js");
		const jar = new Map(bravo.jar);
		jar.set("newsletter", alpha.fixtures.newsletter[0]);
		const view = await as({ ...bravo, jar }, () => selected.getSelectedNewsletter());
		assert.equal(String(view.selected._id), bravo.fixtures.newsletter[0]);
		assert.equal(String(view.account._id), String(bravo.accountId));
		assert.deepEqual(findAlpha(JSON.stringify(view.newsletters)), []);

		const opened = new Map(bravo.jar);
		const request = new Request(`http://localhost:3000/newsletters/${alpha.fixtures.newsletter[0]}`);
		assert.equal(await as({ ...bravo, jar: opened }, () => catchNotFound(route.GET(request, { params: Promise.resolve({ id: alpha.fixtures.newsletter[0] }) }))), true);
		assert.equal(opened.get("newsletter"), bravo.jar.get("newsletter"), "the cookie stays");
	});

	test("a team draft's presence is not found for Alpha's campaigns", async () => {
		const route = await import("../app/api/campaigns/[id]/presence/route.js");
		for (const id of alpha.fixtures.campaign) {
			const params = { params: Promise.resolve({ id }) };
			const post = await as(bravo, () => route.POST(new Request(`http://localhost:3000/api/campaigns/${id}/presence`, { method: "POST", body: "{}" }), params));
			assert.equal(post.status, 404);
			const remove = await as(bravo, () => route.DELETE(new Request(`http://localhost:3000/api/campaigns/${id}/presence`, { method: "DELETE" }), params));
			assert.equal(remove.status, 404);
		}
	});

	test("the image library lists Bravo's uploads alone", async () => {
		const response = await as(bravo, () => m.uploadsRoute.GET(new Request("http://localhost:3000/api/uploads")));
		const { images } = await response.json();
		assert.deepEqual(images.map(({ url }) => url).filter((url) => url === alpha.fixtures.upload[0]), []);
		assert.deepEqual(findAlpha(JSON.stringify(images)), []);
	});

	test("Alpha's checkout session never lands on Bravo's account", async () => {
		const route = await import("../app/(account)/billing/return/route.js");
		const Account = (await import("../models/Account.js")).default;
		const requests = [];
		mockStripe((request) => {
			requests.push(request.path);
			if (request.path === "/v1/checkout/sessions/cs_alpha") {
				return { id: "cs_alpha", object: "checkout.session", client_reference_id: String(alpha.accountId), status: "complete", customer: "cus_alpha", subscription: "sub_alpha" };
			}
			return { error: { message: "Not expected here" }, status: 404 };
		});
		const before = await Account.findById(bravo.accountId).lean();
		await as(bravo, () => catchRedirect(route.GET(new Request("http://localhost:3000/billing/return?session_id=cs_alpha"))));
		mockStripe(null);
		assert.deepEqual(requests, ["/v1/checkout/sessions/cs_alpha"]);
		assert.deepEqual(await Account.findById(bravo.accountId).lean(), before);
		assert.equal(JSON.stringify(await readAccountData(alpha)), JSON.stringify(alphaData));
	});

	test("the welcome panel's server actions change Bravo's newsletters alone", async () => {
		const welcome = await import("../app/welcome/actions.js");
		const id = alpha.fixtures.newsletter[0];
		await as(bravo, () => welcome.dismissGetStarted(id));
		await as(bravo, () => welcome.dismissOwnDomainNudge(id, "add"));
		await as(bravo, () => welcome.dismissInboxCheck(id));
		assert.equal(JSON.stringify(await readAccountData(alpha)), JSON.stringify(alphaData));
		const exported = Object.keys(welcome).sort();
		assert.deepEqual(exported, ["completeOnboarding", "dismissGetStarted", "dismissInboxCheck", "dismissOwnDomainNudge"], "a new one: test it here");
	});

	test("every admin server action is not found for a customer, whatever ID it gets", async () => {
		const admin = await import("../app/admin/actions.js");
		const formData = new FormData();
		formData.set("accountId", String(alpha.accountId));
		formData.set("plan", "growth");
		const args = [String(alpha.accountId), alpha.fixtures.campaign[0], { note: "x", block: true }];
		for (const [name, action] of Object.entries(admin)) {
			const takesForm = /^async function \w+\(_state, formData\)/.test(String(action));
			assert.equal(await as(bravo, () => catchNotFound(takesForm ? action(null, formData) : action(...args))), true, name);
		}
		assert.equal(JSON.stringify(await readAccountData(alpha)), JSON.stringify(alphaData));
	});
});

// Links in emails carry a contact and its newsletter, signed. Each acts on that contact alone: never on the other
// account's contact at the same address, and a pair that mixes the two accounts acts on neither.
describe("signed links act on their own account's contact alone", () => {
	let links;

	before(async () => {
		links = {
			unsubscribe: await import("../lib/unsubscribe.js"),
			confirmation: await import("../lib/confirmation.js"),
			lastChance: await import("../lib/last-chance.js"),
			summaryToken: await import("../lib/summary-token.js"),
			exportToken: await import("../lib/export-token.js"),
			unsubscribeRoute: await import("../app/api/unsubscribe/route.js"),
			summaryRoute: await import("../app/api/summary/unsubscribe/route.js"),
			exportRoute: await import("../app/api/v1/contacts/export.csv/route.js"),
			confirm: await import("../app/confirm/actions.js"),
			keep: await import("../app/keep/actions.js"),
			summary: await import("../app/summary/[token]/actions.js"),
		};
	});

	async function statuses(email) {
		const [a, b] = await Promise.all([alpha, bravo].map((user) => m.Contact.findOne({ accountId: user.accountId, email }).lean()));
		return { alpha: a.status, bravo: b.status };
	}

	// Each account's own pair, then the two mixed ones.
	function pairs(email) {
		const contact = (user) => user.contactIds[email];
		return {
			own: [alpha, bravo].map((user) => ({ user, contactId: contact(user), newsletterId: user.newsletterId })),
			mixed: [
				{ contactId: contact(alpha), newsletterId: bravo.newsletterId },
				{ contactId: contact(bravo), newsletterId: alpha.newsletterId },
			],
		};
	}

	test("unsubscribe", async () => {
		const unsubscribe = (reference) =>
			links.unsubscribeRoute.POST(new Request(`http://localhost:3000/api/unsubscribe?token=${links.unsubscribe.createUnsubscribeToken(reference)}`, { method: "POST" }));
		const { own, mixed } = pairs(SHARED_READER);
		for (const reference of mixed) await unsubscribe(reference);
		assert.deepEqual(await statuses(SHARED_READER), { alpha: "active", bravo: "active" });
		await unsubscribe(own[1]);
		assert.deepEqual(await statuses(SHARED_READER), { alpha: "active", bravo: "unsubscribed" });
		await unsubscribe(own[0]);
		assert.deepEqual(await statuses(SHARED_READER), { alpha: "unsubscribed", bravo: "unsubscribed" });
	});

	test("confirm", async () => {
		const { own, mixed } = pairs(PENDING_READER);
		for (const reference of mixed) assert.deepEqual(await anonymous(() => links.confirm.confirmSubscription(links.confirmation.createConfirmToken(reference))), { error: "invalid" });
		assert.deepEqual(await statuses(PENDING_READER), { alpha: "pending", bravo: "pending" });
		assert.deepEqual(await anonymous(() => links.confirm.confirmSubscription(links.confirmation.createConfirmToken(own[0]))), { ok: true });
		assert.deepEqual(await statuses(PENDING_READER), { alpha: "active", bravo: "pending" });
	});

	test("keep sending", async () => {
		const { own, mixed } = pairs(DORMANT_READER);
		for (const reference of mixed) assert.deepEqual(await anonymous(() => links.keep.keepSending(links.lastChance.createKeepToken(reference))), { error: "invalid" });
		assert.deepEqual(await statuses(DORMANT_READER), { alpha: "dormant", bravo: "dormant" });
		assert.deepEqual(await anonymous(() => links.keep.keepSending(links.lastChance.createKeepToken(own[1]))), { ok: true });
		assert.deepEqual(await statuses(DORMANT_READER), { alpha: "dormant", bravo: "active" });
	});

	test("the summary email's settings and one-click unsubscribe", async () => {
		const Newsletter = (await import("../models/Newsletter.js")).default;
		const frequency = (user) => Newsletter.findOne({ accountId: user.accountId, _id: user.newsletterId }).lean().then((newsletter) => newsletter.notifications?.summary);
		const before = { alpha: await frequency(alpha), bravo: await frequency(bravo) };
		const mixed = [
			{ accountId: alpha.accountId, newsletterId: bravo.newsletterId },
			{ accountId: bravo.accountId, newsletterId: alpha.newsletterId },
		];
		for (const reference of mixed) {
			const token = links.summaryToken.createSummarySettingsToken(reference);
			await links.summaryRoute.POST(new Request(`http://localhost:3000/api/summary/unsubscribe?token=${token}`, { method: "POST" }));
			const formData = new FormData();
			formData.set("token", token);
			formData.set("frequency", "off");
			await anonymous(() => catchRedirect(links.summary.saveSummaryChoice(formData)));
		}
		assert.deepEqual({ alpha: await frequency(alpha), bravo: await frequency(bravo) }, before);
	});

	test("a contacts export link reads its own account's contacts alone", async () => {
		const download = async (reference) => {
			const { token } = links.exportToken.createExportToken({ accountId: bravo.accountId, ...reference });
			const response = await links.exportRoute.GET(new Request(`http://localhost:3000/api/v1/contacts/export.csv?token=${token}`));
			return { status: response.status, text: await response.text() };
		};
		const everything = await download({});
		assert.equal(everything.status, 200);
		assert.match(everything.text, /bravo-reader@example\.org/);
		assert.deepEqual(findAlpha(everything.text), []);
		const alphaNewsletter = await download({ newsletterId: alpha.newsletterId });
		assert.deepEqual(findAlpha(alphaNewsletter.text, [alpha.newsletterId]), []);
		assert.doesNotMatch(alphaNewsletter.text, /@example\.org/);
		const alphaSegment = await download({ segmentId: alpha.fixtures.segment[0] });
		assert.equal(alphaSegment.status, 404);
	});
});
