import { createTranslator } from "use-intl/core";
import { createFormat } from "@/lib/format";
import { DEFAULT_LOCALE, FORMATS, INTL_LOCALES } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

// getT and getFormat for a locale the page already has (getLocale()), for the server components it renders that can't
// await: a page renders its children in one pass.
export function createT(locale = DEFAULT_LOCALE, namespace) {
	return createTranslator({ locale, messages: getMessages(locale), namespace, formats: FORMATS });
}

export function createLocaleFormat(locale = DEFAULT_LOCALE) {
	return createFormat(INTL_LOCALES[locale]);
}
