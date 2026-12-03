import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ButtonPeriod from "../components/ButtonPeriod.jsx";
import { getPlanDetails } from "../components/CardSubscription.jsx";
import ChartSends from "../components/ChartSends.jsx";
import ListDnsSteps from "../components/ListDnsSteps.jsx";
import ListStats from "../components/ListStats.jsx";
import NoticeOwnDomain from "../components/NoticeOwnDomain.jsx";
import NoticePace from "../components/NoticePace.jsx";
import SliderPricing from "../components/SliderPricing.jsx";
import { TooltipProvider } from "../components/ui/tooltip.jsx";
import { ProviderI18n } from "../lib/i18n/client.js";
import { LOCALE_COOKIE } from "../lib/i18n/config.js";
import { getMessages } from "../lib/i18n/messages.js";
import { getPeriod, getRangePeriod } from "../lib/overview-series.js";
import { getPricing } from "../lib/pricing.js";
import { resolveAsync } from "./helpers/render.mjs";
import { activate, as, catchRedirect, form, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";

// The overview, domains, API keys, account and billing in Spanish: the components inside the provider the root layout
// gives them, or with the locale their page passes, and the pages with the user menu's cookie. English stays what the
// other tests expect.
function render(element, locale = "es") {
	return renderToStaticMarkup(
		createElement(ProviderI18n, { locale, messages: getMessages(locale) }, createElement(TooltipProvider, null, element))
	);
}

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

function assertSpanish(html, texts, errors) {
	for (const text of texts) assert.ok(html.includes(text), text);
	assert.doesNotMatch(html.replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " "), /\bsettings\.|\b[a-z]+[A-Z]\w*\.[a-z]\w*/, "no raw keys");
	assert.deepEqual(errors, []);
}

describe("the settings components in Spanish", () => {
	let watch;
	before(() => {
		watch = watchErrors();
	});
	after(() => watch.stop());

	test("the overview's stats, period and charts", () => {
		const stats = { sent: 4812, delivered: 4800, opened: 2000, clicked: 300, bounced: 12, complained: 0 };
		const list = renderToStaticMarkup(createElement(TooltipProvider, null, createElement(ListStats, { current: stats, previous: stats, span: "30 días", locale: "es" })));
		assertSpanish(list, [">Enviados<", ">Entregados<", ">Quejas de spam<", "4.812 en el periodo anterior (30 días)"], watch.errors);

		const button = (period) => render(createElement(ButtonPeriod, { period, todayKey: "2026-11-02" })).replace(/<[^>]+>/g, "");
		assert.equal(button(getPeriod(90)), "Últimos 90 días");
		assert.equal(button(getPeriod(1)), "Últimas 24 horas");
		assert.equal(button(getRangePeriod("2026-10-01", "2026-10-15")), "1 oct – 15 oct 2026");

		const bars = [{ first: "2026-11-02 13", last: "2026-11-02 13", previousFirst: null, previousLast: null, sent: 0, previousSent: 0 }];
		const chart = renderToStaticMarkup(createElement(ChartSends, { bars, unit: "hour", isLive: true, locale: "es" }));
		assertSpanish(chart, ['aria-label="0 emails enviados"', "No se enviaron emails en este periodo", ">Ahora<"], watch.errors);
	});

	test("the plans slider writes prices and numbers Spain's way", () => {
		const html = render(createElement(SliderPricing, getPricing("growth")));
		assertSpanish(html, ["75.000", "39\u00a0US$", "Mensual", "Anual", "2 meses gratis", "por cada 1.000 emails", "Todos los planes incluyen", "Suscribirse"], watch.errors);
		assert.doesNotMatch(html, /Monthly|Every plan includes|\$39/);
	});

	test("a plan's details, the domain nudge and the DNS notes", () => {
		const renews = new Date("2026-12-07T12:00:00Z");
		assert.deepEqual(getPlanDetails({ plan: "starter", interval: "month", subscriptionStatus: "active", currentPeriodEnd: renews }, "es"), [
			"19\u00a0US$ al mes",
			"Se renueva el 7 dic 2026",
		]);

		const nudge = render(
			createElement(NoticeOwnDomain, { variant: "card", nudge: { step: "verify", domain: "noticias.example.com" }, newsletter: { _id: "n1", name: "Noticias" } })
		);
		assertSpanish(nudge, ["Termina de configurar noticias.example.com", "Abrir Dominios", 'aria-label="Tu propio dominio"'], watch.errors);

		const records = [{ type: "CNAME", name: "tok1._domainkey.example.com", host: "tok1._domainkey", value: "tok1.dkim.example.net" }];
		const steps = [{ key: "dkim", title: "Firma (DKIM)", description: "", status: { label: "Encontrado", tone: "good" }, records }];
		const dns = renderToStaticMarkup(createElement(TooltipProvider, null, createElement(ListDnsSteps, { steps, locale: "es" })));
		assertSpanish(dns, [">Tipo<", ">Valor<", "Si tu proveedor de DNS pide el nombre completo, usa", "tok1._domainkey.example.com", "En Cloudflare, pon cada CNAME en solo DNS"], watch.errors);
	});

	test("the pace notice's steps and Gmail's days", () => {
		const sender = { day: 1, intoDayMs: 0, waitMs: 0, firstDay: 2000, days: 1, isGradual: false, sentToday: 0, inFlight: 0, hasStarted: false, domain: "example.org" };
		const html = render(createElement(NoticePace, { pace: { sender }, emails: 9335, newContacts: 9335, gmailShare: 6103 / 9335 }));
		assertSpanish(
			html,
			["200 primero (2 %)", "Los otros 8.668, 30 minutos más tarde", "2.000 de tus 6.103 lectores de Gmail hoy.", "Después: los otros 4.103 mañana.", "Para que tus emails no acaben en spam"],
			watch.errors
		);
	});
});

describe("the settings pages in Spanish", () => {
	let app;
	let m;
	let user;
	let watch;

	before(async () => {
		app = await startTestApp();
		m = {
			newsletters: await import("../app/(app)/newsletters/actions.js"),
			account: await import("../app/(account)/account/actions.js"),
			overviewPage: await import("../app/(app)/(overview)/page.js"),
			domainsPage: await import("../app/(app)/domains/page.js"),
			apiKeysPage: await import("../app/(app)/api-keys/page.js"),
			accountPage: await import("../app/(account)/account/page.js"),
			billingPage: await import("../app/(account)/billing/page.js"),
		};
		user = await signIn("i18n-settings@example.com");
		await activate(user);
		await as(user, () => catchRedirect(m.newsletters.saveNewsletter(null, form({ name: "Noticias", slug: "noticias-ajustes", postalAddress: "Calle Mayor 1, Madrid" }))));
		user.jar.set(LOCALE_COOKIE, "es");
		watch = watchErrors();
	});

	after(() => {
		watch?.stop();
		return app?.stop();
	});

	test("the overview and the domains", async () => {
		const overview = render(await as(user, () => m.overviewPage.default({ searchParams: Promise.resolve({}) })));
		assertSpanish(overview, ["Resumen</h1>", "Últimos 30 días", "Campañas", "Plan Starter", "Emails este mes", "de 20.000"], watch.errors);
		assert.doesNotMatch(overview, /Overview|Last 30 days/);

		const domains = render(await as(user, () => m.domainsPage.default()));
		assertSpanish(domains, ["Dominios</h1>", "Añade tu dominio", "Añadir dominio", "Envía desde", "Dirección compartida"], watch.errors);
		assert.equal((await as(user, () => m.domainsPage.generateMetadata())).title, "Dominios");
	});

	test("API keys", async () => {
		const html = render(await as(user, () => m.apiKeysPage.default()));
		assertSpanish(html, ["Claves de API</h1>", "Aún no tienes claves de API", "Apps conectadas", "paso a paso", "Lleva tu newsletter con tu agente de IA"], watch.errors);
	});

	test("the account, its deletion code and billing", async () => {
		const account = render(await as(user, () => m.accountPage.default()));
		assertSpanish(account, ["Cuenta</h1>", "Perfil", "Inicias sesión con un código que llega aquí.", "Gestionar facturación", "Eliminar cuenta"], watch.errors);

		assert.deepEqual(await as(user, () => m.account.sendDeletionCode()), { error: "Tu cuenta aún no se puede eliminar. Esta página te dice qué hacer antes." });
		const free = await signIn("i18n-settings-free@example.com");
		free.jar.set(LOCALE_COOKIE, "es");
		assert.deepEqual(await as(free, () => m.account.sendDeletionCode()), { sent: true });
		const { subject, text } = platformEmails.findLast(({ to }) => to.includes(free.email));
		assert.match(subject, /^\d{6} es tu código para eliminar tu cuenta de Biplamail$/);
		assert.match(text, /Caduca en 5 minutos\.\n\nSi no lo has pedido, no lo compartas/);
		assert.deepEqual(await as(free, () => m.account.deleteAccount(null, form({ email: "otra@example.com", code: "123456" }))), {
			error: "Escribe tu dirección de email para confirmar",
		});

		const billing = render(await as(user, async () => resolveAsync(await m.billingPage.default({ searchParams: Promise.resolve({ error: "stripe" }) }))));
		assertSpanish(billing, ["Facturación</h1>", "Este mes", "Cambiar de plan", "19\u00a0US$ al mes", "Ahora mismo no se puede conectar con Stripe"], watch.errors);
	});
});
