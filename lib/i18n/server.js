import "server-only";
import { cookies, headers } from "next/headers";
import { createTranslator } from "use-intl/core";
import { createFormat } from "@/lib/format";
import { DEFAULT_LOCALE, FORMATS, INTL_LOCALES, isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

// Set by the proxy for the pages under /en/.
const LOCALE_HEADER = "x-mailfast-locale";

// The request's locale: the proxy's header, then the cookie the user menu sets, then the default. Outside a request,
// like a job or a script, the default.
export async function getLocale() {
	try {
		const header = (await headers()).get(LOCALE_HEADER);
		if (isLocale(header)) return header;
		const cookie = (await cookies()).get(LOCALE_COOKIE)?.value;
		if (isLocale(cookie)) return cookie;
	} catch {
		// No request scope.
	}
	return DEFAULT_LOCALE;
}

// t("key", values) for a namespace ("campaigns", or "shell.menuUser"), in the request's locale.
export async function getT(namespace) {
	const locale = await getLocale();
	return createTranslator({ locale, messages: getMessages(locale), namespace, formats: FORMATS });
}

// lib/format.js's helpers in the request's locale.
export async function getFormat() {
	return createFormat(INTL_LOCALES[await getLocale()]);
}
