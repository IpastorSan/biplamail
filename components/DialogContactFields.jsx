"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createContactField, deleteContactField } from "@/app/(app)/contacts/actions";
import ButtonMergeTag from "@/components/ButtonMergeTag";
import LinkHelpFields from "@/components/LinkHelpFields";
import { useContactOptions } from "@/components/ProviderContactOptions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FIELD_TYPES, MAX_CONTACT_FIELDS, MAX_FIELD_LABEL } from "@/lib/contact-fields";
import { useLocale, useT } from "@/lib/i18n/client";
import { SAMPLE_FIRST_NAMES, fieldTag, firstNameTag } from "@/lib/merge-tags";
import { OWNER_ROLE } from "@/lib/team-rules";
import { toast } from "@/lib/toast";
import { useHasRole } from "@/lib/use-team-role";

// The account's own contact fields, shared by its newsletters: add one, or delete one (contacts keep their values).
// onCloseAutoFocus: where the focus goes back, as what opened it is outside the dialog. onAdded(field) and
// onDeleted(key): after one is added or deleted, for the editor, which puts one added where its slash was.
export default function DialogContactFields({ isOpen, onOpenChange, onCloseAutoFocus, onAdded, onDeleted }) {
	const t = useT("contacts.dialogContactFields");
	const sampleName = SAMPLE_FIRST_NAMES[useLocale()];
	const { fields } = useContactOptions();
	// The account's fields are shared by its newsletters: a team's admins add them.
	const canAdd = useHasRole("admin");

	return (
		<Dialog open={isOpen} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md" onCloseAutoFocus={onCloseAutoFocus}>
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription className="text-pretty">
						{t("description")}
					</DialogDescription>
					<div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1.5 rounded-lg bg-muted/60 px-3 py-2.5 text-sm">
						<span className="text-xs text-muted-foreground">{t("youWrite")}</span>
						<code className="truncate font-mono text-[13px]">{t("greeting", { name: firstNameTag("") })}</code>
						<span className="text-xs text-muted-foreground">{t("theyGet", { name: sampleName })}</span>
						<span className="truncate">{t("greeting", { name: sampleName })}</span>
					</div>
					<LinkHelpFields className="self-start text-sm" />
				</DialogHeader>

				{fields.length > 0 && (
					<ul className="flex flex-col divide-y divide-border/60 rounded-xl shadow-border">
						{fields.map((field) => (
							<RowField key={field.key} field={field} onDeleted={onDeleted} />
						))}
					</ul>
				)}

				{fields.length < MAX_CONTACT_FIELDS && canAdd && <FormAddField onAdded={onAdded} />}
			</DialogContent>
		</Dialog>
	);
}

function RowField({ field, onDeleted }) {
	const t = useT("contacts.dialogContactFields");
	const [isConfirming, setIsConfirming] = useState(false);
	const [isDeleting, startDeleting] = useTransition();
	// Fields are shared by every newsletter of the account: its owner deletes them.
	const canDelete = useHasRole(OWNER_ROLE);

	function remove() {
		if (!isConfirming) return setIsConfirming(true);
		startDeleting(async () => {
			const result = await deleteContactField(field.key);
			if (result?.error) toast.error(result.error);
			else onDeleted?.(field.key);
			setIsConfirming(false);
		});
	}

	return (
		<li className="flex items-center gap-3 py-2 pr-1.5 pl-3 animate-enter">
			<span className="min-w-0 flex-1">
				<span className="block truncate text-sm font-medium">{field.label}</span>
				<span className="block truncate text-xs text-muted-foreground">{field.type in FIELD_TYPES && t(`types.${field.type}`)}</span>
			</span>
			<ButtonMergeTag tag={fieldTag(field.key)} className="max-w-[65%] shrink-0" />
			{canDelete && (
				<Button
					type="button"
					variant="ghost"
					size={isConfirming ? "sm" : "icon-sm"}
					onClick={remove}
					onBlur={() => setIsConfirming(false)}
					disabled={isDeleting}
					aria-label={isConfirming ? undefined : t("delete", { label: field.label })}
					className="shrink-0 text-muted-foreground hover:text-destructive"
				>
					{isDeleting ? <Loader2 className="animate-spin" /> : isConfirming ? t("confirmDelete") : <Trash2 />}
				</Button>
			)}
		</li>
	);
}

function FormAddField({ onAdded }) {
	const t = useT("contacts.dialogContactFields");
	const [label, setLabel] = useState("");
	const [type, setType] = useState("text");
	const [isAdding, startAdding] = useTransition();

	function add(event) {
		event.preventDefault();
		startAdding(async () => {
			const result = await createContactField({ label, type });
			if (result?.error) return void toast.error(result.error);
			setLabel("");
			onAdded?.(result.field);
		});
	}

	return (
		<form onSubmit={add} className="flex gap-2">
			<Input
				autoFocus
				value={label}
				onChange={(event) => setLabel(event.target.value)}
				placeholder={t("newField")}
				aria-label={t("fieldName")}
				maxLength={MAX_FIELD_LABEL}
				className="min-w-0 flex-1"
			/>
			<Select value={type} onValueChange={setType}>
				<SelectTrigger className="h-9 w-28 shrink-0" aria-label={t("type")}>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{Object.keys(FIELD_TYPES).map((id) => (
						<SelectItem key={id} value={id}>
							{t(`types.${id}`)}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Button type="submit" variant="outline" size="icon" aria-label={t("add")} disabled={!label.trim() || isAdding} className="shrink-0">
				{isAdding ? <Loader2 className="animate-spin" /> : <Plus />}
			</Button>
		</form>
	);
}
