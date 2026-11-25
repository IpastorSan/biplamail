"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { sendCampaignToMore } from "@/app/(app)/campaigns/actions";
import InputAudienceLimit, { countRecipients } from "@/components/InputAudienceLimit";
import ListCleanupPreview from "@/components/ListCleanupPreview";
import NoticePace from "@/components/NoticePace";
import NoticeSendProblems, { useCheckWords } from "@/components/NoticeSendProblems";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { getEmailsLeftProblem } from "@/lib/campaign-steps";
import { summarizePreview } from "@/lib/cleanup";
import { useFormat, useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";
import { useToastError } from "@/lib/use-toast-error";
import { useCleanupPreview } from "@/lib/use-cleanup-preview";

export default function DialogSendMore({
	campaignId,
	sentCount,
	remainingCount,
	emailsLeft,
	isCleanupEnabled,
	pace,
	newContacts = 0,
	gmailShare = 0,
	isSharedSender = false,
}) {
	const router = useRouter();
	const toastError = useToastError();
	const t = useT("compose.dialogSendMore");
	const tc = useT("common");
	const { formatNumber } = useFormat();
	const words = useCheckWords();
	const [isOpen, setIsOpen] = useState(false);
	const [more, setMore] = useState("");
	const [isSending, startSending] = useTransition();
	const { preview, isCounting, loadPreview } = useCleanupPreview(campaignId);
	const moreNumber = Number.parseInt(more, 10);
	// The step reaches the top (sent so far + more) of the audience, like the send itself.
	const summary = preview?.enabled ? summarizePreview(preview, moreNumber > 0 ? sentCount + moreNumber : undefined) : null;
	const remaining = preview?.enabled ? Math.max(0, preview.issue - sentCount) : remainingCount;
	const recipients = countRecipients(more, remaining);
	const emails = recipients + (summary?.lastChance ?? 0);
	const isOverPlan = emailsLeft !== null && emails > emailsLeft;

	function changeOpen(nextIsOpen) {
		if (nextIsOpen && isCleanupEnabled) loadPreview();
		setIsOpen(nextIsOpen);
	}

	function send() {
		startSending(async () => {
			const result = await sendCampaignToMore(campaignId, { additional: Number.parseInt(more, 10) || undefined });
			if (result?.error) return toastError(result);
			setIsOpen(false);
			setMore("");
			toast.success(t("started"));
			router.refresh();
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={changeOpen}>
			<DialogTrigger asChild>
				<Button>
					<Send data-icon="inline-start" />
					{t("sendToMore")}
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle className="tabular-nums">{t("title", { count: recipients })}</DialogTitle>
					<DialogDescription className="tabular-nums">
						{t("description", { count: formatNumber(sentCount) })}
					</DialogDescription>
				</DialogHeader>
				<NoticePace pace={pace} emails={emails} newContacts={newContacts} gmailShare={gmailShare} isSharedSender={isSharedSender} />
				<InputAudienceLimit label={t("howMany")} value={more} onChange={setMore} audienceCount={remaining} />
				{isCleanupEnabled && <ListCleanupPreview summary={summary} isCounting={isCounting} error={preview?.error} />}
				{isOverPlan && (
					<NoticeSendProblems
						problems={[words.check(getEmailsLeftProblem(emailsLeft), { emailsLeft })]}
						renderFix={({ fix }) => (
							<Button asChild variant="outline" size="sm">
								<Link href={fix.href}>{fix.label}</Link>
							</Button>
						)}
						className="rounded-lg px-3"
					/>
				)}
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{tc("cancel")}</Button>
					</DialogClose>
					<Button onClick={send} disabled={isSending || emails === 0 || isOverPlan} className="min-w-20">
						{isSending ? <Loader2 className="animate-spin" /> : t("send")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
