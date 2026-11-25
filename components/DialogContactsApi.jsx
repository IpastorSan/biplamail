"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import BlockCode from "@/components/BlockCode";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/client";

// Adding contacts from code, from Add contacts on the Contacts page: the add_contact request for the newsletter the page
// shows, and where to get a key. onCloseAutoFocus: where the focus goes back, as what opened it is outside the dialog.
export default function DialogContactsApi({ newsletter, curl, isOpen, onOpenChange, onCloseAutoFocus }) {
	const t = useT("contacts.dialogContactsApi");
	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-xl" onCloseAutoFocus={onCloseAutoFocus}>
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription className="text-pretty">
						{t.rich("description", {
							name: newsletter?.name,
							strong: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
						})}
					</DialogDescription>
				</DialogHeader>
				<BlockCode code={curl} title={t("request")} />
				<DialogFooter className="sm:justify-between">
					<Button asChild variant="ghost" className="text-muted-foreground">
						<Link href="/docs/api#add-contact" target="_blank" rel="noopener noreferrer">
							{t("apiDocs")}
							<ArrowUpRight data-icon="inline-end" />
						</Link>
					</Button>
					<Button asChild>
						<Link href="/api-keys">{t("createKey")}</Link>
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
