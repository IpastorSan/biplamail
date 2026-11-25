"use client";

import { useRef, useState, useTransition } from "react";
import { Eye } from "lucide-react";
import { previewSummaryEmail, saveNotifications } from "@/app/(app)/newsletters/actions";
import AvatarUser from "@/components/AvatarUser";
import CardSettings, { RowSettings } from "@/components/CardSettings";
import DialogPreviewEmail from "@/components/DialogPreviewEmail";
import { Segmented } from "@/components/FieldsTheme";
import LinkHelp from "@/components/LinkHelp";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";

// A newsletter's summary email (lib/summary.js): how often it comes, the address it goes to, and a preview of it with
// the newsletter's own numbers in the editor's preview. isEligible: the account pays for a plan, without which none goes
// out. recipient: the owner, as AvatarUser shows them.
export default function CardSummaryEmail({ newsletterId, frequency: savedFrequency, isEligible, hour, sender, recipient, stagger }) {
	const t = useT("newsletters.cardSummaryEmail");
	const [frequency, setFrequency] = useState(savedFrequency);
	const options = OPTIONS.map((value) => ({ value, label: t(`options.${value}`), content: t(`options.${value}`) }));
	const [preview, setPreview] = useState(null);
	const [isOpen, setIsOpen] = useState(false);
	const [isLoading, startLoading] = useTransition();
	const buttonRef = useRef(null);

	async function choose(value) {
		if (value === frequency) return;
		const previous = frequency;
		setFrequency(value);
		const result = await saveNotifications(newsletterId, { summary: value });
		if (result?.error) {
			setFrequency(previous);
			toast.error(result.error);
			return;
		}
		toast.success(value === "off" ? t("turnedOff") : t("turnedOn", { frequency: value }));
	}

	function openPreview() {
		startLoading(async () => {
			const result = await previewSummaryEmail(newsletterId);
			if (result?.error) {
				toast.error(result.error);
				return;
			}
			setPreview(result);
			setIsOpen(true);
		});
	}

	return (
		<CardSettings
			title={t("title")}
			stagger={stagger}
			action={
				<Button ref={buttonRef} variant="outline" size="sm" onClick={openPreview} disabled={isLoading}>
					<Eye data-icon="inline-start" />
					{t("preview")}
				</Button>
			}
		>
			<RowSettings
				label={t("howOften")}
				hint={
					<>
						{t(frequency === "daily" || frequency === "weekly" ? frequency : "off", { hour })}
						{!isEligible && frequency !== "off" && ` ${t("startsWithPlan")}`}{" "}
						<LinkHelp article="newsletters" section="notifications" />
					</>
				}
			>
				<div className="max-w-72">
					<Segmented label={t("howOften")} size="sm" value={frequency} onChange={choose} options={options} />
				</div>
			</RowSettings>
			<RowSettings label={t("sentTo")} hint={t("sentToHint")}>
				<span className="flex min-w-0 items-center gap-2 text-sm sm:pt-2">
					<AvatarUser {...recipient} />
					<span className="truncate">{recipient.email}</span>
				</span>
			</RowSettings>
			{preview && (
				<DialogPreviewEmail
					isOpen={isOpen}
					onOpenChange={setIsOpen}
					onCloseAutoFocus={(event) => {
						event.preventDefault();
						buttonRef.current?.focus();
					}}
					html={preview.html}
					subject={preview.subject}
					previewText={preview.previewText}
					sender={sender}
				/>
			)}
		</CardSettings>
	);
}

const OPTIONS = ["daily", "weekly", "off"];
