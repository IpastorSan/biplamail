import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HELP_ARTICLES, getHelpArticles, localizeHelpArticle } from "../lib/help.js";
import { PLANS } from "../lib/plans.js";
import { ProviderI18n } from "../lib/i18n/client.js";
import { createLocaleFormat, createT } from "../lib/i18n/locale.js";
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
		runWithRequest({ headers: { "x-biplamail-locale": locale } }, async () =>
			renderToStaticMarkup(createElement(ProviderI18n, { locale, messages: getMessages(locale) }, await Page()))
		)
	);
	assert.deepEqual(errors, [], `${path || "index"} in ${locale}`);
	return result;
}

// Runs code on Biplamail Cloud ("true") or a self-hosted server (""), and puts the setting back after.
async function withCloud(cloud, run) {
	const previous = process.env.BIPLAMAIL_CLOUD;
	process.env.BIPLAMAIL_CLOUD = cloud;
	try {
		return await run();
	} finally {
		if (previous === undefined) delete process.env.BIPLAMAIL_CLOUD;
		else process.env.BIPLAMAIL_CLOUD = previous;
	}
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
		assert.match(spanish, /<h1[^>]*>Cómo funciona Biplamail<\/h1>/);
		assert.match(spanish, /Preguntas frecuentes/);
		assert.match(spanish, /href="\/help\/sending"[^>]*>.*?Enviar y programar/s);
		assert.match(spanish, /href="\/docs"/);

		const english = await renderPage("", "en");
		assert.match(english, /<h1[^>]*>How Biplamail works<\/h1>/);
		assert.match(english, /href="\/en\/help\/sending"[^>]*>.*?Sending and scheduling/s);
		assert.match(english, /href="\/en\/docs"/);
		assert.doesNotMatch(english, /href="\/help/, "every link to the help center stays in English");
	});
});

describe("the help center's articles", () => {
	// Translated so far: each has an es.jsx next to its page.js.
	const TRANSLATED = ["getting-started", "newsletters", "sender-addresses", "website", "website-analytics", "team", "design", "writing", "sending", "deliverability", "warm-up", "list-cleanup", "account", "api-and-ai", "notifications", "plans", "importing-contacts", "contacts"];
	const ids = (html) => [...html.matchAll(/<h2 id="([^"]+)"/g)].map(([, id]) => id);
	const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href.replace(/^\/en(?=\/|$)/, "") || "/");

	test("/help/sending is in Spanish, with its frame, and in English at /en/help/sending", async () => {
		const spanish = await renderPage("sending", "es");
		assert.match(spanish, /<h1[^>]*>Enviar y programar<\/h1>/);
		assert.match(spanish, /<h2 id="first-send">Primeros envíos por tandas<\/h2>/);
		assert.match(spanish, /<nav aria-label="En esta página"/);
		assert.match(spanish, />Siguiente</);
		assert.doesNotMatch(spanish, /The review step|Sending and scheduling/);

		const english = await renderPage("sending", "en");
		assert.match(english, /<h1[^>]*>Sending and scheduling<\/h1>/);
		assert.match(english, /<h2 id="first-send">First sends in steps<\/h2>/);
		assert.match(english, /href="\/en\/help\/writing#author"/, "links between articles stay in English");
		assert.match(english, /<a href="\/newsletters\/sender">/, "dashboard links have no prefix");
	});

	test("/help/plans is in Spanish with the plans' prices in Spanish, and in English at /en/help/plans", () =>
		withCloud("true", async () => {
			const { formatNumber, formatUsd } = createLocaleFormat("es");
			const spanish = await renderPage("plans", "es");
			assert.match(spanish, /<h1[^>]*>Planes y facturación<\/h1>/);
			assert.match(spanish, /<h2 id="emails">Qué cuenta como email<\/h2>/);
			for (const plan of PLANS) {
				assert.ok(spanish.includes(`<td>${formatUsd(plan.monthlyPrice)}</td>`), `${plan.name}: ${formatUsd(plan.monthlyPrice)}`);
				assert.ok(spanish.includes(`<td>${formatNumber(plan.emailsPerMonth)}</td>`), plan.name);
			}
			assert.doesNotMatch(spanish, /What counts as an email|Plans and billing/);

			const english = await renderPage("plans", "en");
			assert.match(english, /<h1[^>]*>Plans and billing<\/h1>/);
			assert.match(english, /<h2 id="emails">What counts as an email<\/h2>/);
			assert.match(english, /href="\/en\/help\/account#delete"/);
		}));

	test("/help/contacts names the segment presets in Spanish, and in English at /en/help/contacts", async () => {
		const spanish = await renderPage("contacts", "es");
		assert.match(spanish, /<h2 id="segments">Segmentos<\/h2>/);
		assert.match(spanish, /<strong>Comprometidos<\/strong>: abrió en los últimos 30 días\./);
		assert.doesNotMatch(spanish, /Engaged|Searching and filtering/);

		const english = await renderPage("contacts", "en");
		assert.match(english, /<h2 id="segments">Segments<\/h2>/);
		assert.match(english, /<strong>Engaged<\/strong>: opened in the last 30 days\./);
	});

	// On Biplamail Cloud and on a self-hosted server, which leaves out the cloud-only articles and the cloud-only parts.
	test("each Spanish article has the English one's sections, links and screenshots, in the same order, each screenshot in its language", async () => {
		for (const cloud of ["true", ""]) {
			await withCloud(cloud, async () => {
				const served = new Set(getHelpArticles().map(({ slug }) => slug));
				for (const slug of TRANSLATED.filter((slug) => served.has(slug))) {
					const name = `${slug}${cloud ? "" : " (self-hosted)"}`;
					const [spanish, shown] = [await renderPage(slug, "es"), await renderPage(slug, "en")];
					// Each screenshot in its own language (components/FigureHelp.jsx): the English one is <name>.en.webp.
					assert.ok(!/\.en\.webp/.test(spanish), `${name}: Spanish screenshots`);
					const english = shown.replaceAll(".en.webp", ".webp");
					assert.equal(english.split(".webp").length, shown.split(".en.webp").length, `${name}: English screenshots`);
					assert.deepEqual(ids(spanish), ids(english), `${name}: sections`);
					assert.deepEqual(hrefs(spanish), hrefs(english), `${name}: links`);
					assert.deepEqual([...spanish.matchAll(/src="([^"]+)"/g)].map(([, src]) => src), [...english.matchAll(/src="([^"]+)"/g)].map(([, src]) => src), name);
				}
			});
		}
	});
});

test("the dashboard's help links open the article in the dashboard's language", async () => {
	const { default: LinkHelp } = await import("../components/LinkHelp.jsx");
	const render = (locale) =>
		renderToStaticMarkup(createElement(ProviderI18n, { locale, messages: getMessages(locale) }, createElement(LinkHelp, { article: "sending", section: "report" })));
	assert.match(render("es"), /href="\/help\/sending#report"[^>]*>Más información</);
	assert.match(render("en"), /href="\/en\/help\/sending#report"[^>]*>Learn more</);
});
