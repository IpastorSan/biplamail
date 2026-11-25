"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFormat, useT } from "@/lib/i18n/client";

// What a dialog asks before a change to many contacts that can't be undone: how many they are, typed in, with or without
// its commas (isCountTyped).
export default function InputConfirmCount({ count, value, onChange, disabled }) {
	const id = useId();
	const t = useT("contacts.inputConfirmCount");
	const { formatNumber } = useFormat();
	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id} className="font-normal text-muted-foreground">
				{t.rich("label", {
					count: formatNumber(count),
					strong: (chunks) => <span className="font-semibold text-foreground tabular-nums">{chunks}</span>,
				})}
			</Label>
			<Input
				id={id}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				inputMode="numeric"
				autoComplete="off"
				spellCheck={false}
				maxLength={20}
				disabled={disabled}
				autoFocus
				className="tabular-nums"
			/>
		</div>
	);
}

export function isCountTyped(value, count) {
	return value.replace(/\D/g, "") === String(count);
}
