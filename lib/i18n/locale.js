import { createFormat } from "@/lib/format";
import { createCatalogT } from "@/lib/i18n/catalog";
import { DEFAULT_LOCALE, INTL_LOCALES } from "@/lib/i18n/config";

// getT and getFormat for a locale the page already has (getLocale()), for the server components it renders that can't
// await: a page renders its children in one pass.
export function createT(locale = DEFAULT_LOCALE, namespace) {
	return createCatalogT(locale, namespace);
}

export function createLocaleFormat(locale = DEFAULT_LOCALE) {
	return createFormat(INTL_LOCALES[locale]);
}
