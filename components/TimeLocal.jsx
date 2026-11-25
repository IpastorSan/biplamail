"use client";

import { useLocale } from "@/lib/i18n/client";
import { INTL_LOCALES } from "@/lib/i18n/config";
import { useIsClient } from "@/lib/use-is-client";

export default function TimeLocal({ value, options }) {
	const isClient = useIsClient();
	const locale = INTL_LOCALES[useLocale()];
	const date = new Date(value);

	return <time dateTime={date.toISOString()}>{isClient ? date.toLocaleString(locale, options) : null}</time>;
}
