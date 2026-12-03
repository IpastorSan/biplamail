import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { setLocale } from "../app/actions/locale.js";
import * as format from "../lib/format.js";
import { ProviderI18n, useFormat, useLocale, useT } from "../lib/i18n/client.js";
import { DEFAULT_LOCALE, INTL_LOCALES, LOCALE_COOKIE, LOCALES } from "../lib/i18n/config.js";
import { getMessages, NAMESPACES } from "../lib/i18n/messages.js";
import { getFormat, getLocale, getT } from "../lib/i18n/server.js";
import { revalidatedPaths } from "./stubs/next-cache.mjs";
import { runWithRequest } from "./stubs/next-headers.mjs";

// The dashboard's languages: a message file per namespace and locale, the request's locale from the proxy's header or
// the user menu's cookie, and the format helpers in that locale. The tests run in English (tests/setup/register.mjs).
const MESSAGES = fileURLToPath(new URL("../messages/", import.meta.url));

function flatten(messages, prefix = "") {
	return Object.entries(messages).flatMap(([key, value]) =>
		typeof value === "object" ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]]
	);
}

function inSpanish(run) {
	return runWithRequest({ jar: new Map([[LOCALE_COOKIE, "es"]]) }, run);
}

function MenuWords() {
	const t = useT("shell.menuUser");
	return `${useLocale()}: ${t("account")}, ${useFormat().formatNumber(4812)}`;
}

describe("message files", () => {
	test("every namespace has a file in each locale, and nothing else does", async () => {
		for (const locale of LOCALES) {
			const files = (await readdir(join(MESSAGES, locale))).sort();
			assert.deepEqual(files, NAMESPACES.map((namespace) => `${namespace}.json`).sort(), locale);
			assert.deepEqual(Object.keys(getMessages(locale)).sort(), [...NAMESPACES].sort(), locale);
		}
	});

	test("both locales have the same keys, each with words", async () => {
		for (const namespace of NAMESPACES) {
			const [es, en] = await Promise.all(
				["es", "en"].map(async (locale) => JSON.parse(await readFile(join(MESSAGES, locale, `${namespace}.json`), "utf8")))
			);
			assert.deepEqual(flatten(es).map(([key]) => key).sort(), flatten(en).map(([key]) => key).sort(), namespace);
			for (const [key, value] of [...flatten(es), ...flatten(en)]) {
				assert.equal(typeof value, "string", `${namespace}.${key}`);
				assert.ok(value.trim(), `${namespace}.${key} is empty`);
				assert.doesNotMatch(value, /TODO/, `${namespace}.${key}`);
			}
		}
	});
});

describe("the request's locale", () => {
	test("is the default outside a request, and with no header or cookie", async () => {
		assert.equal(DEFAULT_LOCALE, "en");
		assert.equal(await getLocale(), "en");
		assert.equal(await runWithRequest({}, getLocale), "en");
	});

	test("comes from the proxy's header first, then the cookie, and ignores what isn't a locale", async () => {
		assert.equal(await inSpanish(getLocale), "es");
		assert.equal(await runWithRequest({ headers: { "x-biplamail-locale": "en" }, jar: new Map([[LOCALE_COOKIE, "es"]]) }, getLocale), "en");
		assert.equal(await runWithRequest({ jar: new Map([[LOCALE_COOKIE, "fr"]]) }, getLocale), "en");
	});

	test("is what the user menu sets", async () => {
		const jar = new Map();
		const revalidated = revalidatedPaths.length;
		assert.equal(await runWithRequest({ jar }, () => setLocale("es")), true);
		assert.equal(jar.get(LOCALE_COOKIE), "es");
		assert.equal(await runWithRequest({ jar }, () => setLocale("fr")), false);
		assert.equal(await runWithRequest({ jar }, () => setLocale({ toString: () => "en" })), false);
		assert.equal(jar.get(LOCALE_COOKIE), "es");
		assert.equal(revalidatedPaths.length, revalidated, "anyone can call it: it never flushes the cache of the archives");
	});
});

describe("translations", () => {
	test("getT speaks the request's language", async () => {
		assert.equal((await getT("shell.menuUser"))("signOut"), "Sign out");
		assert.equal((await inSpanish(() => getT("shell.menuUser")))("signOut"), "Cerrar sesión");
		assert.equal((await inSpanish(() => getT("shell")))("menuUser.account"), "Cuenta");
	});

	test("useT speaks the provider's language, and the default's without one", async () => {
		const locale = await inSpanish(getLocale);
		const spanish = createElement(ProviderI18n, { locale, messages: getMessages(locale) }, createElement(MenuWords));
		assert.equal(renderToStaticMarkup(spanish), "es: Cuenta, 4.812");
		assert.equal(renderToStaticMarkup(createElement(MenuWords)), "en: Account, 4,812");
	});
});

describe("formatting", () => {
	test("in Spanish uses Spain's separators, dates and words", async () => {
		const es = await inSpanish(getFormat);
		const now = Date.parse("2026-11-20T12:00:00Z");
		assert.equal(es.formatNumber(4812), "4.812");
		assert.equal(es.formatPercent(0.462), "46,2 %");
		assert.equal(es.formatRate(462, 1000), "46,2 %");
		assert.equal(es.formatChange(-2.7, { digits: 1 }), "−2,7 %");
		assert.equal(es.formatDate("2026-11-18T12:00:00Z", "UTC"), "18 nov 2026");
		assert.equal(es.formatRelative(now - 2 * 86400_000, now), "hace 2 días");
		assert.equal(es.formatRelative(now - 3600_000, now), "hace 1 hora");
		assert.equal(es.formatRelative(now - 10_000, now), "ahora mismo");
		assert.equal(es.formatRelativeShort(now - 5 * 60_000, now), "5 min");
		assert.equal(es.formatWindow("1 h"), "por hora");
	});

	test("in English is what lib/format.js always gave", async () => {
		const en = await getFormat();
		assert.equal(en, format.createFormat(INTL_LOCALES.en));
		const now = Date.parse("2026-11-20T12:00:00Z");
		for (const helpers of [en, format]) {
			assert.equal(helpers.formatNumber(4812), "4,812");
			assert.equal(helpers.formatPercent(0.0008), "0.08%");
			assert.equal(helpers.formatRate(462, 1000), "46.2%");
			assert.equal(helpers.formatChange(-2.7, { digits: 1 }), "−2.7%");
			assert.equal(helpers.formatUsd(1490), "$1,490");
			assert.equal(helpers.formatDate("2026-11-18T12:00:00Z", "UTC"), "Nov 18, 2026");
			assert.equal(helpers.formatRelative(now - 2 * 86400_000, now), "2 days ago");
			assert.equal(helpers.formatRelative(now - 60_000, now), "1 minute ago");
			assert.equal(helpers.formatRelative(now - 10_000, now), "just now");
			assert.equal(helpers.formatRelativeShort(now - 5 * 3600_000, now), "5h");
			assert.equal(helpers.formatRelativeShort(now - 30_000, now), "now");
			assert.equal(helpers.formatWindow("1 h"), "an hour");
			assert.equal(helpers.formatWindow("15 m"), "15 m");
		}
	});
});
