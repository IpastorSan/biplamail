"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Moon, MoreHorizontal, Pencil, Tag, Trash2, UserCheck, UserPlus, UserX } from "lucide-react";
import { deleteContact, setContactStatus } from "@/app/(app)/contacts/actions";
import DialogContactDetails from "@/components/DialogContactDetails";
import DialogContactTags from "@/components/DialogContactTags";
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
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getStatusChanges, getStatusLock, needsConsent } from "@/lib/contact-status";
import { useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";
import { useHasRole } from "@/lib/use-team-role";

// Deleted, they leave their status behind (lib/contacts.js).
const AFTER_DELETE = new Set(["unsubscribed", "bounced", "complained"]);

// Its fields and tags, the status changes lib/contact-status.js allows for this contact, then delete. firstName, fields,
// tags: what their dialogs edit. undeliverableReason: why the list hygiene stopped it, if it did.
export default function MenuContact({ id, email, status, undeliverableReason, firstName = "", tags = [], fields = {} }) {
	const [dialog, setDialog] = useState(null);
	const [isPending, startTransition] = useTransition();
	// Status changes and deleting are for the newsletter's admins.
	const isAdmin = useHasRole("admin");
	const t = useT("contacts.menuContact");
	const lock = useStatusLock(status, undeliverableReason);

	function change(nextStatus) {
		if (needsConsent(status, nextStatus)) return void setDialog("consent");
		startTransition(async () => {
			const result = await setContactStatus(id, nextStatus);
			if (result?.error) toast.error(result.error);
		});
	}

	function changeOpen(name) {
		return (open) => setDialog(open ? name : null);
	}

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={t("actions", { email })}
						disabled={isPending}
						className="relative z-10 text-muted-foreground hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground"
					>
						{isPending ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="min-w-44">
					<DropdownMenuItem onSelect={() => setDialog("details")}>
						<Pencil />
						{t("editFields")}
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => setDialog("tags")}>
						<Tag />
						{t("editTags")}
					</DropdownMenuItem>
					{isAdmin && (
						<>
							<DropdownMenuSeparator />
							{lock && <DropdownMenuLabel className="max-w-56 font-normal">{lock}.</DropdownMenuLabel>}
							{getStatusChanges(status).map((nextStatus) => {
								const { label, icon: Icon } = getChangeItem(status, nextStatus);
								return (
									<DropdownMenuItem
										key={nextStatus}
										variant={nextStatus === "unsubscribed" ? "destructive" : "default"}
										onSelect={() => change(nextStatus)}
									>
										<Icon />
										{t(`changes.${label}`)}
									</DropdownMenuItem>
								);
							})}
							<DropdownMenuSeparator />
							<DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
								<Trash2 />
								{t("delete")}
							</DropdownMenuItem>
						</>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
			<DialogContactDetails
				contact={{ id, email, firstName, fields }}
				isOpen={dialog === "details"}
				onOpenChange={changeOpen("details")}
			/>
			<DialogContactTags contact={{ id, email, tags }} isOpen={dialog === "tags"} onOpenChange={changeOpen("tags")} />
			<DialogConsentContact id={id} email={email} status={status} isOpen={dialog === "consent"} onOpenChange={changeOpen("consent")} />
			<DialogDeleteContact id={id} email={email} status={status} isOpen={dialog === "delete"} onOpenChange={changeOpen("delete")} />
		</>
	);
}

// label: its key in contacts.menuContact.changes.
export function getChangeItem(from, to) {
	if (to === "unsubscribed") return { label: "unsubscribe", icon: UserX };
	if (to === "dormant") return { label: "dormant", icon: Moon };
	if (from === "unsubscribed") return { label: "resubscribe", icon: UserPlus };
	return { label: needsConsent(from, to) ? "activeWithConsent" : "active", icon: UserCheck };
}

// Why a contact's status can't change (getStatusLock), in the page's language, or null.
export function useStatusLock(status, undeliverableReason) {
	const t = useT("contacts.statusLocks");
	if (!getStatusLock(status, undeliverableReason)) return null;
	return t(status === "bounced" && undeliverableReason && t.has(undeliverableReason) ? undeliverableReason : status);
}

// Before resubscribing someone, or making active someone who never clicked the confirmation email.
export function DialogConsentContact({ id, email, status, isOpen, onOpenChange }) {
	const [formKey, setFormKey] = useState(0);

	function changeOpen(open) {
		onOpenChange(open);
		if (!open) setFormKey((key) => key + 1);
	}

	return (
		<Dialog open={isOpen} onOpenChange={changeOpen}>
			<DialogContent className="sm:max-w-sm">
				<FormConsent key={formKey} id={id} email={email} status={status} onDone={() => changeOpen(false)} />
			</DialogContent>
		</Dialog>
	);
}

function FormConsent({ id, email, status, onDone }) {
	const [hasConsent, setHasConsent] = useState(false);
	const [isSaving, startSaving] = useTransition();
	const isResubscribe = status === "unsubscribed";
	const t = useT(isResubscribe ? "contacts.menuContact.resubscribe" : "contacts.menuContact.activate");
	const tMenu = useT("contacts.menuContact");

	function save(event) {
		event.preventDefault();
		startSaving(async () => {
			const result = await setContactStatus(id, "active", true);
			if (result?.error) return void toast.error(result.error);
			onDone();
			toast.success(t("done", { email }));
		});
	}

	return (
		<form onSubmit={save} className="flex flex-col gap-4">
			<DialogHeader>
				<DialogTitle>{t("title")}</DialogTitle>
				<DialogDescription>
					{t.rich("description", { email, strong: (chunks) => <span className="font-medium wrap-anywhere text-foreground">{chunks}</span> })}
				</DialogDescription>
			</DialogHeader>
			<label className="flex items-start gap-2.5 text-sm">
				<input
					type="checkbox"
					checked={hasConsent}
					onChange={(event) => setHasConsent(event.target.checked)}
					required
					className="mt-0.5 size-4 shrink-0 accent-foreground"
				/>
				{t("consent")}
			</label>
			<DialogFooter>
				<DialogClose asChild>
					<Button type="button" variant="outline">
						{tMenu("cancel")}
					</Button>
				</DialogClose>
				<Button type="submit" disabled={!hasConsent || isSaving} className="min-w-28">
					{isSaving ? <Loader2 className="animate-spin" /> : t("submit")}
				</Button>
			</DialogFooter>
		</form>
	);
}

// redirectTo: where to go once it's deleted, from the contact's own page.
export function DialogDeleteContact({ id, email, status, isOpen, onOpenChange, onCloseAutoFocus, redirectTo }) {
	const router = useRouter();
	const [isDeleting, startDeleting] = useTransition();
	const t = useT("contacts.menuContact.deleteContact");

	function remove() {
		startDeleting(async () => {
			const result = await deleteContact(id);
			if (result?.error) return void toast.error(result.error);
			onOpenChange(false);
			toast.success(t("done"));
			if (redirectTo) router.replace(redirectTo);
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-sm" onCloseAutoFocus={onCloseAutoFocus}>
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription>
						{t.rich("description", { email, strong: (chunks) => <span className="font-medium wrap-anywhere text-foreground">{chunks}</span> })}{" "}
						{t(`after.${AFTER_DELETE.has(status) ? status : "other"}`)}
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
