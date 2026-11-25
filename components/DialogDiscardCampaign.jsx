"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { discardCampaign } from "@/app/(app)/campaigns/actions";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useFormat, useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";

// Opened from a menu, so the caller owns the open state.
export default function DialogDiscardCampaign({ id, subject, scheduledAt, isOpen, onOpenChange, redirectTo }) {
	const router = useRouter();
	const [isDiscarding, startDiscarding] = useTransition();
	const isScheduled = Boolean(scheduledAt);
	const t = useT("campaigns");
	const { formatSendTime } = useFormat();
	const name = (chunks) => <span className="font-medium text-foreground">{chunks}</span>;

	function discard() {
		startDiscarding(async () => {
			const result = await discardCampaign(id);
			if (result?.error) return void toast.error(result.error);
			onOpenChange(false);
			toast.success(isScheduled ? t("dialogDiscardCampaign.discardedScheduled") : t("dialogDiscardCampaign.discarded"));
			if (redirectTo) router.replace(redirectTo);
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>{isScheduled ? t("dialogDiscardCampaign.titleScheduled") : t("dialogDiscardCampaign.title")}</DialogTitle>
					<DialogDescription>
						{isScheduled
							? t.rich("dialogDiscardCampaign.descriptionScheduled", {
									subject: subject || t("untitled"),
									date: formatSendTime(scheduledAt),
									name,
								})
							: t.rich("dialogDiscardCampaign.description", { subject: subject || t("untitled"), name })}
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{t("cancel")}</Button>
					</DialogClose>
					<Button variant="destructive" onClick={discard} disabled={isDiscarding} className="min-w-20">
						{isDiscarding ? <Loader2 className="animate-spin" /> : t("dialogDiscardCampaign.discard")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
