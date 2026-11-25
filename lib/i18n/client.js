"use client";

import { createContext, createElement, useContext, useMemo } from "react";
import { createTranslator } from "use-intl/core";
import { createFormat } from "@/lib/format";
import { DEFAULT_LOCALE, FORMATS, INTL_LOCALES } from "@/lib/i18n/config";
import { FALLBACK_MESSAGES } from "@/lib/i18n/fallback";

// Without a provider, as in a component rendered on its own in a test, the default locale.
const ContextI18n = createContext(null);

export function ProviderI18n({ locale, messages, children }) {
	const value = useMemo(() => ({ locale, messages }), [locale, messages]);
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
