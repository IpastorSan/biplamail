import { useCallback } from "react";
import { useLocale } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";

// Public pages (the help center, the docs, the marketing site) are Spanish at their plain path and English under
// /en/. The dashboard has no prefix: it follows the cookie the user menu sets.
export const UNPREFIXED_LOCALE = "es";

// The proxy tells public pages their locale and the address they were asked at, which a rewrite hides from Next.
export const LOCALE_HEADER = "x-biplamail-locale";
export const PATH_HEADER = "x-biplamail-path";
// And the pages readers open from their emails (unsubscribe, confirm, keep) their link's token, whose newsletter's
// language their root layout is in.
export const READER_TOKEN_HEADER = "x-biplamail-reader-token";

// "/help" in "en" is "/en/help", and "/" is "/en". Only for paths on this site: a full URL stays as it is.
export function localizePath(path, locale) {
	if (locale === UNPREFIXED_LOCALE || !LOCALES.includes(locale) || !path.startsWith("/") || path.startsWith("//")) return path;
	return path === "/" ? `/${locale}` : /^\/[?#]/.test(path) ? `/${locale}${path.slice(1)}` : `/${locale}${path}`;
}

// "/en/help" is { locale: "en", path: "/help" }; a path without a prefix is the unprefixed locale's.
export function splitLocalePath(pathname) {
	const locale = LOCALES.find((value) => value !== UNPREFIXED_LOCALE && (pathname === `/${value}` || pathname.startsWith(`/${value}/`)));
	if (!locale) return { locale: UNPREFIXED_LOCALE, path: pathname };
	return { locale, path: pathname.slice(locale.length + 1) || "/" };
}

// localizePath in the page's locale, for links that stay in its language.
export function useLocalizedHref() {
	const locale = useLocale();
	return useCallback((path) => localizePath(path, locale), [locale]);
}
