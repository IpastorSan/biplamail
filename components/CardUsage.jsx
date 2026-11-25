import { createLocaleFormat, createT } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

// isShared: the account has several newsletters, and these count all of them. locale: the page's.
export default function CardUsage({ usage, isShared = false, now = new Date(), locale }) {
	const t = createT(locale, "settings.cardUsage");
	const { formatDate, formatNumber } = createLocaleFormat(locale);
	const resetsAt = usage.periodEnd && new Date(usage.periodEnd) > now ? t("resets", { date: formatDate(usage.periodEnd) }) : null;
	const of = (limit) => t("of", { limit: formatNumber(limit) });

	return (
		<div className="grid gap-px overflow-hidden rounded-xl bg-border/60 shadow-border sm:grid-cols-2">
			<MeterUsage label={t("emails")} used={formatNumber(usage.emailsSent)} of={of(usage.emailsLimit)} count={usage.emailsSent} limit={usage.emailsLimit} detail={resetsAt} />
			<MeterUsage
				label={t("subscribers")}
				used={formatNumber(usage.subscribers)}
				of={of(usage.subscribersLimit)}
				count={usage.subscribers}
				limit={usage.subscribersLimit}
				detail={isShared ? t("allNewsletters") : t("activeContacts")}
			/>
		</div>
	);
}

function MeterUsage({ label, used, of, count, limit, detail }) {
	const ratio = limit > 0 ? count / limit : count > 0 ? 1 : 0;

	return (
		<div className="flex flex-col gap-3 bg-card p-4 sm:p-5">
			<div className="flex items-baseline justify-between gap-3">
				<span className="text-sm text-muted-foreground">{label}</span>
				{detail && <span className="text-xs text-muted-foreground">{detail}</span>}
			</div>
			<p className="flex items-baseline gap-1.5 tabular-nums">
				<span className="text-2xl font-semibold tracking-tight">{used}</span>
				<span className="text-sm text-muted-foreground">{of}</span>
			</p>
			<div
				role="meter"
				aria-label={label}
				aria-valuemin={0}
				aria-valuemax={limit}
				aria-valuenow={Math.min(count, limit)}
				className="h-1.5 overflow-hidden rounded-full bg-muted"
			>
				<div
					className={cn("h-full rounded-full transition-[width] duration-500", meterTone(ratio))}
					style={{ width: `${Math.max(Math.min(ratio, 1) * 100, ratio > 0 ? 2 : 0)}%` }}
				/>
			</div>
		</div>
	);
}

function meterTone(ratio) {
	if (ratio >= 1) return "bg-red-500";
	if (ratio >= 0.9) return "bg-amber-500";
	return "bg-foreground/70";
}
