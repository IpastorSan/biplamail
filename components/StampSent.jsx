"use client";

import { useLocale, useT } from "@/lib/i18n/client";
import { INTL_LOCALES } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

// A sent campaign's postmark in the campaigns table: its date inside a dashed double ring, tilted like a real one.
// label and locale (an Intl one, like "en-US"): the dashboard's own by default.
export default function StampSent({ date, label: ownLabel, locale: ownLocale, className }) {
	const t = useT("common");
	const dashboardLocale = useLocale();
	const label = ownLabel ?? t("status.sent");
	const locale = ownLocale ?? INTL_LOCALES[dashboardLocale];
	const day = date ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(date).replace(".", "") : null;
	return (
		<span
			role="img"
			aria-label={day ? `${label} ${day}` : label}
			className={cn(
				"relative inline-grid size-12 shrink-0 -rotate-12 place-items-center rounded-full border-2 border-dashed border-brand text-center font-mono text-[9px] leading-[1.05] font-bold tracking-wide text-accent-foreground uppercase",
				"before:absolute before:inset-[3px] before:rounded-full before:border before:border-brand/50",
				className
			)}
		>
			<span aria-hidden="true">
				{label}
				{day && <br />}
				{day}
			</span>
		</span>
	);
}
