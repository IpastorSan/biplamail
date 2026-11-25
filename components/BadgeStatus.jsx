"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

// children: after the label, like a menu's chevron.
export default function BadgeStatus({ status, label, className, children }) {
	const t = useT("common");
	const key = String(status ?? "").toLowerCase();

	return (
		<span
			className={cn(
				"inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full pr-2.5 pl-2 text-xs font-medium whitespace-nowrap text-foreground/80 shadow-border",
				className
			)}
		>
			<DotStatus status={key} />
			{label || statusLabel(key, t)}
			{children}
		</span>
	);
}

export function DotStatus({ status, className }) {
	return <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", DOT_TONES[STATUS_TONES[status] || "gray"], className)} />;
}

// "past_due" -> "Past due". t: the common namespace's translator, for common.status's words in the page's language; a
// status without them, or a call without t, gets the English words.
export function statusLabel(status, t) {
	if (t?.has(`status.${status}`)) return t(`status.${status}`);
	const text = status.replaceAll("_", " ");
	return text.charAt(0).toUpperCase() + text.slice(1);
}

const DOT_TONES = {
	green: "bg-emerald-500",
	amber: "bg-amber-500",
	red: "bg-red-500",
	blue: "bg-sky-500",
	spark: "bg-spark-foreground",
	gray: "bg-zinc-400 dark:bg-zinc-500",
};

const STATUS_TONES = {
	active: "green",
	trialing: "green",
	past_due: "amber",
	incomplete: "amber",
	unpaid: "red",
	sent: "green",
	delivered: "green",
	success: "green",
	verified: "green",
	healthy: "green",
	scheduled: "blue",
	sending: "spark",
	queued: "blue",
	paused: "amber",
	pending: "amber",
	temporary_failure: "amber",
	probation: "amber",
	sandbox: "amber",
	bounced: "red",
	complained: "red",
	failed: "red",
	shutdown: "red",
	deleting: "red",
	blocked: "red",
};
