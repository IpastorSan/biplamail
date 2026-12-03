import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { runWithRequest } from "./stubs/next-headers.mjs";

const { default: CardInboxCheck } = await import("../components/CardInboxCheck.jsx");
const { useDescribeTestRecipients } = await import("../components/DialogSendTest.jsx");
const { default: ListChecks } = await import("../components/ListChecks.jsx");
const { default: NavSteps } = await import("../components/NavSteps.jsx");
const { default: NoticeSendProblems, useCheckWords } = await import("../components/NoticeSendProblems.jsx");
const { default: SectionRecipients } = await import("../components/SectionRecipients.jsx");
const { getCheckFix, getEmailsLeftProblem } = await import("../lib/campaign-steps.js");
const { ProviderI18n } = await import("../lib/i18n/client.js");
const { LOCALE_COOKIE } = await import("../lib/i18n/config.js");
const { getMessages } = await import("../lib/i18n/messages.js");
const { getPresendChecks } = await import("../lib/presend-checks.js");
const webPage = await import("../app/(app)/campaigns/[id]/web/page.js");

// The campaign editor's steps, checks and send problems, a sent campaign's recipients and the inbox check, in Spanish.
// The rest of the tests run in English.
function inSpanish(element) {
	return renderToStaticMarkup(createElement(ProviderI18n, { locale: "es", messages: getMessages("es") }, element));
}

function noKeys(html) {
	assert.doesNotMatch(html, /compose\.\w|checks\.\w|(labels|messages|fixes)\.[\w-]/, "no message key shows instead of its words");
}

test("the editor's steps and its review checks speak Spanish, the API's English stays", () => {
	const steps = inSpanish(createElement(NavSteps, { step: "write", onStep() {} }));
	for (const words of ['aria-label="Pasos"', ">Escribir<", ">Revisar<", ">Enviar<"]) assert.ok(steps.includes(words), words);

	const campaign = { subject: "", previewText: "", body: "<p>Hola</p>", format: "rich", authorId: null };
	const { checks } = getPresendChecks({
		campaign,
		newsletter: { postalAddress: "" },
		rendered: { html: "<p>Hola</p>", bytes: 2000 },
		isSendingEnabled: true,
	});
	assert.equal(checks.find(({ id }) => id === "subject").message, "Add a subject", "the API keeps its English");

	function Review() {
		const words = useCheckWords();
		const translated = checks.map((check) => words.check({ ...check, fix: getCheckFix(check, { newsletterId: "n1" }) }));
		return createElement(
			"div",
			null,
			createElement(ListChecks, { checks: translated.filter(({ isAccount }) => !isAccount), renderFix: ({ fix }) => fix && createElement("button", null, fix.label) }),
			createElement(NoticeSendProblems, { problems: [words.check(getEmailsLeftProblem(4812), { emailsLeft: 4812 })], renderFix: ({ fix }) => fix.label })
		);
	}
	const review = inSpanish(createElement(Review));
	for (const words of [
		"Lista de comprobación",
		'aria-label="Por corregir"',
		">Asunto<",
		"Añade un asunto",
		">Editar asunto<",
		"Añade {{unsubscribe_url}} al HTML",
		"Las bandejas de entrada lo muestran tras el asunto",
		"A tu plan le quedan 4.812 emails este mes",
		"Ver planes",
	]) {
		assert.ok(review.includes(words), words);
	}
	noKeys(steps + review);
});

test("a test's recipients and the inbox check speak Spanish", () => {
	function Recipients() {
		const describe = useDescribeTestRecipients();
		return createElement("p", null, `${describe(["a@example.com", "b@example.com"])} | ${describe(["a@example.com", "b@example.com", "c@example.com"])}`);
	}
	assert.ok(inSpanish(createElement(Recipients)).includes("a@example.com y b@example.com | a@example.com y 2 más"));

	const card = inSpanish(createElement(CardInboxCheck, { newsletterId: "65f1c0ffee00000000000001" }));
	for (const words of ["Recibe los emails de Biplamail en tu bandeja de entrada", ">Envíame un email<", 'aria-label="Descartar"']) {
		assert.ok(card.includes(words), words);
	}
	noKeys(card);
});

test("a sent campaign's recipients speak Spanish, and the web page's title too", async () => {
	const html = inSpanish(
		createElement(SectionRecipients, {
			campaignId: "6ad87a2affc219b3be2cc72c",
			filter: "all",
			counts: { all: 4812, opened: 1, clicked: 0, unopened: 4811 },
			recipients: [
				{ contactId: null, email: null, outcome: "opened", sentAt: new Date("2026-11-18T12:00:00Z"), openedAt: new Date("2026-11-18T12:00:00Z"), clickedLinks: [] },
			],
			hasMore: true,
			shown: 50,
			step: 50,
			timeZone: "UTC",
		})
	);
	for (const words of ['aria-label="Destinatarios"', ">Todos<", ">4.812<", ">No lo abrieron<", ">Contacto eliminado<", ">Abierto<", ">Mostrar más<", "18 nov"]) {
		assert.ok(html.includes(words), words);
	}
	noKeys(html);

	const metadata = await runWithRequest({ jar: new Map([[LOCALE_COOKIE, "es"]]) }, () => webPage.generateMetadata());
	assert.equal(metadata.title, "Página web");
});
