"use client";

import { useFormat } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

// A campaign that's going out: lime stripes racing across a dark track, and how many of its emails have left.
export default function ProgressSending({ sent = 0, total = 0, className }) {
	const { formatNumber } = useFormat();
	const share = total > 0 ? Math.min(1, sent / total) : 0;
	return (
		<span className={cn("flex min-w-32 flex-col gap-1", className)}>
			<span
				role="progressbar"
				aria-valuemin={0}
				aria-valuemax={total}
				aria-valuenow={sent}
				className="block h-2 overflow-hidden rounded-full bg-foreground"
			>
				<span className="progress-sending block h-full rounded-full" style={{ width: `${Math.max(share * 100, 4)}%` }} />
			</span>
			<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
				{formatNumber(sent)} / {formatNumber(total)}
			</span>
		</span>
	);
}
