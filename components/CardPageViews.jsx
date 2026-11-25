"use client";

import ChartPageViews, { useFormatDateKey } from "@/components/ChartPageViews";
import { useFormat, useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

// An issue's page views (lib/page-views.js): in all, today's, the last 7 days' and its best day's, and each day's since
// it went on the website. days: null without them, for the total alone.
export default function CardPageViews({ views: { total, days, today, published, since }, className, style }) {
	const t = useT("shell.pageViews");
	const tCommon = useT("common");
	const { formatNumber } = useFormat();
	const formatDateKey = useFormatDateKey();
	const counted = days?.filter(({ views }) => views !== null) ?? [];
	const best = counted.reduce((top, day) => (day.views > (top?.views ?? 0) ? day : top), null);
	const stats = days && [
		{ label: tCommon("today"), value: formatNumber(counted.find(({ key }) => key === today)?.views ?? 0) },
		{ label: t("lastWeek"), value: formatNumber(counted.slice(-7).reduce((sum, { views }) => sum + views, 0)) },
		best && { label: t("bestDay"), value: formatNumber(best.views), detail: formatDateKey(best.key) },
	].filter(Boolean);

	return (
		<section style={style} className={cn("flex flex-col gap-5 rounded-xl bg-card p-5 shadow-border sm:p-6", className)}>
			<div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
				<div className="flex flex-col gap-1">
					<h2 className="text-sm font-medium text-muted-foreground">{t("title")}</h2>
					<p className="text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(total)}</p>
				</div>
				{stats && (
					<dl className="flex flex-wrap gap-x-8 gap-y-3">
						{stats.map(({ label, value, detail }) => (
							<div key={label} className="flex flex-col gap-1">
								<dt className="text-xs text-muted-foreground">{label}</dt>
								<dd className="text-sm font-medium tabular-nums">
									{value}
									{detail && <span className="font-normal text-muted-foreground">{` · ${detail}`}</span>}
								</dd>
							</div>
						))}
					</dl>
				)}
			</div>
			{days && <ChartPageViews days={days} today={today} published={published} />}
			<p className="-mt-1 text-xs text-muted-foreground">
				{since ? t("noteSince", { since: formatDateKey(since) }) : t("note")}
			</p>
		</section>
	);
}
