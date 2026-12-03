import { createFormat } from "./format.js";
import { DEFAULT_LOCALE, INTL_LOCALES, isLocale } from "./i18n/config.js";
import { getLanguageT } from "./newsletter-i18n.js";

// What Biplamail writes to an account's owner outside a request, like an alert from a job, is in the language they keep on
// their user (lib/accounts.js findOwner), never getLocale()'s. Users from before it was kept get the default.
export function toOwnerLocale(value) {
	return isLocale(value) ? value : DEFAULT_LOCALE;
}

// text: a plain string, as it is; an ownerText (lib/owner-text.js); or a list of them, read as sentences in a row, the
// empty ones left out.
export function translateOwnerText(text, locale) {
	if (Array.isArray(text)) {
		return text
			.map((item) => translateOwnerText(item, locale))
			.filter(Boolean)
			.join(" ");
	}
	if (!text) return "";
	if (typeof text !== "object") return String(text);
	const language = toOwnerLocale(locale);
	const values = Object.fromEntries(Object.entries(text.values ?? {}).map(([name, value]) => [name, toValue(value, language)]));
	return getLanguageT(language, "emails.owner")(text.id, values);
}

// Whether a language has every message a text names: one stored before its message was renamed or removed doesn't.
export function hasOwnerText(text, locale) {
	if (Array.isArray(text)) return text.every((item) => hasOwnerText(item, locale));
	if (!text || typeof text !== "object" || text instanceof Date) return true;
	const t = getLanguageT(toOwnerLocale(locale), "emails.owner");
	return typeof text.id === "string" && t.has(text.id) && Object.values(text.values ?? {}).every((value) => hasOwnerText(value, locale));
}

function toValue(value, language) {
	if (value instanceof Date) return createFormat(INTL_LOCALES[language]).formatDate(value);
	if (typeof value === "number") return value;
	if (value && typeof value === "object") return translateOwnerText(value, language);
	return value ? String(value) : "";
}

// t("key", values) for the owner emails rendered as a whole, like the summary.
export function getOwnerT(locale, namespace) {
	return getLanguageT(toOwnerLocale(locale), namespace ? `emails.owner.${namespace}` : "emails.owner");
}
