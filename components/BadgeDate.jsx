"use client";

import { Calendar } from "lucide-react";
import { useFormat } from "@/lib/i18n/client";

// In the page's language: on the website, its newsletter's.
export default function BadgeDate({ date }) {
	const { formatDate } = useFormat();

	return (
		<time dateTime={new Date(date).toISOString()} className="inline-flex items-center gap-1 tabular-nums">
			<Calendar aria-hidden="true" className="size-3.5" />
			{formatDate(date)}
		</time>
	);
}
