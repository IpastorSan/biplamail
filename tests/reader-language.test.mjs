import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createConfirmToken } from "../lib/confirmation.js";
import { createKeepToken } from "../lib/last-chance.js";
import { createUnsubscribeToken } from "../lib/unsubscribe.js";
import { activate, addAuthor, as, callApi, catchRedirect, form, signIn, startTestApp } from "./helpers/app.mjs";
import { resolveAsync } from "./helpers/render.mjs";
import { runWithRequest } from "./stubs/next-headers.mjs";

// What readers see (the website, the unsubscribe, confirm and keep pages, the signup form for other sites) is in the
// newsletter's language, whatever the visitor's own: here a visitor whose dashboard cookie and proxy header say English.
let app;
let m;
let es;
let en;

// A cookie jar that remembers which cookies were read.
class JarSpy extends Map {
	reads = [];
	has(name) {
		this.reads.push(name);
		return super.has(name);
	}
	get(name) {
		this.reads.push(name);
		return super.get(name);
	}
}

// readerToken: the link's token, which the proxy passes on to the page's root layout.
function asEnglishVisitor(run, readerToken) {
	const jar = new JarSpy([["biplamail-locale", "en"]]);
	const headers = { "x-biplamail-locale": "en", ...(readerToken && { "x-biplamail-reader-token": readerToken }) };
	return runWithRequest({ jar, headers }, async () => ({ html: await run(), reads: jar.reads }));
}

async function render(node) {
	return renderToStaticMarkup(await resolveAsync(node));
}

async function publishNewsletter(user, key, { name, language }) {
	const response = await callApi("POST", "/api/v1/newsletters", { key, body: { name, language, postalAddress: "1 Main St, Paris" } });
	assert.equal(response.status, 201, JSON.stringify(response.body));
	const newsletter = response.body;
	await addAuthor(user, newsletter.id);
	const rows = [{ email: `reader@${newsletter.slug}.example.org`, status: "active" }];
	await as(user, () => m.contacts.importContacts({ newsletterId: newsletter.id, consent: true, rows }));
	const id = (await as(user, () => catchRedirect(m.campaigns.createCampaign(newsletter.id)))).split("/").at(-1);
	await as(user, () => m.campaigns.saveCampaign(id, { subject: "First issue", previewText: "Hello", body: "<p>Hello readers</p>" }));
	assert.deepEqual(await as(user, () => m.campaigns.sendCampaign(id, {})), { ok: true });
	const contact = await m.Contact.findOne({ accountId: user.accountId, newsletterId: newsletter.id }).lean();
	return { ...newsletter, contactId: contact._id };
}

before(async () => {
	app = await startTestApp();
	m = {
		archiveLayout: (await import("../app/archive/[slug]/layout.js")).default,
		archivePage: (await import("../app/archive/[slug]/page.js")).default,
		unsubscribePage: await import("../app/unsubscribe/page.js"),
		unsubscribeLayout: (await import("../app/unsubscribe/layout.js")).default,
		confirmPage: (await import("../app/confirm/page.js")).default,
		keepPage: (await import("../app/keep/page.js")).default,
		confirmLayout: (await import("../app/confirm/layout.js")).default,
		keepLayout: (await import("../app/keep/layout.js")).default,
		embedRoute: await import("../app/embed/[id]/route.js"),
		embedApi: await import("../app/api/embed/[id]/route.js"),
		archive: await import("../app/archive/actions.js"),
		proxy: (await import("../proxy.js")).proxy,
		NextRequest: (await import("next/server")).NextRequest,
		campaigns: await import("../app/(app)/campaigns/actions.js"),
		contacts: await import("../app/(app)/contacts/actions.js"),
		newsletters: await import("../app/(app)/newsletters/actions.js"),
		apiKeys: await import("../app/(app)/api-keys/actions.js"),
		Contact: (await import("../models/Contact.js")).default,
	};
	const user = await signIn("reader-language@example.com");
	await activate(user);
	const { key } = await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Agent", level: "full" })));
	es = await publishNewsletter(user, key, { name: "Notas de campo", language: "es" });
	en = await publishNewsletter(user, key, { name: "Field notes", language: "en" });
	for (const newsletter of [es, en]) {
		const saved = await as(user, () => m.newsletters.saveSignupForm(newsletter.id, { enabled: true }));
		assert.equal(saved.ok, true, saved.error);
	}
});

after(() => app?.stop());

async function renderWebsite(newsletter) {
	const params = Promise.resolve({ slug: newsletter.slug });
	return asEnglishVisitor(async () => render(await m.archiveLayout({ children: await m.archivePage({ params }), params })));
}

describe("the website", () => {
	test("is in its newsletter's language, from <html lang> to its words, and reads no cookie", async () => {
		const { html, reads } = await renderWebsite(es);
		assert.match(html, /^<html lang="es"/);
		assert.match(html, />Último número</);
		assert.match(html, />Suscribirme</);
		assert.match(html, /placeholder="tu@ejemplo.com"/);
		assert.match(html, /aria-label="Apariencia"/);
		assert.doesNotMatch(html, />Subscribe</);
		assert.deepEqual(reads, [], "the cookie stays unread, so the page can be cached");
	});

	test("an English newsletter's stays as it was", async () => {
		const { html, reads } = await renderWebsite(en);
		assert.match(html, /^<html lang="en"/);
		assert.match(html, />Latest issue</);
		assert.match(html, />Subscribe</);
		assert.match(html, /placeholder="you@example.com"/);
		assert.deepEqual(reads, []);
	});

	test("its signup form's errors come in the language the form is in", async () => {
		const subscribe = (language) => runWithRequest({}, () => m.archive.subscribe(null, form({ newsletter: es.slug, email: "nope", language })));
		assert.deepEqual(await subscribe("es"), { error: "Escribe un email válido" });
		assert.deepEqual(await subscribe("en"), { error: "Enter a valid email" });
	});

	test("so do the checks on the address itself", async () => {
		const subscribe = (language) => runWithRequest({}, () => m.archive.subscribe(null, form({ newsletter: es.slug, email: "ana@gmial.com", language })));
		assert.deepEqual(await subscribe("es"), { error: "¿Querías decir ana@gmail.com?" });
		assert.deepEqual(await subscribe("en"), { error: "Did you mean ana@gmail.com?" });
	});
});

describe("the pages emails link to", () => {
	const unsubscribe = (newsletter) => createUnsubscribeToken({ contactId: newsletter.contactId, newsletterId: newsletter.id });

	test("unsubscribe: in the newsletter's language, its title and <html lang> too", async () => {
		const searchParams = Promise.resolve({ token: unsubscribe(es) });
		const { html } = await asEnglishVisitor(() => render(createElement(m.unsubscribePage.default, { searchParams })));
		assert.match(html, />¿Darte de baja de Notas de campo\?</);
		assert.match(html, />Darme de baja</);
		const metadata = await runWithRequest({}, () => m.unsubscribePage.generateMetadata({ searchParams }));
		assert.equal(metadata.title, "Darse de baja");

		const english = await asEnglishVisitor(() => render(createElement(m.unsubscribePage.default, { searchParams: Promise.resolve({ token: unsubscribe(en) }) })));
		assert.match(english.html, />Unsubscribe from Field notes\?</);
	});

	test("their root layout takes the language from the link the proxy passes on, never from the visitor's", async () => {
		const response = await m.proxy(new m.NextRequest(`http://localhost:3000/unsubscribe?token=${unsubscribe(es)}`, { headers: { "x-biplamail-reader-token": "forged" } }));
		assert.equal(response.headers.get("x-middleware-request-x-biplamail-reader-token"), unsubscribe(es));

		const layout = (token, cookie = "en") =>
			runWithRequest({ jar: new Map([["biplamail-locale", cookie]]), headers: { "x-biplamail-reader-token": token } }, async () =>
				render(await m.unsubscribeLayout({ children: null }))
			);
		assert.match(await layout(unsubscribe(es)), /^<html lang="es"/);
		assert.match(await layout(unsubscribe(en), "es"), /^<html lang="en"/);
		assert.match(await layout("not-a-token", "es"), /^<html lang="en"/, "a link that doesn't work: the server's language");
	});

	test("confirm and keep: in the newsletter's language", async () => {
		const token = createConfirmToken({ contactId: es.contactId, newsletterId: es.id });
		const confirmPage = createElement(m.confirmPage, { searchParams: Promise.resolve({ token }) });
		const confirm = await asEnglishVisitor(async () => render(await m.confirmLayout({ children: confirmPage })), token);
		assert.match(confirm.html, /Confirma tu suscripción a Notas de campo/);
		assert.match(confirm.html, />Confirmar mi suscripción</);

		const keepToken = createKeepToken({ contactId: es.contactId, newsletterId: es.id });
		const keepPage = createElement(m.keepPage, { searchParams: Promise.resolve({ token: keepToken }) });
		const keep = await asEnglishVisitor(async () => render(await m.keepLayout({ children: keepPage })), keepToken);
		assert.match(keep.html, /¿Quieres seguir recibiendo Notas de campo\?/);
	});
});

describe("the signup form for other sites", () => {
	const frame = async (newsletter) => {
		const request = new Request(`http://localhost:3000/embed/${newsletter.id}`, { headers: { "x-forwarded-for": "198.51.100.77" } });
		return (await m.embedRoute.GET(request, { params: Promise.resolve({ id: newsletter.id }) })).text();
	};

	test("is in its newsletter's language", async () => {
		const html = await frame(es);
		assert.match(html, /^<!doctype html><html lang="es">/);
		assert.match(html, /<title>Suscríbete a Notas de campo<\/title>/);
		assert.match(html, />Suscribirme<\/button>/);
		assert.match(html, /placeholder="tu@ejemplo.com"/);
		assert.match(html, /<strong>Revisa tu bandeja de entrada<\/strong>/);
		assert.match(html, /Haz clic en el enlace que hemos enviado a <span data-email><\/span> para confirmar/);
		assert.match(html, /<input type="hidden" name="language" value="es">/);
	});

	test("an English newsletter's stays as it was", async () => {
		const html = await frame(en);
		assert.match(html, /^<!doctype html><html lang="en">/);
		assert.match(html, /<title>Subscribe to Field notes<\/title>/);
		assert.match(html, />Subscribe<\/button>/);
		assert.match(html, /Click the link we sent to <span data-email><\/span> to confirm\. Until you do, you won&#39;t get a single issue\./);
	});

	test("tells a reader what's wrong with their address in its newsletter's language", async () => {
		const signup = async (newsletter) => {
			const request = new Request(`http://localhost:3000/api/embed/${newsletter.id}`, {
				method: "POST",
				headers: { "content-type": "application/json", origin: "https://site.example", "x-forwarded-for": "198.51.100.78" },
				body: JSON.stringify({ email: "ana@gmial.com" }),
			});
			const response = await m.embedApi.POST(request, { params: Promise.resolve({ id: newsletter.id }) });
			return { status: response.status, body: await response.json() };
		};
		assert.deepEqual(await signup(es), { status: 400, body: { error: "¿Querías decir ana@gmail.com?" } });
		assert.deepEqual(await signup(en), { status: 400, body: { error: "Did you mean ana@gmail.com?" } });
	});
});
