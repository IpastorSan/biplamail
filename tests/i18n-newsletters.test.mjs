import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ProviderI18n } from "../lib/i18n/client.js";
import { LOCALE_COOKIE } from "../lib/i18n/config.js";
import { createLocaleFormat, createT } from "../lib/i18n/locale.js";
import { getMessages } from "../lib/i18n/messages.js";
import { getSlugChanges } from "../lib/newsletter-form.js";
import { getSettingsSummary, getTeamSummary } from "../lib/settings-summary.js";
import { activate, as, catchRedirect, form, signIn, startTestApp } from "./helpers/app.mjs";

// The newsletter's settings in Spanish: the pages with the user menu's cookie, their client parts inside the provider the
// root layout gives them. What readers see in the previews follows the newsletter's language instead. English stays
// what the other tests expect.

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

describe("the settings overview's words", () => {
	const newsletter = {
		name: "Notas",
		slug: "notas",
		fromEmail: "hola@notas.biplamail.com",
		postalAddress: "Calle Mayor 1, Madrid",
		requireConfirmation: false,
		welcome: { enabled: true },
		cleanup: { enabled: true, issues: 8 },
		archiveEnabled: true,
		signupForm: { enabled: true, allowedDomains: ["example.com", "example.org"] },
	};
	const context = { sharedDomain: "biplamail.com", appUrl: "https://biplamail.com", hasSentIssue: true, hasPlan: true };

	test("in Spanish", () => {
		const t = createT("es", "newsletters.summary");
		const summary = getSettingsSummary({ newsletter, ...context, t });
		assert.equal(summary.signups.text, "Doble opt-in desactivado");
		assert.equal(summary.cleanup.text, "Activada · tras 8 números ignorados");
		assert.equal(summary.form.text, "Activado · example.com +1");
		assert.equal(summary.website.text, "Publicada · notas.biplamail.com");
		assert.equal(getTeamSummary([{ joinedAt: new Date() }, {}], t).text, "1 persona · 1 invitación");
	});

	test("in English by default, as the API and the other tests have them", () => {
		assert.equal(getSettingsSummary({ newsletter, ...context }).form.text, "On · example.com +1");
		assert.equal(getTeamSummary([]).text, "Just you · invite up to 5 people");
		const changes = getSlugChanges({ slug: "nuevas", savedSlug: "notas", isShared: false, sharedDomain: "biplamail.com", appUrl: "https://biplamail.com" });
		assert.equal(changes.at(-1), "You can change the slug 3 times a day");
		const spanish = getSlugChanges(
			{ slug: "nuevas", savedSlug: "notas", isShared: false, sharedDomain: "biplamail.com", appUrl: "https://biplamail.com" },
			{ t: createT("es", "newsletters.slugChanges"), format: createLocaleFormat("es") }
		);
		assert.match(spanish[0], /^Tu web pasa a /);
	});
});

describe("the newsletter settings in Spanish", () => {
	let app;
	let m;
	let user;
	let newsletterId;
	let watch;

	before(async () => {
		app = await startTestApp();
		m = {
			newsletters: await import("../app/(app)/newsletters/actions.js"),
			overview: await import("../app/(app)/newsletters/page.js"),
			welcomePage: await import("../app/(app)/newsletters/welcome/page.js"),
			cleanupPage: await import("../app/(app)/newsletters/cleanup/page.js"),
			websitePage: await import("../app/(app)/newsletters/website/page.js"),
			teamPage: await import("../app/(app)/newsletters/team/page.js"),
			FormTheme: (await import("../components/FormTheme.jsx")).default,
			FormEmbed: (await import("../components/FormEmbed.jsx")).default,
			TableTeam: (await import("../components/TableTeam.jsx")).default,
			MenuNewsletter: (await import("../components/MenuNewsletter.jsx")).default,
			Newsletter: (await import("../models/Newsletter.js")).default,
			TooltipProvider: (await import("../components/ui/tooltip.jsx")).TooltipProvider,
		};
		user = await signIn("i18n-newsletters@example.com");
		await activate(user);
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

	function assertSpanish(html, texts, english) {
		for (const text of texts) assert.ok(html.includes(text), text);
		if (english) assert.doesNotMatch(html, english);
		assert.doesNotMatch(html.replace(/<[^>]+>/g, " "), /\bnewsletters\.[a-z]|\b[a-z]+[A-Z]\w*\.[a-z]\w*/, "no raw keys");
		assert.deepEqual(watch.errors, []);
	}

	test("the overview, a card for each section", async () => {
		const html = render(await as(user, () => m.overview.default()));
		assertSpanish(html, ["Ajustes</h1>", "Remitente", "Confirmar altas", "Email de bienvenida", "Doble opt-in desactivado", "Formulario para tu web"], /Double opt-in|Sender</);
		assert.equal((await as(user, () => m.overview.generateMetadata())).title, "Ajustes");
	});

	test("the welcome, cleanup and website pages", async () => {
		const welcome = render(await as(user, () => m.welcomePage.default()));
		assertSpanish(welcome, ["Email de bienvenida</h1>", "Enviar a los nuevos suscriptores", "Asunto", "Vista previa"], /Send to new subscribers/);
		const cleanup = render(await as(user, () => m.cleanupPage.default()));
		assertSpanish(cleanup, ["Limpiar en cada envío", "Números ignorados", "Esperando respuesta"], /Ignored issues/);
		const website = render(await as(user, () => m.websitePage.default()));
		assertSpanish(website, ["Publicar una web", "Tu web está desactivada.", "Analítica", "Redes sociales"], /Publish a website/);
	});

	test("the team page and its table", async () => {
		const page = render(await as(user, () => m.teamPage.default()));
		assertSpanish(page, ["Equipo</h1>", "Invita hasta a 5 personas a trabajar contigo en Noticias.", "Propietario"], /Invite up to/);
		const table = render(
			createElement(m.TableTeam, {
				newsletterId,
				owner: { name: "Ana", email: "ana@example.com" },
				members: [{ id: "m1", name: "Luis", email: "luis@example.com", role: "member", status: "joined", joinedAt: "2026-10-07T12:00:00Z" }],
			})
		);
		assertSpanish(table, ["Se unió el 7 oct 2026", "Rol de Luis", "Propietario"], /Joined/);
	});

	test("design and the form for your site, their previews in the newsletter's language", async () => {
		const newsletter = await m.Newsletter.findOne({ accountId: user.accountId, _id: newsletterId }).lean();
		const spanish = { ...newsletter, _id: String(newsletter._id) };
		const design = render(createElement(m.FormTheme, { newsletter: spanish, postalAddress: "Calle Mayor 1, Madrid" }));
		assertSpanish(design, ["Suscribirme", "Personalizar", "Notas del camino"], /Customize|Subscribe/);
		const english = render(createElement(m.FormTheme, { newsletter: { ...spanish, language: "en" }, postalAddress: "Calle Mayor 1, Madrid" }));
		assert.ok(english.includes("Subscribe") && english.includes("Personalizar"), "readers' words in English, the dashboard's in Spanish");

		const embed = render(createElement(m.FormEmbed, { newsletter: spanish, appUrl: "http://localhost:3000" }));
		// The prompt for an AI agent stays in English.
		assertSpanish(embed, ["Recibe altas en tu web", "Código para pegar", "Dónde funciona"], />Where it works<|>Code to paste</);
	});

	test("the newsletter menu", () => {
		const html = render(createElement(m.MenuNewsletter, { newsletters: [], selectedId: null, savedId: null, addForm: null }));
		assertSpanish(html, ["Añadir una newsletter"], /Add a newsletter/);
	});
});
