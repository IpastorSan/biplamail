import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { signIn, startTestApp } from "./helpers/app.mjs";
import { runWithRequest } from "./stubs/next-headers.mjs";

// Public pages are Spanish at their path and English under /en/ (proxy.js), with hreflang links between the two; the
// dashboard has no prefix and follows the user menu's cookie.
let app;
let m;

before(async () => {
	app = await startTestApp();
	m = {
		proxy: (await import("../proxy.js")).proxy,
		NextRequest: (await import("next/server")).NextRequest,
		links: await import("../lib/i18n/links.js"),
		rootLayout: (await import("../components/RootDocument.jsx")).LayoutRoot,
		siteLayout: await import("../app/(site)/layout.js"),
		HeaderSite: (await import("../components/HeaderSite.jsx")).default,
	};
});

after(() => app?.stop());

function visit(path, { cookie, host = "localhost:3000" } = {}) {
	const request = new m.NextRequest(new URL(path, "http://localhost:3000"), { headers: { host, ...(cookie && { cookie }) } });
	return m.proxy(request);
}

// What the proxy decided, with the request headers it passes on to the page.
function outcome(response) {
	const rewrite = response.headers.get("x-middleware-rewrite");
	const passed = (response.headers.get("x-middleware-override-headers") ?? "").split(",").filter((name) => name.startsWith("x-biplamail-"));
	const headers = Object.fromEntries(passed.map((name) => [name, response.headers.get(`x-middleware-request-${name}`)]));
	if (rewrite) return { rewrite: new URL(rewrite).pathname, headers };
	if (response.headers.get("x-middleware-next")) return { next: true, headers };
	return { status: response.status, location: response.headers.get("location") };
}

// The page as Next renders it for a request with these headers (the cookie jar empty unless given).
function inRequest(headers, run, jar = new Map()) {
	return runWithRequest({ jar, headers }, run);
}

async function renderRoot(headers, jar) {
	return inRequest(headers, async () => renderToStaticMarkup(await m.rootLayout({ children: createElement("main", null, "page") })), jar);
}

describe("the proxy", () => {
	test("renders /en/<path> from the page at <path> in English, and the plain path in Spanish", async () => {
		assert.deepEqual(outcome(await visit("/en/help")), { rewrite: "/help", headers: { "x-biplamail-locale": "en", "x-biplamail-path": "/help" } });
		assert.deepEqual(outcome(await visit("/en/docs/mcp")), { rewrite: "/docs/mcp", headers: { "x-biplamail-locale": "en", "x-biplamail-path": "/docs/mcp" } });
		assert.deepEqual(outcome(await visit("/help/team")), { next: true, headers: { "x-biplamail-locale": "es", "x-biplamail-path": "/help/team" } });
	});

	test("never sends /en/<path> off the site", async () => {
		for (const path of ["/en//evil.com", "/en/\\evil.com", "/en//evil.com/x?next=1"]) {
			const { location } = outcome(await visit(path));
			assert.equal(new URL(location).host, "localhost:3000", path);
		}
	});

	test("sends /en/<dashboard path> to the path itself, query kept, signed in or not", async () => {
		assert.deepEqual(outcome(await visit("/en/campaigns?status=sent")), { status: 307, location: "http://localhost:3000/campaigns?status=sent" });
		assert.deepEqual(outcome(await visit("/en/signin")), { status: 307, location: "http://localhost:3000/signin" });
		const user = await signIn("locale-dashboard@example.com");
		const cookie = [...user.jar].map(([name, value]) => `${name}=${value}`).join("; ");
		assert.deepEqual(outcome(await visit("/en/campaigns", { cookie })), { status: 307, location: "http://localhost:3000/campaigns" });
		assert.deepEqual(outcome(await visit("/en", { cookie })), { status: 307, location: "http://localhost:3000/" });
		assert.deepEqual(outcome(await visit("/campaigns", { cookie })), { next: true, headers: {} });
	});

	test("leaves paths that only start like the prefix alone", async () => {
		assert.deepEqual(outcome(await visit("/english")), { status: 307, location: "http://localhost:3000/signin?next=%2Fenglish" });
	});
});

describe("public pages", () => {
	test("/help renders in Spanish and /en/help in English, whatever the cookie says", async () => {
		const english = new Map([["biplamail-locale", "en"]]);
		assert.match(await renderRoot({ "x-biplamail-locale": "es", "x-biplamail-path": "/help" }, english), /^<html lang="es"/);
		assert.match(await renderRoot({ "x-biplamail-locale": "en", "x-biplamail-path": "/help" }), /^<html lang="en"/);
	});

	test("link each language's version with hreflang, name their own as canonical and tell social cards their locale", async () => {
		const languages = { es: "/help", en: "/en/help", "x-default": "/help" };
		const spanish = await inRequest({ "x-biplamail-locale": "es", "x-biplamail-path": "/help" }, () => m.siteLayout.generateMetadata());
		assert.deepEqual(spanish.alternates, { canonical: "/help", languages });
		assert.equal(spanish.openGraph.locale, "es_ES");
		assert.equal(spanish.openGraph.url, "/help");
		const english = await inRequest({ "x-biplamail-locale": "en", "x-biplamail-path": "/help" }, () => m.siteLayout.generateMetadata());
		assert.deepEqual(english.alternates, { canonical: "/en/help", languages });
		assert.equal(english.openGraph.locale, "en_US");
		assert.equal(english.openGraph.url, "/en/help");
	});

	test("the header links within the page's language, sign-in aside, and to the page in each language", async () => {
		const html = await inRequest({ "x-biplamail-locale": "en", "x-biplamail-path": "/" }, async () => renderToStaticMarkup(await m.HeaderSite()));
		assert.match(html, /href="\/en\/help"/);
		assert.match(html, /href="\/en\/docs"/);
		assert.match(html, /href="\/signin"/);
		assert.match(html, /<a href="\/" hrefLang="es" lang="es" aria-label="Español"/);
		assert.match(html, /<a href="\/en" hrefLang="en" lang="en" aria-label="English" aria-current="page"/);
	});
});

describe("links", () => {
	test("localizePath prefixes paths for English only, and splitLocalePath undoes it", () => {
		const { localizePath, splitLocalePath } = m.links;
		assert.equal(localizePath("/help/team", "en"), "/en/help/team");
		assert.equal(localizePath("/", "en"), "/en");
		assert.equal(localizePath("/?q=1", "en"), "/en?q=1");
		assert.equal(localizePath("/help", "es"), "/help");
		for (const href of ["https://example.com/help", "//example.com", "#top"]) assert.equal(localizePath(href, "en"), href);
		assert.deepEqual(splitLocalePath("/en/help/team"), { locale: "en", path: "/help/team" });
		assert.deepEqual(splitLocalePath("/en"), { locale: "en", path: "/" });
		assert.deepEqual(splitLocalePath("/help"), { locale: "es", path: "/help" });
		assert.deepEqual(splitLocalePath("/english"), { locale: "es", path: "/english" });
	});
});
