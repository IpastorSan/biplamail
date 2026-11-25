"use client";

import { Hourglass, MailQuestionMark, Moon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useT } from "@/lib/i18n/client";

// The list cleanup's share of a send (lib/cleanup.js summarizePreview).
export default function ListCleanupPreview({ summary, isCounting, error }) {
	const t = useT("shell.listCleanupPreview");
	const { formatNumber } = useFormat();
	if (isCounting) return <Skeleton className="h-[5.25rem] rounded-lg" />;
	if (error) {
		return (
			<p className="rounded-lg bg-muted/60 px-3 py-2.5 text-sm text-muted-foreground">
				{t("error")}
			</p>
		);
	}
	if (!summary) return null;

	const rows = [
		{ key: "lastChance", icon: MailQuestionMark, count: summary.lastChance },
		{ key: "dormant", icon: Moon, count: summary.dormant },
		{ key: "waiting", icon: Hourglass, count: summary.waiting },
	].filter(({ count }) => count > 0);

	return (
		<div className="rounded-lg bg-muted/60 px-3 py-2.5 text-sm">
			<p className="font-medium">{t("title")}</p>
			{rows.length > 0 ? (
				<ul className="mt-1.5 flex flex-col gap-1">
					{rows.map(({ key, icon: Icon, count }) => (
						<li key={key} className="flex items-center gap-2 text-muted-foreground">
							<Icon className="size-3.5 shrink-0" aria-hidden="true" />
							<span>
								{t.rich(key, {
									count,
									formatted: formatNumber(count),
									number: (chunks) => <span className="font-medium text-foreground tabular-nums">{chunks}</span>,
								})}
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="mt-0.5 text-muted-foreground">{t("none")}</p>
			)}
		</div>
	);
}
