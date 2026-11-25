"use client";

import { createContext, createElement, useContext, useMemo } from "react";
import { createTranslator } from "use-intl/core";
import { createFormat } from "@/lib/format";
import { addCatalogMessages } from "@/lib/i18n/catalog";
import { DEFAULT_LOCALE, FORMATS, INTL_LOCALES } from "@/lib/i18n/config";
import { FALLBACK_MESSAGES } from "@/lib/i18n/fallback";

// Without a provider, as in a component rendered on its own in a test, the default locale.
const ContextI18n = createContext(null);

// catalog: { [locale]: messages } the page sends in other locales than its own. Code outside React reads those and the
// page's own from lib/i18n/catalog.js, which gets them here, before the children render.
export function ProviderI18n({ locale, messages, catalog, children }) {
	const value = useMemo(() => {
		addCatalogMessages(locale, messages);
		for (const [other, otherMessages] of Object.entries(catalog ?? {})) addCatalogMessages(other, otherMessages);
		return { locale, messages };
	}, [locale, messages, catalog]);
	return createElement(ContextI18n, { value }, children);
}

function useI18n() {
	return useContext(ContextI18n) ?? { locale: DEFAULT_LOCALE, messages: FALLBACK_MESSAGES };
}

export function useLocale() {
	return useI18n().locale;
}

// t("key", values) for a namespace ("campaigns", or "shell.menuUser").
export function useT(namespace) {
	const { locale, messages } = useI18n();
	return useMemo(() => createTranslator({ locale, messages, namespace, formats: FORMATS }), [locale, messages, namespace]);
}

// lib/format.js's helpers in the page's locale.
export function useFormat() {
	return createFormat(INTL_LOCALES[useLocale()]);
}
