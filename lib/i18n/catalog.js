import { createTranslator } from "use-intl/core";
import { FORMATS } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

// The messages code outside React reads (lib/newsletter-i18n.js, lib/i18n/locale.js), which the dashboard runs in the
// browser too: here, on the server, every message. Browsers get catalog.browser.js instead (next.config.mjs), with only
// the messages the page sent.

export function createCatalogT(locale, namespace) {
	return createTranslator({ locale, messages: getMessages(locale), namespace, formats: FORMATS });
}

export function getCatalogMessages(locale) {
	return getMessages(locale);
}

// The server has them all.
export function addCatalogMessages() {}
