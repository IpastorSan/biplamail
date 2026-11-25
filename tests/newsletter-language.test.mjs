import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { activate, anonymous, as, callApi, form, signIn, startTestApp } from "./helpers/app.mjs";

// Each newsletter's emails and website are in its own language, es or en, es for new ones and for those saved before
// it had one. The dashboard's General page, the REST API and MCP read and change it.
let app;
let m;
let jane;

async function callTool(key, name, args) {
	const request = new Request("http://localhost:3000/mcp", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
			"mcp-protocol-version": "2025-06-18",
			authorization: `Bearer ${key}`,
		},
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
	});
	const text = await (await anonymous(() => m.mcpRoute.POST(request))).text();
	const { result } = JSON.parse(text.split("\n").find((line) => line.startsWith("data: ")).slice(6));
	return result.structuredContent ?? JSON.parse(result.content[0].text);
}

function stored(id) {
	return m.Newsletter.findOne({ _id: id, accountId: jane.accountId }).lean();
}

function api(method, path, body) {
	return callApi(method, `/api/v1${path}`, { key: jane.key, body });
}

before(async () => {
	app = await startTestApp();
	m = {
		newsletters: await import("../app/(app)/newsletters/actions.js"),
		apiKeys: await import("../app/(app)/api-keys/actions.js"),
		mcpRoute: await import("../app/mcp/route.js"),
		Newsletter: (await import("../models/Newsletter.js")).default,
		FormNewsletter: (await import("../components/FormNewsletter.jsx")).default,
		TooltipProvider: (await import("../components/ui/tooltip.jsx")).TooltipProvider,
	};
	jane = await signIn("jane-language@example.com");
	await activate(jane);
	jane.key = (await as(jane, () => m.apiKeys.createApiKey(null, form({ name: "Agent", level: "full" })))).key;
});

after(() => app?.stop());

test("new newsletters are in Spanish; the REST API changes the language and reads it back", async () => {
	const created = await api("POST", "/newsletters", { name: "Field notes" });
	assert.equal(created.status, 201, JSON.stringify(created.body));
	assert.equal(created.body.language, "es");
	assert.equal((await stored(created.body.id)).language, "es");

	const updated = await api("PATCH", `/newsletters/${created.body.id}`, { language: "en" });
	assert.equal(updated.status, 200, JSON.stringify(updated.body));
	assert.equal(updated.body.language, "en");
	assert.equal((await api("GET", `/newsletters/${created.body.id}`)).body.language, "en");

	const otherChange = await api("PATCH", `/newsletters/${created.body.id}`, { description: "One idea a week." });
	assert.equal(otherChange.body.language, "en", "a change that leaves it out keeps it");

	const refused = await api("PATCH", `/newsletters/${created.body.id}`, { language: "fr" });
	assert.equal(refused.status, 400);
	assert.equal(refused.body.error.code, "validation_failed");
	assert.equal((await api("GET", `/newsletters/${created.body.id}`)).body.language, "en");

	const english = await api("POST", "/newsletters", { name: "Night notes", language: "en" });
	assert.equal(english.body.language, "en", "create_newsletter takes it too");
});

test("MCP reads and changes it", async () => {
	const { newsletters } = await callTool(jane.key, "list_newsletters", {});
	const { id } = newsletters.find(({ name }) => name === "Field notes");
	assert.equal((await callTool(jane.key, "update_newsletter", { id, language: "es" })).language, "es");
	assert.equal((await callTool(jane.key, "get_newsletter", { id })).language, "es");
});

test("a newsletter saved before it had a language is in Spanish", async () => {
	const { body } = await api("POST", "/newsletters", { name: "Old notes" });
	await m.Newsletter.collection.updateOne({ _id: new mongoose.Types.ObjectId(body.id) }, { $unset: { language: "" } });
	assert.equal((await api("GET", `/newsletters/${body.id}`)).body.language, "es");
	await m.Newsletter.deleteOne({ _id: body.id, accountId: jane.accountId });
});

test("the General page shows it and saves it with the page's other fields", async () => {
	const newsletter = await m.Newsletter.findOne({ accountId: jane.accountId, name: "Field notes" }).lean();
	const html = renderToStaticMarkup(
		createElement(
			m.TooltipProvider,
			null,
			createElement(m.FormNewsletter, { section: "general", newsletter, domains: [], sharedDomain: null, appUrl: "http://localhost:3000" })
		)
	);
	assert.match(html, /Language of emails and website/);
	assert.match(html, /Spanish/);

	const saved = await as(jane, () =>
		m.newsletters.saveNewsletter(
			null,
			form({ id: String(newsletter._id), section: "general", name: "Field notes", slug: newsletter.slug, imageUrl: "", language: "en" })
		)
	);
	assert.equal(saved.ok, true, JSON.stringify(saved));
	assert.equal((await stored(newsletter._id)).language, "en");

	const refused = await as(jane, () =>
		m.newsletters.saveNewsletter(
			null,
			form({ id: String(newsletter._id), section: "general", name: "Field notes", slug: newsletter.slug, imageUrl: "", language: "fr" })
		)
	);
	assert.ok(refused.error);
	assert.equal((await stored(newsletter._id)).language, "en");
});
