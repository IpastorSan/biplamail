import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import BadgeStatus, { statusLabel } from "../components/BadgeStatus.jsx";
import BarSave from "../components/BarSave.jsx";
import ButtonNotifications from "../components/ButtonNotifications.jsx";
import NoticePace from "../components/NoticePace.jsx";
import ProviderNotifications from "../components/ProviderNotifications.jsx";
import StampSent from "../components/StampSent.jsx";
import TextEmpty from "../components/TextEmpty.jsx";
import { ProviderI18n } from "../lib/i18n/client.js";
import { LOCALE_COOKIE } from "../lib/i18n/config.js";
import { getMessages } from "../lib/i18n/messages.js";
import { getT } from "../lib/i18n/server.js";
import { runWithRequest } from "./stubs/next-headers.mjs";

// The dashboard's frame in Spanish: the sidebar's bell, the save bar, status badges and the shared words. The tests run
// in English (tests/setup/register.mjs), where the same components say what they always said.
function render(element, locale = "en") {
	return renderToStaticMarkup(createElement(ProviderI18n, { locale, messages: getMessages(locale) }, element));
}

function inSpanish(run) {
	return runWithRequest({ jar: new Map([[LOCALE_COOKIE, "es"]]) }, run);
}

const SAVE_BAR = { isDirty: true, isSaving: false, savedAt: null, onDiscard() {} };

describe("the shell in Spanish", () => {
	test("the save bar, the bell and the status badges speak it, with no key showing", () => {
		const bar = render(createElement(BarSave, SAVE_BAR), "es");
		assert.match(bar, /Tienes cambios sin guardar/);
		assert.match(bar, />Descartar</);
		assert.match(bar, />Guardar</);

		const bell = render(
			createElement(ProviderNotifications, { initial: { notifications: [], unread: 2, nextCursor: null } }, createElement(ButtonNotifications)),
			"es"
		);
		assert.match(bell, /aria-label="Notificaciones, 2 sin leer"/);
		assert.match(bell, />Notificaciones</);

		const badges = render(
			createElement("div", null, createElement(BadgeStatus, { status: "sent" }), createElement(BadgeStatus, { status: "past_due" }), createElement(TextEmpty)),
			"es"
		);
		assert.match(badges, />Enviada</);
		assert.match(badges, />Pago pendiente</);
		assert.match(badges, />Ninguno</);

		for (const html of [bar, bell, badges]) assert.doesNotMatch(html, /\b(shell|common)\.[a-z]/);
	});

	test("the sent stamp says ENVIADA with Spain's date", () => {
		const stamp = render(createElement(StampSent, { date: new Date("2026-11-18T12:00:00Z") }), "es");
		assert.match(stamp, /aria-label="Enviada 18 nov"/);
		assert.match(render(createElement(StampSent, { date: new Date("2026-11-18T12:00:00Z") })), /aria-label="Sent Nov 18"/);
	});

	test("the pace notice counts contacts with Spain's separators and keeps its link", () => {
		const sender = { day: 1, intoDayMs: 0, waitMs: 0, firstDay: 2000, days: 1, isGradual: false, sentToday: 0, inFlight: 0, hasStarted: false, domain: "example.org" };
		const props = { pace: { sender }, emails: 9335, newContacts: 9335, gmailShare: 0.6, isSharedSender: true };
		const html = render(createElement(NoticePace, props), "es");
		assert.match(html, /9\.335 contactos nuevos lo reciben en 3 tandas/);
		assert.match(html, /Algunos lectores de Gmail lo reciben mañana/);
		assert.match(html, /<a href="\/domains"[^>]*>Añade un dominio<\/a> con el que ya envíes newsletters y todo sale hoy\./);
		assert.match(render(createElement(NoticePace, props)), /<a href="\/domains"[^>]*>Add a domain<\/a> you already send newsletters with, and it all goes today\./);
	});

	test("the get-started panel's steps come from getT", async () => {
		const t = await inSpanish(() => getT("shell.getStarted"));
		assert.equal(t("steps.write.title"), "Escribe tu primer número");
		assert.equal(t("count", { done: 2, total: 6 }), "2 de 6");
		assert.equal((await getT("shell.getStarted"))("steps.write.title"), "Write your first issue");
	});
});

describe("shared words", () => {
	test("each English status is what statusLabel always made of it", () => {
		for (const [status, label] of Object.entries(getMessages("en").common.status)) assert.equal(label, statusLabel(status), status);
	});

	test("statusLabel takes common.status's words, and the English ones for a status without them", async () => {
		const t = await inSpanish(() => getT("common"));
		assert.equal(statusLabel("past_due", t), "Pago pendiente");
		assert.equal(statusLabel("past_due"), "Past due");
		assert.equal(statusLabel("something_new", t), "Something new");
	});

	test("the editor's problem dots say how many more there are, and nothing when there are none", async () => {
		const t = await getT("shell.gutterProblems");
		assert.equal(t("label", { severity: "error", messages: "No link. No text", more: 0 }), "To fix: No link. No text");
		assert.equal(t("label", { severity: "warning", messages: "No alt", more: 2 }), "To check: No alt, and 2 more");
		const es = await inSpanish(() => getT("shell.gutterProblems"));
		assert.equal(es("label", { severity: "warning", messages: "Sin texto", more: 2 }), "Por revisar: Sin texto, y 2 más");
	});
});
