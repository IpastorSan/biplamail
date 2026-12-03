import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { getBlockedMessage } from "../lib/account-state.js";
import { SIGNUP_ERRORS } from "../lib/auth.js";
import { getAuthorProblem } from "../lib/author-rules.js";
import { checkFieldDefinition } from "../lib/contact-fields.js";
import { getStatusChangeProblem } from "../lib/contact-status.js";
import { getConfirmationProblem } from "../lib/confirmation-content.js";
import { findContentWarnings, getHtmlBlockWarnings, getLinkWarning, getMergeTagWarnings } from "../lib/content-warnings.js";
import { getDnsProblemMessage } from "../lib/domain-dns-rules.js";
import { findErrorWords, translateMessage } from "../lib/error-words.js";
import { LOCALE_COOKIE } from "../lib/i18n/config.js";
import { createT } from "../lib/i18n/locale.js";
import { getMessages } from "../lib/i18n/messages.js";
import { findSignupEmailProblem } from "../lib/import-checks.js";
import { getLastChanceProblem } from "../lib/last-chance-content.js";
import { getLanguageT } from "../lib/newsletter-i18n.js";
import { getNewsletterProblem, getSlugFormatProblem } from "../lib/newsletter-settings.js";
import { NEWSLETTER_LIMIT_MESSAGE } from "../lib/newsletters.js";
import { getDomainProblem, getFromEmailSaveProblem, resolveFrom } from "../lib/sender-rules.js";
import { getSignupFormProblem } from "../lib/signup-form.js";
import { parseSocialLinks } from "../lib/social.js";
import { getBodySizeProblem } from "../lib/validation.js";
import { getAnalyticsProblem } from "../lib/website-analytics.js";
import { readCustomCode } from "../lib/website-code.js";
import { getWebsiteHostProblem } from "../lib/website-domain-rules.js";
import { activate, as, callApi, catchRedirect, form, signIn, startTestApp } from "./helpers/app.mjs";

// The dashboard says actions' errors in the user's language (lib/actions/dashboard.js), while the REST API and MCP keep
// their English: errors carry a key into messages/<locale>/errors.json, or the dashboard knows their English
// (lib/error-words.js). The English of errors.json says each the way the API does.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const en = createT("en", "errors");
const es = createT("es", "errors");

let app;
let m;
let user;

function inSpanish(run) {
	user.jar.set(LOCALE_COOKIE, "es");
	return as(user, run).finally(() => user.jar.delete(LOCALE_COOKIE));
}

async function listSources(directory) {
	const entries = await readdir(join(ROOT, directory), { recursive: true });
	return entries.filter((entry) => /\.jsx?$/.test(entry) && !entry.includes("node_modules")).map((entry) => join(directory, entry));
}

before(async () => {
	app = await startTestApp();
	m = {
		newsletters: await import("../app/(app)/newsletters/actions.js"),
		campaigns: await import("../app/(app)/campaigns/actions.js"),
		contacts: await import("../app/(app)/contacts/actions.js"),
		apiKeys: await import("../app/(app)/api-keys/actions.js"),
		team: await import("../app/(app)/newsletters/team/actions.js"),
		dashboard: await import("../lib/actions/dashboard.js"),
	};
	user = await signIn("errors@example.com");
	await activate(user);
	const fields = { name: "Errors news", slug: "errors-news", language: "en", postalAddress: "1 Main St, Paris" };
	user.newsletterId = (await as(user, () => catchRedirect(m.newsletters.saveNewsletter(null, form(fields))))).split("/").at(-1);
	user.key = (await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Agent", level: "full" })))).key;
});

after(() => app?.stop());

describe("an action's error in the dashboard", () => {
	test("is in Spanish with the Spanish cookie, while the API answers the same call in English", async () => {
		const values = { newsletterId: user.newsletterId, email: "not an address", consent: "on" };
		assert.deepEqual(await as(user, () => m.contacts.addContact(null, form(values))), { error: "email is invalid" });
		assert.deepEqual(await inSpanish(() => m.contacts.addContact(null, form(values))), { error: "El email no es válido" });

		const jar = new Map([[LOCALE_COOKIE, "es"]]);
		const api = await callApi("POST", "/api/v1/contacts", { key: user.key, jar, body: { newsletter: user.newsletterId, email: "not an address" } });
		assert.equal(api.status, 400);
		assert.deepEqual(api.body, { error: { code: "validation_failed", message: "email is invalid" } });
	});

	test("takes its values along, and its field's name before helpers' words", async () => {
		const missing = "6650f1c2e9b1d4a012345678";
		assert.deepEqual(await inSpanish(() => m.campaigns.removeAuthor(missing)), { error: "No se encuentra el autor" });
		const author = { name: "{Jane}", email: "jane@example.com" };
		assert.deepEqual(await as(user, () => m.campaigns.addDefaultAuthor(user.newsletterId, author)), { error: "name: No braces or angle brackets" });
		assert.deepEqual(await inSpanish(() => m.campaigns.addDefaultAuthor(user.newsletterId, author)), { error: "name: Sin llaves ni corchetes angulares" });
	});

	test("says schema issues in Spanish, with their field", async () => {
		assert.deepEqual(await inSpanish(() => m.contacts.setContactStatus("6650f1c2e9b1d4a012345678", "everywhere")), {
			error: "status: Usa uno de estos: active, dormant, unsubscribed",
		});
		const author = { name: "x".repeat(61), email: "jane@example.com" };
		assert.deepEqual(await inSpanish(() => m.campaigns.addDefaultAuthor(user.newsletterId, author)), { error: "name: Como mucho 60 caracteres" });
	});

	test("from a dashboard action's own check is in Spanish too", async () => {
		assert.deepEqual(await as(user, () => m.newsletters.createNewsletter(null, form({ name: "" }))), { error: "Name your newsletter" });
		assert.deepEqual(await inSpanish(() => m.newsletters.createNewsletter(null, form({ name: "" }))), { error: "Ponle nombre a tu newsletter" });
	});
});

describe("an address check in the dashboard", () => {
	test("says a signup problem in Spanish when adding a contact, inviting someone and sending a test", async () => {
		const contact = { newsletterId: user.newsletterId, email: "jane@gmial.com", consent: "on" };
		assert.deepEqual(await as(user, () => m.contacts.addContact(null, form(contact))), { error: "Did you mean jane@gmail.com?" });
		assert.deepEqual(await inSpanish(() => m.contacts.addContact(null, form(contact))), { error: "¿Querías decir jane@gmail.com?" });

		const invite = form({ newsletterId: user.newsletterId, name: "Jane", email: "jane@gmial.com", role: "member" });
		assert.deepEqual(await inSpanish(() => m.team.inviteTeamMember(null, invite)), { error: "¿Querías decir jane@gmail.com?" });

		const campaign = await as(user, () => m.dashboard.runDashboardAction("create_campaign", { newsletter: user.newsletterId, subject: "Hi", content: "<p>Hi</p>" }));
		const sent = await inSpanish(() => m.dashboard.runDashboardAction("send_test_email", { id: campaign.output.id, to: ["jane@gmial.com"] }));
		assert.equal(sent.failure.message, "jane@gmial.com: ¿Querías decir jane@gmail.com?");
	});

	test("says a type in Spanish words", async () => {
		const { failure } = await inSpanish(() => m.dashboard.runDashboardAction("list_contacts", { limit: 1.5 }));
		assert.equal(failure.message, "limit: Debería ser un número entero");
		const english = await as(user, () => m.dashboard.runDashboardAction("list_contacts", { limit: 1.5 }));
		assert.equal(english.failure.message, "limit: Invalid input: expected int, received number");
	});
});

describe("errors.json", () => {
	test("has the English each keyed error is thrown with", async () => {
		const files = [...(await listSources("lib")), ...(await listSources("app"))];
		let checked = 0;
		for (const file of files) {
			const source = await readFile(join(ROOT, file), "utf8");
			for (const [, message, key] of source.matchAll(/actionError\(\s*[\w.[\]"]+,\s*"((?:[^"\\]|\\.)*)",\s*"([\w.]+)"\s*\)/g)) {
				assert.equal(en(key), message, `${file} ${key}`);
				checked++;
			}
		}
		assert.ok(checked >= 50, `checked ${checked}`);
	});

	test("has every key the code names, in both languages", async () => {
		const files = [...(await listSources("lib")), ...(await listSources("app")), ...(await listSources("components"))];
		const keys = new Set();
		for (const file of files) {
			const source = await readFile(join(ROOT, file), "utf8");
			for (const [, key] of source.matchAll(/actionError\([^;]*?,\s*[^;]*?,\s*"([\w.]+)"/g)) keys.add(key);
			for (const [, key] of source.matchAll(/toActionMessage\(\s*"([\w.]+)"/g)) keys.add(key);
		}
		const words = await readFile(join(ROOT, "lib/error-words.js"), "utf8");
		for (const [, key] of words.matchAll(/, "([a-z]+\.[\w.]+)"/g)) keys.add(key);
		assert.ok(keys.size >= 100, `found ${keys.size} keys`);
		for (const key of keys) {
			assert.ok(en.has(key), `en ${key}`);
			assert.ok(es.has(key), `es ${key}`);
		}
		assert.ok(getMessages("es").errors.domains.addFailed);
	});
});

describe("errors.json's English", () => {
	test("says sign-up refusals as lib/auth.js does", () => {
		for (const [code, message] of Object.entries(SIGNUP_ERRORS)) assert.equal(en(`signin.${code}`), message, code);
	});

	test("says errors with values as they're thrown", () => {
		const cases = [
			["team.full", { max: 5 }, "A newsletter's team has 5 people at most. Remove someone to invite someone else."],
			["team.alreadyInvited", { email: "jane@example.com" }, "jane@example.com is already invited"],
			["tests.dailyCap", { count: 1000 }, "Your tests reach 1,000 addresses outside your team a day. Try again tomorrow."],
			["contacts.badTag", { tag: "a,b" }, `tags: "a,b" isn't a tag (40 characters at most, no commas)`],
			["limits.dashboard", { action: "send a test email", limit: 30, window: "an hour" }, "You can send a test email 30 times an hour. Try again later."],
			["role.admin", { action: "send a campaign now" }, "Only the newsletter's admins can send a campaign now"],
		];
		for (const [key, values, message] of cases) assert.equal(en(key, values), message, key);
	});
});

describe("the English helpers write", () => {
	const settings = {
		name: "News",
		slug: "news",
		imageUrl: "",
		fromEmail: "news@example.com",
		replyTo: "",
		description: "",
		author: { bio: "", imageUrl: "" },
	};
	const messages = [
		getAuthorProblem({ name: "" }).message,
		getAuthorProblem({ name: "x".repeat(61) }).message,
		getAuthorProblem({ name: "{x}" }).message,
		getAuthorProblem({ email: "nope" }).message,
		getAuthorProblem({ imageUrl: "http://x" }).message,
		signupProblemInEnglish("jane@gmial.com"),
		checkFieldDefinition({ label: "" }).problem,
		checkFieldDefinition({ label: "Email", type: "text" }).problem,
		checkFieldDefinition({ label: "Plan", type: "text" }, [{ key: "plan" }]).problem,
		getNewsletterProblem({ ...settings, name: "" }),
		getSlugFormatProblem("Bad slug").message,
		getNewsletterProblem({ ...settings, fromEmail: "nope" }),
		getNewsletterProblem({ ...settings, description: "x".repeat(5000) }),
		NEWSLETTER_LIMIT_MESSAGE,
		getDomainProblem("nope"),
		getFromEmailSaveProblem({ fromEmail: "hi@elsewhere.example", slug: "news", sharedDomain: null }),
		resolveFrom({ newsletter: { fromEmail: "" } }).problem,
		resolveFrom({ newsletter: { fromEmail: "hi@elsewhere.example" }, sharedDomain: null }).problem,
		resolveFrom({ newsletter: { fromEmail: "hi@elsewhere.example" }, domains: [{ domain: "elsewhere.example" }], sharedDomain: null }).problem,
		getBodySizeProblem("x".repeat(2_000_000)),
		getBlockedMessage({ pauseReason: "Too many bounces." }, null),
		getBlockedMessage({}, null),
		...getMergeTagWarnings(["Hi {{nickname}} and {{first_name}}"], []).map(({ message }) => message),
		...[
			{ href: null, text: "Read" },
			{ href: "foo", text: "" },
			{ href: "mailto:nope", text: "Mail" },
			{ href: "file:///a", text: "x" },
			{ href: "http://localhost/a", text: "x" },
			{ href: "https://example.com", text: "x" },
			{ href: "https://elsewhere.io", text: "google.com" },
			{ href: "https://elsewhere.io", text: "" },
		].map((link) => getLinkWarning(link).message),
		...["<!-- x", '<div title="a>', "<div", "</div>", "<div><span></div>", "<div>hi", "<style>a{}</style><p>x</p>", "<form></form><p>a</p>", "<iframe></iframe><p>a</p>", "<p><a>no</a></p>"].map(
			(html) => getHtmlBlockWarnings(html)[0].message
		),
		...[
			[{ purpose: "dkim", state: "proxied" }],
			[{ purpose: "dkim", state: "different" }, { purpose: "mail-from", state: "different" }],
			[{ purpose: "spf", state: "missing" }],
		].map((problems) => getDnsProblemMessage("example.com", problems)),
		resolveFrom({
			newsletter: { fromEmail: "hi@elsewhere.example" },
			domains: [{ domain: "elsewhere.example", verified: true, dnsProblems: [{ purpose: "dkim", state: "missing" }] }],
			sharedDomain: null,
		}).problem,
		...[
			{ from: "bounced", to: "active" },
			{ from: "complained", to: "active" },
			{ from: "bounced", to: "active", reason: "no-mail-server" },
			{ from: "bounced", to: "active", reason: "spam-domain" },
			{ from: "unsubscribed", to: "dormant" },
			{ from: "pending", to: "dormant" },
			{ from: "unsubscribed", to: "active" },
			{ from: "pending", to: "active" },
		].map((change) => getStatusChangeProblem(change).message),
		getConfirmationProblem({ subject: "" }),
		getConfirmationProblem({ subject: "Confirm", format: "markdown", content: "Hi" }),
		getLastChanceProblem({ subject: "" }),
		getLastChanceProblem({ subject: "Still there?", format: "markdown", content: "Hi" }),
		...[
			{ layout: "grid" },
			{ headline: "x".repeat(500) },
			{ subheadline: "x".repeat(1000) },
			{ buttonText: "x".repeat(200) },
			{ placeholder: "x".repeat(200) },
			{ allowedDomains: Array.from({ length: 100 }, (_, index) => `site${index}.example`) },
			{ allowedDomains: ["not a site"] },
		].map((change) => getSignupFormProblem({ layout: "inline", buttonText: "", placeholder: "", allowedDomains: [], ...change })),
		parseSocialLinks("http://x.example").error,
		parseSocialLinks(Array.from({ length: 20 }, (_, index) => `https://site${index}.example`).join("\n")).error,
		...[
			{ googleAnalytics: "UA-1234-1" },
			{ googleAnalytics: "GTM-ABCDEF" },
			{ googleAnalytics: "nope" },
			{ googleTagManager: "G-ABCDEF1" },
			{ googleTagManager: "nope" },
			{ metaPixel: "nope" },
		].map(getAnalyticsProblem),
		...[
			"hello",
			"<!doctype html>",
			"<head></head>",
			"<body></body>",
			"<base href='https://a.example'>",
			"<meta name='x'>",
			"<!-- open",
			"<script",
			"<script src='a",
			"</div>",
			"<script />",
			"<script>",
			"<div></div>",
			"<script onload='x()'></script>",
			"<link rel='stylesheet'>",
			"<script src='http://a.example/x.js'></script>",
			"<script src='nope'></script>",
			"<script src='https://a.example/x.js'>run()</script>",
			"<script src='https://www.googletagmanager.com/gtag/js?id=G-ABCDEF1'></script>",
			"<script type='application/ld+json'>{</script>",
			"<script>document.write('x')</script>",
			`<script>${"<script></script>".repeat(60)}`,
		].map((code) => readCustomCode(code).problem.message),
		...["nope", "biplamail.example", "example.com"].map((host) => getWebsiteHostProblem(host, { sharedDomain: "biplamail.example", appHost: "app.biplamail.example" })),
		...["<p>lorem ipsum</p>", "<p>&lt;b&gt;hi&lt;/b&gt;</p>", "<p>[x](https://a.com)</p>", "<p>**bold**</p>", "<p># Title</p>"].map((html) => findContentWarnings(html)[0].message),
	];

	test("are known to the dashboard, whose English is the same", () => {
		for (const message of messages) {
			assert.equal(typeof message, "string");
			const words = findErrorWords(message);
			assert.ok(words, `no words for ${message}`);
			assert.equal(translateMessage(en, message), message);
			assert.notEqual(translateMessage(es, message), message, message);
		}
	});

	test("thrown as written in their files", async () => {
		const thrown = {
			"lib/contact-import.js": [
				"Newsletter not found",
				"Import not found",
				"Confirm that these people agreed to receive your emails",
				"This import didn't leave this address out",
				"Only role addresses and throwaway inboxes can be brought back",
				"This address unsubscribed, bounced or complained before",
			],
			"lib/import-jobs.js": ["No rows", "This import stopped: start a new one", "The account is gone", "Part of the file couldn't be imported", "The upload stopped before the end of the file"],
			"lib/contacts.js": [
				"Their address bounced, so it can't be emailed again",
				"They marked an email as spam, so they can't be emailed again",
				"The email provider refused this address, so it can't be emailed again",
				"This address is on your account's do-not-email list",
			],
			"lib/team.js": ["Throwaway inboxes can't join a team"],
			"lib/website-domains.js": ["This server doesn't put websites on your own domain", "Add a domain for the website first", "The newsletter has no website domain"],
			"lib/website-code-check.js": ["this script nests too deeply for browsers to read.", "this script ends too early: a } or a ) is missing."],
		};
		for (const [file, messages] of Object.entries(thrown)) {
			const source = await readFile(join(ROOT, file), "utf8");
			for (const message of messages) {
				assert.ok(source.includes(`"${message}"`), `${file}: ${message}`);
				assert.notEqual(translateMessage(es, message), message, message);
			}
		}
		const written = [
			"An import takes 50,000 rows at most",
			"500 rows at most per request",
			"Only the emails this server allows can sign in: add jane@example.com to ALLOWED_EMAILS first",
			"news.example.com is already used by another Biplamail newsletter",
			"news.example.com is used by another site on Vercel, where Biplamail runs. Remove it there, then check again.",
			"Couldn't connect news.example.com yet. Try again later.",
			"Remove news.example.com first: a newsletter has one domain at a time",
			"Custom code, line 3: this script has a JavaScript error: Unexpected token ')'.",
			"plan: Max isn't on sale yet. get_billing lists the plans on sale",
		];
		for (const message of written) {
			assert.equal(translateMessage(en, message), message);
			assert.notEqual(translateMessage(es, message), message, message);
		}
	});

	test("in Spanish", () => {
		assert.equal(translateMessage(es, "Did you mean jane@gmail.com?"), "¿Querías decir jane@gmail.com?");
		assert.equal(translateMessage(es, "jane@example.com: This address can't receive email"), "jane@example.com: Esta dirección no puede recibir emails");
		assert.equal(
			translateMessage(es, "You have 1,200 subscribers and your plan allows 1,000. Upgrade to send."),
			"Tienes 1.200 suscriptores y tu plan permite 1.000. Mejora tu plan para enviar."
		);
		assert.equal(translateMessage(en, "You have 1,200 subscribers and your plan allows 1,000. Upgrade to send."), "You have 1,200 subscribers and your plan allows 1,000. Upgrade to send.");
		assert.equal(translateMessage(es, "Something else"), "Something else");
		assert.equal(
			translateMessage(es, getDnsProblemMessage("example.com", [{ purpose: "dkim", state: "missing" }, { purpose: "mail-from", state: "missing" }])),
			"Los registros de firma (DKIM) y de ruta de retorno de example.com ya no están en su DNS. Vuelve a añadirlos."
		);
		assert.equal(
			translateMessage(es, "example.com's DNS record is behind a proxy, which hides it from inboxes. On Cloudflare, set it to DNS only. Then click Check now on the Domains page."),
			"El registro DNS de example.com está detrás de un proxy, que lo oculta a los buzones. En Cloudflare, ponlo en DNS only. Luego pulsa Comprobar ahora en Dominios."
		);
		assert.equal(translateMessage(es, getStatusChangeProblem({ from: "pending", to: "dormant" }).message), "Un contacto pendiente no puede pasar a inactivo");
		assert.equal(
			translateMessage(es, "Custom code, line 2: leave out <head>: custom code already goes in the head of your pages."),
			"Código personalizado, línea 2: quita <head>: el código personalizado ya va en el head de tus páginas."
		);
		assert.equal(translateMessage(es, "An import takes 50,000 rows at most"), "Una importación admite como mucho 50.000 filas");
		assert.equal(translateMessage(es, "plan: Max isn't on sale yet. get_billing lists the plans on sale"), "plan: Max aún no está a la venta");
		const [gap] = getMergeTagWarnings(["Hi {{first_name}}"], []);
		assert.equal(translateMessage(es, gap.message), "{{first_name}} deja un hueco a los lectores sin nombre: añade | y una palabra dentro de las llaves");
	});
});

// The English a signup address check reads in (MF-4 turned it into a key in reader.signupProblems).
function signupProblemInEnglish(email) {
	const { key, values } = findSignupEmailProblem(email);
	return getLanguageT("en", "reader")(`signupProblems.${key}`, values);
}
