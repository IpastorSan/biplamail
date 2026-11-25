"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, Download, Loader2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { deleteSegment, exportContacts } from "@/app/(app)/contacts/actions";
import DialogSegment from "@/components/DialogSegment";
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getHelpHref } from "@/lib/help";
import { useT } from "@/lib/i18n/client";
import { useLocalizedHref } from "@/lib/i18n/links";
import { toast } from "@/lib/toast";
import { useHasRole } from "@/lib/use-team-role";

// The actions at the top of a segment's page: edit it, then in the ⋯ menu export the contacts its list shows (filters,
// count: the list's), and delete the segment. segment: { id, name, match, conditions, contacts }.
export default function ButtonsSegment({ newsletterId, segment, filters, count }) {
	const [dialog, setDialog] = useState(null);
	const [isExporting, startExporting] = useTransition();
	const moreRef = useRef(null);
	const isOpeningDialogRef = useRef(false);
	const listFilters = { ...filters, segmentId: segment.id };
	// Changing segments, exporting and deleting them are for the newsletter's admins.
	const isAdmin = useHasRole("admin");
	const t = useT("contacts.buttonsSegment");
	const localize = useLocalizedHref();
	if (!isAdmin) return null;

	function changeDialog(name) {
		return (isOpen) => setDialog(isOpen ? name : null);
	}

	// The dialog keeps the focus the menu would give back to its button as it closes.
	function openFromMenu(name) {
		isOpeningDialogRef.current = true;
		setDialog(name);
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

	function download() {
		startExporting(async () => {
			const result = await exportContacts({ newsletterId, ...listFilters });
			if (result?.error) return void toast.error(result.error);
			window.location.assign(result.url);
		});
	}

	return (
		<>
			<DialogSegment
				newsletterId={newsletterId}
				segment={segment}
				trigger={
					<Button variant="outline">
						<Pencil data-icon="inline-start" />
						{t("edit")}
					</Button>
				}
			/>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button ref={moreRef} variant="ghost" size="icon" aria-label={t("more")}>
						{isExporting ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" onCloseAutoFocus={keepDialogFocus} className="min-w-56">
					<DropdownMenuItem onSelect={download} disabled={count === 0 || isExporting}>
						<Download />
						{t("export", { count })}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem variant="destructive" onSelect={() => openFromMenu("segment")}>
						<Trash2 />
						{t("delete")}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem asChild>
						<a href={localize(getHelpHref("contacts", "segments"))} target="_blank" rel="noopener">
							<BookOpen />
							{t("help")}
							<ArrowUpRight className="ml-auto text-muted-foreground" />
						</a>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<DialogDeleteSegment
				id={segment.id}
				name={segment.name}
				isOpen={dialog === "segment"}
				onOpenChange={changeDialog("segment")}
				onCloseAutoFocus={returnFocus}
			/>
		</>
	);
}

function DialogDeleteSegment({ id, name, isOpen, onOpenChange, onCloseAutoFocus }) {
	const router = useRouter();
	const [isDeleting, startDeleting] = useTransition();
	const t = useT("contacts.buttonsSegment.deleteSegment");

	function remove() {
		startDeleting(async () => {
			const result = await deleteSegment(id);
			if (result?.error) return void toast.error(result.error);
			toast.success(t("done"));
			router.replace("/contacts/segments");
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-sm" onCloseAutoFocus={onCloseAutoFocus}>
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription>
						{t.rich("description", { name, strong: (chunks) => <span className="font-medium wrap-anywhere text-foreground">{chunks}</span> })}
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{t("cancel")}</Button>
					</DialogClose>
					<Button variant="destructive" onClick={remove} disabled={isDeleting} className="min-w-20">
						{isDeleting ? <Loader2 className="animate-spin" /> : t("submit")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
