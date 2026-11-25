import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { resolveAsync } from "./helpers/render.mjs";
import { runWithRequest } from "./stubs/next-headers.mjs";

const { default: CalendarMonth } = await import("../components/CalendarMonth.jsx");
const { default: CampaignReport } = await import("../components/CampaignReport.jsx");
const { default: ChartOpens } = await import("../components/ChartOpens.jsx");
const { default: SkeletonCampaigns } = await import("../components/SkeletonCampaigns.jsx");
const { default: TableCampaigns } = await import("../components/TableCampaigns.jsx");
const { TooltipProvider } = await import("../components/ui/tooltip.jsx");
const { ProviderI18n } = await import("../lib/i18n/client.js");
const { LOCALE_COOKIE } = await import("../lib/i18n/config.js");
const { getMessages } = await import("../lib/i18n/messages.js");

// The campaigns list and a sent campaign's report in Spanish: the server's parts from the request's cookie, the
// browser's from the provider. The rest of the tests run in English.
const STATS = { recipients: 4812, sent: 4812, delivered: 4800, opened: 2218, clicked: 340, bounced: 12, complained: 1, unsubscribed: 4 };
const newsletter = { _id: "6ad87a2affc219b3be2cc72d", name: "Semanal", fromName: "Semanal", fromEmail: "hola@example.com" };

async function renderInSpanish(element) {
	const resolved = await runWithRequest({ jar: new Map([[LOCALE_COOKIE, "es"]]) }, () => resolveAsync(element));
	return renderToStaticMarkup(createElement(ProviderI18n, { locale: "es", messages: getMessages("es") }, createElement(TooltipProvider, null, resolved)));
}

function noKeys(html) {
	assert.doesNotMatch(html, /campaigns\.\w/, "no message key shows instead of its words");
}

test("the campaigns list speaks Spanish, its numbers and dates too", async () => {
	const campaign = {
		_id: { toString: () => "6ad87a2affc219b3be2cc72c" },
		subject: "",
		status: "sent",
		stats: STATS,
		sentAt: new Date("2026-11-18T12:00:00Z"),
		updatedAt: new Date("2026-11-18T12:00:00Z"),
	};
	const html = await renderInSpanish(createElement(TableCampaigns, { campaigns: [campaign], newsletter, hasActions: true }));
	for (const words of [">Asunto<", ">Destinatarios<", ">Sin título<", ">4.812<", ">46,2\u00a0%<", "Acciones de Sin título"]) {
		assert.ok(html.includes(words), words);
	}
	noKeys(html);

	const skeleton = await renderInSpanish(createElement(SkeletonCampaigns, { rows: 1 }));
	assert.ok(skeleton.includes(">Aperturas<") && skeleton.includes(">Fecha<"));
});

test("a sent campaign's report speaks Spanish", async () => {
	const html = await renderInSpanish(
		createElement(CampaignReport, {
			campaign: { _id: "6ad87a2affc219b3be2cc72c", subject: "Hola", status: "sent", format: "markdown", markdown: "Hola", stats: STATS },
			newsletter,
			providers: [{ provider: "gmail", sent: 600, delivered: 595, opened: 300, clicked: 50, bounced: 0, complained: 0 }],
			links: { links: [], clickers: 1204, isComplete: true },
			comparison: { isSettled: true, issues: 3, delta: { opened: 0.042, clicked: -0.004 }, average: { opened: 0.42, clicked: 0.074 } },
			timeline: { hours: [{ at: new Date("2026-11-18T12:00:00Z"), opens: 3, clicks: 1 }], later: { opens: 0, clicks: 0 } },
			timeZone: "UTC",
		})
	);
	for (const words of [">Entregados<", ">Abiertos<", ">Evolución<", ">Tras el envío<", "1.204 contactos han hecho clic en un enlace", "600 enviados", "Tus últimos 3 números tuvieron una media del 42,0\u00a0%", ">0\u00a0%<"]) {
		assert.ok(html.includes(words), words);
	}
	noKeys(html);
});

test("the report's chart and the calendar speak Spanish", () => {
	const inSpanish = (element) => renderToStaticMarkup(createElement(ProviderI18n, { locale: "es", messages: getMessages("es") }, element));
	const chart = inSpanish(
		createElement(ChartOpens, { timeline: { hours: Array.from({ length: 24 }, (_, index) => ({ at: new Date(Date.UTC(2026, 10, 18, index)), opens: index ? 0 : 1204, clicks: 0 })) }, timeZone: "UTC" })
	);
	assert.match(chart, /aria-label="1\.204 aperturas y 0 clics en el primer día tras el envío, con más aperturas el /);
	assert.ok(chart.includes(">Envío<") && chart.includes(">Pico<"));

	const calendar = inSpanish(createElement(CalendarMonth, { selected: new Date(2030, 4, 15), onSelect() {} }));
	assert.match(calendar, />Mayo<\/span>/);
	assert.match(calendar, /aria-label="Miércoles"/);
	assert.match(calendar, /aria-label="miércoles, 15 de mayo de 2030, seleccionado"/);
	assert.match(calendar, />Hoy<\/button>/);
	noKeys(chart + calendar);
});
