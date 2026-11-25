import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProviderI18n } from "../lib/i18n/client.js";
import { LOCALE_COOKIE } from "../lib/i18n/config.js";
import { createT } from "../lib/i18n/locale.js";
import { getMessages } from "../lib/i18n/messages.js";
import { createSegmentText } from "../lib/segment-text.js";
import { SEGMENT_PRESETS, describeSegment } from "../lib/segments.js";
import { as, catchRedirect, form, signIn, startTestApp } from "./helpers/app.mjs";

// Contacts, imports and segments in Spanish: the pages with the user menu's cookie, their client parts inside the
// provider the root layout gives them. English stays what the other tests expect.
const FIELDS = [{ key: "company", label: "Company", type: "text" }];
const RULES = [
	{ match: "all", conditions: [{ field: "opened", op: "within", value: 30 }] },
	{
		match: "any",
		conditions: [
			{ field: "opened", op: "within", value: 30 },
			{ field: "signed_up", op: "since", value: "2026-10-01" },
			{ field: "source", op: "is", value: "website" },
		],
	},
	{ match: "all", conditions: [{ field: "missed_issues", op: "at_least", value: 1 }] },
	{ match: "all", conditions: [{ field: "source", op: "is_not", value: "podcast" }] },
	{ match: "all", conditions: [{ field: "emails_opened", op: "less_than", value: 1200 }] },
	{
		match: "all",
		conditions: [
			{ field: "fields.company", op: "contains", value: "acme" },
			{ field: "tag", op: "has_not", value: "vip" },
			{ field: "first_name", op: "is_set" },
		],
	},
	...SEGMENT_PRESETS,
];

// What the translations got wrong, like a missing key, which use-intl only reports.
function watchErrors() {
	const errors = [];
	const original = console.error;
	console.error = (...args) => {
		const text = args.map(String).join(" ");
		if (/MISSING_MESSAGE|INSUFFICIENT_PATH|FORMATTING_ERROR|INVALID_KEY/.test(text)) errors.push(text);
		else original(...args);
	};
	return {
		errors,
		stop() {
			console.error = original;
		},
	};
}

describe("segments in words", () => {
	test("say in English what lib/segments.js says", () => {
		const { describeSegment: describe, presets } = createSegmentText(createT("en", "contacts.segmentRules"), "en-US");
		for (const rules of RULES) assert.equal(describe(rules, FIELDS), describeSegment(rules, FIELDS));
		assert.deepEqual(
			presets.map(({ name }) => name),
			SEGMENT_PRESETS.map(({ name }) => name)
		);
	});

	test("in Spanish", () => {
		const { describeSegment: describe, presets } = createSegmentText(createT("es", "contacts.segmentRules"), "es-ES");
		assert.equal(describe(RULES[1]), "Abrió en los últimos 30 días, se suscribió desde el 1 oct 2026 o vino del formulario de suscripción");
		assert.equal(describe(RULES[3]), "No vino de «podcast»");
		assert.equal(describe(RULES[4]), "Abrió menos de 1.200 emails");
		assert.equal(describe(RULES[5], FIELDS), "Company contiene «acme», sin la etiqueta «vip» y nombre conocido");
		assert.deepEqual(
			presets.map(({ name }) => name),
			["Comprometidos", "Nuevos", "Inactivos", "Nunca abrieron"]
		);
	});
});

describe("the contacts pages in Spanish", () => {
	let app;
	let m;
	let user;
	let contactId;
	let newsletterId;
	let watch;

	before(async () => {
		app = await startTestApp();
		m = {
			newsletters: await import("../app/(app)/newsletters/actions.js"),
			contactsPage: await import("../app/(app)/contacts/page.js"),
			contactPage: await import("../app/(app)/contacts/[id]/page.js"),
			segmentsPage: await import("../app/(app)/contacts/segments/page.js"),
			Contact: (await import("../models/Contact.js")).default,
			TooltipProvider: (await import("../components/ui/tooltip.jsx")).TooltipProvider,
		};
		user = await signIn("i18n-contacts@example.com");
		const url = await as(user, () =>
			catchRedirect(m.newsletters.saveNewsletter(null, form({ name: "Noticias", slug: "noticias-i18n", postalAddress: "Calle Mayor 1, Madrid" })))
		);
		newsletterId = url.split("/").at(-1);
		user.jar.set(LOCALE_COOKIE, "es");
		watch = watchErrors();
	});

	after(() => {
		watch?.stop();
		return app?.stop();
	});

	function render(element) {
		return renderToStaticMarkup(
			createElement(ProviderI18n, { locale: "es", messages: getMessages("es") }, createElement(m.TooltipProvider, null, element))
		);
	}

	function assertNoKeys(html) {
		assert.doesNotMatch(html.replace(/<[^>]+>/g, " "), /\bcontacts\.|\b[a-z]+[A-Z]\w*\.[a-z]\w*/, "no raw keys");
		assert.deepEqual(watch.errors, []);
	}

	test("an empty list shows every way to add contacts", async () => {
		const html = render(await as(user, () => m.contactsPage.default({ searchParams: Promise.resolve({}) })));
		for (const text of ["Contactos</h1>", "Aún no hay contactos", "Añádelos de una de estas tres formas.", "Añadir contactos", "Segmentos", "Campos"]) {
			assert.ok(html.includes(text), text);
		}
		assert.doesNotMatch(html, /No contacts yet|Add contacts/);
		assertNoKeys(html);
		assert.equal((await as(user, () => m.contactsPage.generateMetadata())).title, "Contactos");
	});

	test("the list, its filters and a contact's page", async () => {
		const [contact] = await m.Contact.insertMany(
			["lector1@example.com", "lector2@example.com"].map((email) => ({
				accountId: user.accountId,
				newsletterId,
				email,
				status: "active",
				source: "dashboard",
				subscribedAt: new Date("2026-10-07T12:00:00Z"),
			}))
		);
		contactId = String(contact._id);

		const list = render(await as(user, () => m.contactsPage.default({ searchParams: Promise.resolve({}) })));
		for (const text of [">Etiquetas<", ">Estado<", ">Aperturas<", ">Añadido<", "7 oct 2026", "Buscar por email o dominio", "2 contactos", "Seleccionar todos los contactos"]) {
			assert.ok(list.includes(text), text);
		}
		assertNoKeys(list);

		const page = render(
			await as(user, () => m.contactPage.default({ params: Promise.resolve({ id: contactId }), searchParams: Promise.resolve({}) }))
		);
		for (const text of ["Emails recibidos", "Actividad", "Campos y etiquetas", "Añadido a mano", "Ubicación", "Sin ubicación todavía"]) {
			assert.ok(page.includes(text), text);
		}
		assertNoKeys(page);
	});

	test("segments", async () => {
		const html = render(await as(user, () => m.segmentsPage.default()));
		assert.ok(html.includes("Segmentos</h1>"));
		assert.ok(html.includes("Aún no hay segmentos"));
		assert.ok(html.includes("Nuevo segmento"));
		assertNoKeys(html);
	});
});
