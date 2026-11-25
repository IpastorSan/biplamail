import { createTranslator } from "use-intl/core";
import { FORMATS } from "@/lib/i18n/config";

// lib/i18n/catalog.js in the browser: the messages the page sent (ProviderI18n adds them as it renders, before its
// children), by locale. Translators made before they arrive, like a module's own, read them when called.
const catalog = {};
let version = 0;

export function createCatalogT(locale, namespace) {
	let translator;
	let madeAt = -1;
	const current = () => {
		if (madeAt !== version) {
			translator = createTranslator({ locale, messages: getCatalogMessages(locale), namespace, formats: FORMATS });
			madeAt = version;
		}
		return translator;
	};
	const t = (...args) => current()(...args);
	for (const method of ["rich", "markup", "raw", "has"]) t[method] = (...args) => current()[method](...args);
	return t;
}

export function getCatalogMessages(locale) {
	return (catalog[locale] ??= {});
}

// A message's text is the same whichever page sends it, so pages only ever add to what's here.
export function addCatalogMessages(locale, messages) {
	if (messages && merge(getCatalogMessages(locale), messages)) version++;
}

function merge(target, source) {
	let isChanged = false;
	for (const [key, value] of Object.entries(source)) {
		if (value && typeof value === "object") {
			if (typeof target[key] !== "object") target[key] = {};
			isChanged = merge(target[key], value) || isChanged;
		} else if (target[key] !== value) {
			target[key] = value;
			isChanged = true;
		}
	}
	return isChanged;
}
