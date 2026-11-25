import { createTranslator } from "use-intl/core";
import { createFormat } from "./format.js";
import { FORMATS, INTL_LOCALES } from "./i18n/config.js";
import { getMessages } from "./i18n/messages.js";
import { getNewsletterLanguage } from "./newsletter-language.js";

// What readers get, emails and the website, is in its newsletter's language, whatever language its owner's dashboard is
// in. It's rendered outside requests too, like a send job, so never through getLocale().
const translators = new Map();

// t("key", values) for a namespace ("emails", or "emails.footer"), in a language ("es", "en") or a newsletter's.
export function getLanguageT(language, namespace = "emails") {
	const key = `${language}:${namespace}`;
	if (!translators.has(key)) translators.set(key, createTranslator({ locale: language, messages: getMessages(language), namespace, formats: FORMATS }));
	return translators.get(key);
}

export function getNewsletterT(newsletter, namespace = "emails") {
	return getLanguageT(getNewsletterLanguage(newsletter), namespace);
}

// lib/format.js's helpers in a newsletter's language.
export function getNewsletterFormat(newsletter) {
	return createFormat(INTL_LOCALES[getNewsletterLanguage(newsletter)]);
}
