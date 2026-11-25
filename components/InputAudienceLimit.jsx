import { Input } from "@/components/ui/input";
import { useFormat, useT } from "@/lib/i18n/client";

// Warm-up: a limit sends to the most engaged contacts first.
export default function InputAudienceLimit({ value, onChange, audienceCount, label }) {
	const t = useT("compose.inputAudienceLimit");
	const { formatNumber } = useFormat();
	return (
		<label className="flex flex-col gap-1.5">
			<span className="text-sm text-muted-foreground">{label ?? t("limit")}</span>
			<Input
				type="number"
				min={1}
				inputMode="numeric"
				value={value}
				placeholder={t("all", { count: formatNumber(audienceCount) })}
				onChange={(event) => onChange(event.target.value)}
			/>
		</label>
	);
}

export function countRecipients(limit, audienceCount) {
	const limitNumber = Number.parseInt(limit, 10);
	return limitNumber > 0 ? Math.min(limitNumber, audienceCount) : audienceCount;
}
