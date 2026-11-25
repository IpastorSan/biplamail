"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { tagSelectedContacts, untagSelectedContacts } from "@/app/(app)/contacts/actions";
import InputTags from "@/components/InputTags";
import LinkHelpTags from "@/components/LinkHelpTags";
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
import { MAX_CHANGED_TAGS } from "@/lib/contact-fields";
import { useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";

// Tags added to the list's selection, or taken off it, a batch at a time: the others stay. mode: add or remove;
// suggestions: the tags to offer, [{ name, contacts }], the most used first.
export default function DialogTagContacts({ target, count, mode, suggestions, isOpen, onOpenChange, onDone, onCloseAutoFocus }) {
	const t = useT("contacts.dialogTagContacts");
	const [tags, setTags] = useState([]);
	const [isSaving, startSaving] = useTransition();
	const isAdding = mode === "add";

	function save(event) {
		event.preventDefault();
		if (tags.length === 0) return;
		startSaving(async () => {
			const change = isAdding ? tagSelectedContacts : untagSelectedContacts;
			let done = 0;
			let hasFailed = false;
			for (;;) {
				const result = await change(target, tags);
				if (result?.error) {
					toast.error(result.error);
					hasFailed = true;
					break;
				}
				done += result.changed;
				if (result.remaining === 0 || result.changed === 0) break;
			}
			if (done > 0) toast.success(t(isAdding ? "tagged" : "untagged", { count: done }));
			else if (!hasFailed) toast.message(t(isAdding ? "alreadyTagged" : "noneTagged"));
			if (done > 0 || !hasFailed) onDone();
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !isSaving && onOpenChange(open)}>
			<DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
				<form onSubmit={save} className="flex flex-col gap-5">
					<DialogHeader>
						<DialogTitle>{t(isAdding ? "addTitle" : "removeTitle", { count })}</DialogTitle>
						<DialogDescription className="text-pretty">
							{t(isAdding ? "addDescription" : "removeDescription")}
						</DialogDescription>
						<LinkHelpTags className="self-start text-sm" />
					</DialogHeader>

					<InputTags
						value={tags}
						onChange={setTags}
						suggestions={suggestions}
						suggestionsLabel={isAdding ? undefined : t("theirTags")}
						max={MAX_CHANGED_TAGS}
						autoFocus
					/>

					<DialogFooter>
						<DialogClose asChild>
							<Button type="button" variant="outline" disabled={isSaving}>
								{t("cancel")}
							</Button>
						</DialogClose>
						<Button type="submit" disabled={tags.length === 0 || isSaving} className="min-w-28">
							{isSaving ? <Loader2 className="animate-spin" /> : t(isAdding ? "add" : "remove")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
