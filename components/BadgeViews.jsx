"use client";

import { Eye } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useT } from "@/lib/i18n/client";

export default function BadgeViews({ views, isCompact = false }) {
	const t = useT("reader.views");
	const { formatCompact, formatNumber } = useFormat();
	const exact = formatNumber(views);

	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<span className="inline-flex items-center gap-1 tabular-nums">
					<Eye aria-hidden="true" className="size-3.5" />
					{isCompact ? formatCompact(views) : exact}
					<span className="sr-only"> {t("label", { count: views })}</span>
				</span>
			</TooltipTrigger>
			<TooltipContent>{t("readBy", { count: views, shown: exact })}</TooltipContent>
		</Tooltip>
	);
}
