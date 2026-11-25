"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { setSelectedStatus } from "@/app/(app)/contacts/actions";
import InputConfirmCount, { isCountTyped } from "@/components/InputConfirmCount";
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
import { getBulkFromStatuses } from "@/lib/contact-status";
import { useFormat, useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";

// A status for the list's selection, for those whose status can change to it without their consent
// (getBulkFromStatuses), a batch at a time: how many first, and to unsubscribe them, their number typed in.
// statusCounts: how many of the selection have each status.
export default function DialogStatusContacts({ target, count, status, statusCounts, isOpen, onOpenChange, onDone, onCloseAutoFocus }) {
	const [typed, setTyped] = useState("");
	const [isSaving, startSaving] = useTransition();
	const t = useT("contacts.dialogStatusContacts");
	const { formatNumber } = useFormat();
	const changing = countChanging(statusCounts, status);
	const others = count - changing;
	const needsTyping = status === "unsubscribed";
	const isConfirmed = !needsTyping || isCountTyped(typed, changing);
	// Bringing them back takes each one's word, from their own menu (MenuContact).
	const waiting = status === "active" ? (statusCounts.unsubscribed ?? 0) + (statusCounts.pending ?? 0) : 0;

	function save(event) {
		event.preventDefault();
		if (!isConfirmed) return;
		startSaving(async () => {
			let done = 0;
			let hasFailed = false;
			for (;;) {
				const result = await setSelectedStatus(target, status);
				if (result?.error) {
					toast.error(result.error);
					hasFailed = true;
					break;
				}
				done += result.changed;
				if (result.remaining === 0 || result.changed === 0) break;
			}
			if (done > 0) toast.success(t(`${status}.done`, { count: done }));
			else if (!hasFailed) toast.message(t("noChange"));
			if (done > 0 || !hasFailed) onDone();
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
			<DialogContent className="sm:max-w-md" showCloseButton={!isSaving} onCloseAutoFocus={onCloseAutoFocus}>
				<form onSubmit={save} className="flex flex-col gap-4">
					<DialogHeader>
						<DialogTitle>{t(`${status}.title`, { count: changing })}</DialogTitle>
						<DialogDescription className="text-pretty">
							{t(`${status}.description`)}
							{others > 0 && ` ${t(`${status}.others`, { count: formatNumber(others) })}`}
						</DialogDescription>
					</DialogHeader>
					{waiting > 0 && (
						<p className="text-sm text-pretty text-muted-foreground">
							{t("waiting")}
						</p>
					)}
					{needsTyping && <InputConfirmCount count={changing} value={typed} onChange={setTyped} disabled={isSaving} />}
					<DialogFooter>
						<DialogClose asChild>
							<Button type="button" variant="outline" disabled={isSaving}>
								{t("cancel")}
							</Button>
						</DialogClose>
						<Button type="submit" variant={needsTyping ? "destructive" : "default"} disabled={!isConfirmed || isSaving} className="min-w-28">
							{isSaving ? <Loader2 className="animate-spin" /> : t(`${status}.button`, { count: changing })}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

// How many of a selection a status change is for, from how many have each status.
export function countChanging(statusCounts, to) {
	return getBulkFromStatuses(to).reduce((sum, from) => sum + (statusCounts[from] ?? 0), 0);
}
