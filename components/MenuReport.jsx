"use client";

import { useRef, useState, useTransition } from "react";
import { Copy, ExternalLink, Eye, GlobeOff, Loader2, MoreHorizontal, Pin, PinOff } from "lucide-react";
import { duplicateCampaign, toggleArchivePin } from "@/app/(app)/campaigns/actions";
import DialogPreviewEmail from "@/components/DialogPreviewEmail";
import DialogUnpublishCampaign from "@/components/DialogUnpublishCampaign";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n/client";
import { useToastError } from "@/lib/use-toast-error";

// A sent campaign's other actions: its page on the newsletter's website and its place there, the email as it went out,
// and a copy to edit. pageUrl: only for an issue on the website. preview: the email for DialogPreviewEmail, only for an
// issue that went out by email.
export default function MenuReport({ id, subject, pageUrl, isPinned, isWebOnly, preview }) {
	const [isPending, startTransition] = useTransition();
	const [isUnpublishOpen, setIsUnpublishOpen] = useState(false);
	const [isPreviewOpen, setIsPreviewOpen] = useState(false);
	const moreRef = useRef(null);
	const isOpeningDialogRef = useRef(false);
	const toastError = useToastError();
	const t = useT("campaigns.menuReport");

	function run(action) {
		startTransition(async () => {
			const result = await action(id);
			if (result?.error) toastError(result);
		});
	}

	// The preview keeps the focus the menu would give back to its button as it closes, and hands it to that button once
	// it closes, as the item that opened it is gone.
	function openPreview() {
		isOpeningDialogRef.current = true;
		setIsPreviewOpen(true);
	}

	function keepDialogFocus(event) {
		if (!isOpeningDialogRef.current) return;
		isOpeningDialogRef.current = false;
		event.preventDefault();
	}

	function returnFocus(event) {
		event.preventDefault();
		moreRef.current?.focus();
	}

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button ref={moreRef} variant="outline" size="icon" aria-label={t("moreActions")} disabled={isPending} className="aria-expanded:bg-muted">
						{isPending ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" onCloseAutoFocus={keepDialogFocus} className="min-w-52">
					{pageUrl && (
						<>
							<DropdownMenuItem asChild>
								<a href={pageUrl} target="_blank" rel="noreferrer">
									<ExternalLink />
									{t("viewPage")}
								</a>
							</DropdownMenuItem>
							<DropdownMenuItem onSelect={() => run(toggleArchivePin)}>
								{isPinned ? <PinOff /> : <Pin />}
								{isPinned ? t("unpin") : t("pin")}
							</DropdownMenuItem>
							<DropdownMenuSeparator />
						</>
					)}
					{preview && (
						<DropdownMenuItem onSelect={openPreview}>
							<Eye />
							{t("preview")}
						</DropdownMenuItem>
					)}
					<DropdownMenuItem onSelect={() => run(duplicateCampaign)}>
						<Copy />
						{t("duplicate")}
					</DropdownMenuItem>
					{pageUrl && (
						<>
							<DropdownMenuSeparator />
							<DropdownMenuItem variant="destructive" onSelect={() => setIsUnpublishOpen(true)}>
								<GlobeOff />
								{t("removeFromWebsite")}
							</DropdownMenuItem>
						</>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
			{preview && (
				<DialogPreviewEmail isOpen={isPreviewOpen} onOpenChange={setIsPreviewOpen} onCloseAutoFocus={returnFocus} {...preview} />
			)}
			{pageUrl && (
				<DialogUnpublishCampaign
					id={id}
					subject={subject}
					isWebOnly={isWebOnly}
					isOpen={isUnpublishOpen}
					onOpenChange={setIsUnpublishOpen}
					redirectTo="/campaigns"
				/>
			)}
		</>
	);
}
