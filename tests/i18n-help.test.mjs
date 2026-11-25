import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HELP_ARTICLES, localizeHelpArticle } from "../lib/help.js";
import { ProviderI18n } from "../lib/i18n/client.js";
import { createT } from "../lib/i18n/locale.js";
import { getMessages } from "../lib/i18n/messages.js";
import { runWithRequest } from "./stubs/next-headers.mjs";

// The help center in both languages: Spanish at /help, English at /en/help (the proxy's header says which), with the
// index's and articles' frame from the help namespace and each article's Spanish body from the es.jsx next to its page.
const HELP_DIR = "app/(site)/help";

// What the translations got wrong, like a missing key, which use-intl only reports.
async function watchErrors(run) {
	const errors = [];
	const original = console.error;
	console.error = (...args) => {
		const text = args.map(String).join(" ");
		if (/MISSING_MESSAGE|INSUFFICIENT_PATH|FORMATTING_ERROR|INVALID_KEY/.test(text)) errors.push(text);
		else original(...args);
	};
	try {
		return { result: await run(), errors };
	} finally {
		console.error = original;
	}
}

// A help page as a request in this locale renders it, inside the provider the root layout gives its client parts.
async function renderPage(path, locale) {
	const { default: Page } = await import(`../${HELP_DIR}/${path ? `${path}/` : ""}page.js`);
	const { result, errors } = await watchErrors(() =>
		runWithRequest({ headers: { "x-mailfast-locale": locale } }, async () =>
			renderToStaticMarkup(createElement(ProviderI18n, { locale, messages: getMessages(locale) }, await Page()))
		)
	);
	assert.deepEqual(errors, [], `${path || "index"} in ${locale}`);
	return result;
}

describe("the help center's frame", () => {
	test("the English messages say what lib/help.js says about each article", () => {
		const t = createT("en", "help");
		for (const article of HELP_ARTICLES) assert.deepEqual(localizeHelpArticle(article, t), article, article.slug);
	});

	test("every article has its own Spanish title, summary and group, and a description search results show whole", () => {
		const t = createT("es", "help");
		for (const article of HELP_ARTICLES) {
			const spanish = localizeHelpArticle(article, t);
			for (const key of ["group", "title", "summary", "description"]) assert.notEqual(spanish[key], article[key], `${article.slug}: ${key}`);
			assert.ok(spanish.description.length >= 50 && spanish.description.length <= 200, `${article.slug}: ${spanish.description}`);
		}
	});

	test("/help is in Spanish, and in English at /en/help, its links in the same language", async () => {
		const spanish = await renderPage("", "es");
		assert.match(spanish, /<h1[^>]*>Cómo funciona Mailfast<\/h1>/);
		assert.match(spanish, /Preguntas frecuentes/);
		assert.match(spanish, /href="\/help\/sending"[^>]*>.*?Enviar y programar/s);
		assert.match(spanish, /href="\/docs"/);

		const english = await renderPage("", "en");
		assert.match(english, /<h1[^>]*>How Mailfast works<\/h1>/);
		assert.match(english, /href="\/en\/help\/sending"[^>]*>.*?Sending and scheduling/s);
		assert.match(english, /href="\/en\/docs"/);
		assert.doesNotMatch(english, /href="\/help/, "every link to the help center stays in English");
	});
});
