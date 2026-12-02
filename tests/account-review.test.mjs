import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { getInitialReview, getProbationLimit, getReviewState } from "../lib/account-review-rules.js";
import { ERROR_CODES, getAccountSendProblem, getReviewSendProblem, getSendingStatus } from "../lib/account-state.js";
import { PROBATION } from "../lib/config.js";
import { activate, addAuthor, as, callApi, catchRedirect, form, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";

// Mailfast Cloud's review of new accounts (lib/account-review.js): what each state lets through, on every surface.

function withEnv(values, run) {
	const saved = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
	Object.assign(process.env, values);
	try {
		return run();
	} finally {
		for (const [key, value] of Object.entries(saved)) {
			if (value === undefined) delete process.env[key];
			else process.env[key] = value;
		}
	}
}

describe("review rules", () => {
	test("a self-hosted server has no review: its accounts start approved and stay so, whatever is stored", () => {
		withEnv({ MAILFAST_CLOUD: "" }, () => {
			assert.equal(getInitialReview().state, "approved");
			for (const state of ["pending_review", "probation", "rejected"]) {
				const account = { review: { state, reason: "Spam" } };
				assert.equal(getReviewState(account), "approved");
				assert.equal(getReviewSendProblem({ account, recipients: 1_000_000, sentRecently: 1_000_000 }), null);
			}
		});
	});

	test("on Mailfast Cloud a new account waits, and one from before the review counts as approved", () => {
		withEnv({ MAILFAST_CLOUD: "true" }, () => {
			const review = getInitialReview(new Date("2026-12-02T10:00:00Z"));
			assert.equal(review.state, "pending_review");
			assert.deepEqual(review.queuedAt, new Date("2026-12-02T10:00:00Z"));
			assert.deepEqual(review.history, [{ state: "pending_review", by: "signup", at: new Date("2026-12-02T10:00:00Z") }]);
			assert.equal(getReviewState({}), "approved");
			assert.equal(getReviewState({ review: {} }), "approved");
		});
	});

	test("in review stops campaigns; probation caps them; rejected stops every email", () => {
		withEnv({ MAILFAST_CLOUD: "true" }, () => {
			const pending = { review: { state: "pending_review" } };
			assert.equal(getReviewSendProblem({ account: pending }).code, ERROR_CODES.accountInReview);
			assert.equal(getSendingStatus({ ...pending, subscriptionStatus: "active" }).id, process.env.SENDING_ENABLED === "true" ? "inReview" : "off");

			const probation = { review: { state: "probation" } };
			assert.equal(getProbationLimit(probation), PROBATION.dailyRecipients);
			assert.equal(getReviewSendProblem({ account: probation, recipients: PROBATION.dailyRecipients }), null);
			const over = getReviewSendProblem({ account: probation, recipients: 2, sentRecently: PROBATION.dailyRecipients - 1 });
			assert.equal(over.code, ERROR_CODES.probationLimit);
			assert.deepEqual(over.values, { limit: PROBATION.dailyRecipients, left: 1, recipients: 2, hours: PROBATION.windowHours });
			assert.equal(getProbationLimit({ review: { state: "probation", dailyLimit: 0 } }), 0);

			const rejected = { status: "paused", review: { state: "rejected", reason: "Bought list." }, subscriptionStatus: "active" };
			const problem = getAccountSendProblem(rejected);
			assert.equal(problem.code, ERROR_CODES.accountRejected);
			assert.equal(problem.message, "This account wasn't approved to send: Bought list. Chat with us if you think it's a mistake.");
		});
	});
});

let app;
let m;
let admin;

async function customer(email, { contacts = 5, isReviewed = false } = {}) {
	const user = await signIn(email, { isReviewed });
	await activate(user);
	const slug = email.split("@")[0];
	const url = await as(user, () =>
		catchRedirect(
			m.newsletters.saveNewsletter(
				null,
				form({ name: `${slug} news`, slug, fromEmail: `hello@${slug}.mailfastmail.com`, postalAddress: "1 Main St, Paris", archiveEnabled: "on" })
			)
		)
	);
	user.newsletterId = url.split("/").at(-1);
	await addAuthor(user);
	const rows = Array.from({ length: contacts }, (_, index) => ({ email: `reader${index}@${slug}.example.org`, status: "active" }));
	await as(user, () => m.contacts.importContacts({ newsletterId: user.newsletterId, consent: true, rows }));
	user.key = (await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Agent" })))).key;
	return user;
}

async function draft(user, subject = "Issue") {
	const url = await as(user, () => catchRedirect(m.campaigns.createCampaign(user.newsletterId)));
	const id = url.split("/").at(-1);
	await as(user, () => m.campaigns.saveCampaign(id, { subject, previewText: "This week", body: "<p>Hello</p>" }));
	return id;
}

async function callMcp(user, name, input) {
	const request = new Request("http://localhost:3000/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2025-06-18",
			authorization: `Bearer ${user.key}`,
		},
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: input } }),
	});
	const text = await (await m.mcpRoute.POST(request)).text();
	const body = JSON.parse(text.split("\n").find((line) => line.startsWith("data: "))?.slice(6) ?? text);
	return body.result.isError ? JSON.parse(body.result.content[0].text).error : { output: body.result.structuredContent };
}

function decide(accountId, decision) {
	return as(admin, () => m.admin.decideReviewAction(String(accountId), decision));
}

const loadAccount = (user) => m.Account.findById(user.accountId).lean();
const emailsTo = (user, since) => platformEmails.slice(since).filter(({ to }) => to.includes(user.email));
const countMessages = (user) => m.Message.countDocuments({ accountId: user.accountId, kind: "campaign" });

before(async () => {
	app = await startTestApp();
	m = {
		newsletters: await import("../app/(app)/newsletters/actions.js"),
		campaigns: await import("../app/(app)/campaigns/actions.js"),
		contacts: await import("../app/(app)/contacts/actions.js"),
		apiKeys: await import("../app/(app)/api-keys/actions.js"),
		admin: await import("../app/admin/actions.js"),
		mcpRoute: await import("../app/mcp/route.js"),
		review: await import("../lib/account-review.js"),
		sending: await import("../lib/sending.js"),
		Account: (await import("../models/Account.js")).default,
		Alert: (await import("../models/Alert.js")).default,
		Message: (await import("../models/Message.js")).default,
	};
	admin = await signIn("admin@example.com");
});

after(() => app?.stop());

describe("the account review on Mailfast Cloud", () => {
	test("a new account enters the queue, and the admins hear of it", async () => {
		const user = await signIn("newcomer@example.com", { isReviewed: false });
		const account = await loadAccount(user);
		assert.equal(account.review.state, "pending_review");
		assert.ok(account.review.queuedAt);
		const alert = await m.Alert.findOne({ accountId: null, key: `account-review:${account._id}` }).lean();
		assert.equal(alert?.title, "New account to review");
		const queue = await m.review.listReviewQueue();
		assert.ok(queue.some(({ _id }) => _id.equals(account._id)));
	});

	test("in review: no campaign goes out on any surface, test emails do, and approval lets it send", async () => {
		const user = await customer("waiting@example.com");
		const id = await draft(user);

		const detail = await callApi("GET", `/api/v1/campaigns/${id}`, { key: user.key });
		assert.deepEqual(Object.keys(detail.body.sendProblem), ["code", "message"]);
		assert.equal(detail.body.sendProblem.code, ERROR_CODES.accountInReview);
		const dashboard = await as(user, () => m.campaigns.sendCampaign(id, {}));
		assert.equal(dashboard.code, ERROR_CODES.accountInReview);
		const rest = await callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: {} });
		assert.equal(rest.status, 403);
		assert.equal(rest.body.error.code, ERROR_CODES.accountInReview);
		const mcp = await callMcp(user, "send_campaign", { id });
		assert.equal(mcp.code, ERROR_CODES.accountInReview);
		const at = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
		const scheduled = await callApi("POST", `/api/v1/campaigns/${id}/schedule`, { key: user.key, body: { scheduledAt: at } });
		assert.equal(scheduled.body.error?.code, ERROR_CODES.accountInReview);
		assert.equal(await countMessages(user), 0);

		const testEmail = await callApi("POST", `/api/v1/campaigns/${id}/test`, { key: user.key, body: { to: ["editor@example.com"] } });
		assert.equal(testEmail.status, 200, JSON.stringify(testEmail.body));

		const since = platformEmails.length;
		assert.equal((await decide(user.accountId, { state: "approved" })).ok, true);
		const account = await loadAccount(user);
		assert.equal(account.review.state, "approved");
		assert.equal(account.review.decidedBy, "admin@example.com");
		assert.deepEqual(account.review.history.map(({ state }) => state), ["pending_review", "approved"]);
		assert.deepEqual(emailsTo(user, since).map(({ subject }) => subject), ["[Mailfast] Your account is approved"]);
		assert.equal((await decide(user.accountId, { state: "approved" })).error, "Already approved");

		const sent = await callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: {} });
		assert.equal(sent.status, 200, JSON.stringify(sent.body));
		assert.equal(await countMessages(user), 5);
	});

	test("probation caps the campaign emails of the last hours, through the API and MCP too", async () => {
		const user = await customer("probation@example.com");
		const since = platformEmails.length;
		assert.equal((await decide(user.accountId, { state: "probation", dailyLimit: "3" })).ok, true);
		assert.equal((await loadAccount(user)).review.dailyLimit, 3);
		const [email] = emailsTo(user, since);
		assert.match(email.text, /up to 3 campaign emails a day while your first sends go out/);

		const first = await draft(user, "First");
		const tooMany = await callApi("POST", `/api/v1/campaigns/${first}/send`, { key: user.key, body: {} });
		assert.equal(tooMany.status, 429);
		assert.equal(tooMany.body.error.code, ERROR_CODES.probationLimit);
		assert.match(tooMany.body.error.message, /up to 3 campaign emails in 24 hours for now, and 3 are left: this send needs 5/);

		const capped = await callApi("POST", `/api/v1/campaigns/${first}/send`, { key: user.key, body: { audienceLimit: 3 } });
		assert.equal(capped.status, 200, JSON.stringify(capped.body));
		assert.equal(await countMessages(user), 3);

		const second = await draft(user, "Second");
		const mcp = await callMcp(user, "send_campaign", { id: second, audienceLimit: 1 });
		assert.equal(mcp.code, ERROR_CODES.probationLimit);
		const dashboard = await as(user, () => m.campaigns.sendCampaign(second, { audienceLimit: 1 }));
		assert.equal(dashboard.code, ERROR_CODES.probationLimit);
		assert.equal(await countMessages(user), 3);

		// A day later the window has room again.
		await m.Message.collection.updateMany({ accountId: user.accountId }, { $set: { createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) } });
		const later = await callMcp(user, "send_campaign", { id: second, audienceLimit: 1 });
		assert.equal(later.output?.status, "sending", JSON.stringify(later));
	});

	test("probation: sends at once share the cap, never each the whole of it", async () => {
		const user = await customer("parallel@example.com");
		assert.equal((await decide(user.accountId, { state: "probation", dailyLimit: "3" })).ok, true);
		const drafts = [await draft(user, "One"), await draft(user, "Two"), await draft(user, "Three")];
		const results = await Promise.all(drafts.map((id) => callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: { audienceLimit: 3 } })));
		assert.deepEqual(results.map(({ status }) => status).sort(), [200, 429, 429], JSON.stringify(results.map(({ body }) => body)));
		assert.equal(await countMessages(user), 3);
		assert.equal((await loadAccount(user)).probationHold.count, 0, "every hold let go");
	});

	test("probation: a hold a crash left stops counting after a while", async () => {
		const user = await customer("crashed@example.com");
		assert.equal((await decide(user.accountId, { state: "probation", dailyLimit: "3" })).ok, true);
		await m.Account.updateOne({ _id: user.accountId }, { $set: { probationHold: { count: 3, at: new Date() } } });
		const id = await draft(user);
		const held = await callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: { audienceLimit: 3 } });
		assert.equal(held.body.error?.code, ERROR_CODES.probationLimit);
		await m.Account.updateOne({ _id: user.accountId }, { $set: { "probationHold.at": new Date(Date.now() - 11 * 60 * 1000) } });
		const sent = await callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: { audienceLimit: 3 } });
		assert.equal(sent.status, 200, JSON.stringify(sent.body));
	});

	test("rejected: blocked with its reason everywhere, only the review lifts it", async () => {
		const user = await customer("rejected@example.com");
		const id = await draft(user);
		assert.equal((await decide(user.accountId, { state: "rejected", reason: "" })).error, "Give a reason: its owner reads it");

		// Its owner reads Mailfast in Spanish.
		await mongoose.connection.db.collection("users").updateOne({ _id: user.userId }, { $set: { locale: "es" } });
		const since = platformEmails.length;
		assert.equal((await decide(user.accountId, { state: "rejected", reason: "Purchased list" })).ok, true);
		const account = await loadAccount(user);
		assert.deepEqual([account.status, account.pausedBy, account.review.state, account.review.reason], ["paused", "review", "rejected", "Purchased list"]);
		const emails = emailsTo(user, since);
		assert.deepEqual(emails.map(({ subject }) => subject), ["[Mailfast] Tu cuenta no se ha aprobado"]);
		assert.match(emails[0].text, /Purchased list\. Mailfast no puede enviar emails desde esta cuenta\./);
		assert.equal(platformEmails.slice(since).filter(({ subject }) => subject === "[Mailfast] Account blocked").length, 0, "the block alerts nobody");

		const rest = await callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: {} });
		assert.equal(rest.status, 403);
		assert.equal(rest.body.error.code, ERROR_CODES.accountRejected);
		assert.match(rest.body.error.message, /^This account wasn't approved to send: Purchased list\./);
		const contact = await callMcp(user, "add_contact", { newsletter: user.newsletterId, email: "new@example.org" });
		assert.equal(contact.code, ERROR_CODES.accountRejected);
		const testEmail = await callApi("POST", `/api/v1/campaigns/${id}/test`, { key: user.key, body: { to: ["editor@example.com"] } });
		assert.equal(testEmail.body.error?.code, ERROR_CODES.accountRejected);

		const unblock = await as(admin, () => m.admin.unblockAccountAction(String(user.accountId)));
		assert.match(unblock.error, /The account review rejected it/);
		assert.equal((await loadAccount(user)).status, "paused");

		assert.equal((await decide(user.accountId, { state: "approved" })).ok, true);
		const approved = await loadAccount(user);
		assert.deepEqual([approved.status, approved.review.state], ["active", "approved"]);
		const sent = await callApi("POST", `/api/v1/campaigns/${id}/send`, { key: user.key, body: {} });
		assert.equal(sent.status, 200, JSON.stringify(sent.body));
	});

	test("rejecting an account another block stopped leaves that block when it's approved", async () => {
		const user = await customer("doubly@example.com", { contacts: 0, isReviewed: true });
		assert.equal((await as(admin, () => m.admin.blockAccountAction(String(user.accountId), "Spam trap"))).ok, true);
		assert.equal((await decide(user.accountId, { state: "rejected", reason: "Spam" })).ok, true);
		assert.equal((await loadAccount(user)).pausedBy, "admin");
		assert.equal((await decide(user.accountId, { state: "approved" })).ok, true);
		const account = await loadAccount(user);
		assert.deepEqual([account.status, account.pausedBy], ["paused", "admin"]);
	});

	test("only admins decide", async () => {
		const user = await customer("sneaky@example.com", { contacts: 0 });
		await assert.rejects(as(user, () => m.admin.decideReviewAction(String(user.accountId), { state: "approved" })));
		assert.equal((await loadAccount(user)).review.state, "pending_review");
	});
});
