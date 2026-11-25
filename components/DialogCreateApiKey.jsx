"use client";

import { useActionState, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { createApiKey } from "@/app/(app)/api-keys/actions";
import ButtonCopy from "@/components/ButtonCopy";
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
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n/client";

export default function DialogCreateApiKey() {
	const t = useT("settings.dialogCreateApiKey");
	const [isOpen, setIsOpen] = useState(false);
	const [formKey, setFormKey] = useState(0);

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => {
				setIsOpen(open);
				if (!open) setFormKey((key) => key + 1);
			}}
		>
			<DialogTrigger asChild>
				<Button>
					<Plus data-icon="inline-start" />
					{t("new")}
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<FormApiKey key={formKey} />
			</DialogContent>
		</Dialog>
	);
}

function FormApiKey() {
	const t = useT("settings.dialogCreateApiKey");
	const tCommon = useT("common");
	const [state, action, isPending] = useActionState(createApiKey, null);

	if (state?.key) {
		return (
			<>
				<DialogHeader>
					<DialogTitle>{t("copyTitle")}</DialogTitle>
					<DialogDescription>
						{state.level === "signups" ? t("shownOnceSignups") : t("shownOnce")}
					</DialogDescription>
				</DialogHeader>
				<div className="flex items-center gap-1 rounded-lg bg-muted py-1 pr-1 pl-3">
					<code className="min-w-0 flex-1 truncate font-mono text-[13px]">{state.key}</code>
					<ButtonCopy value={state.key} label={t("copyKey")} />
				</div>
				<DialogFooter>
					<DialogClose asChild>
						<Button>{tCommon("done")}</Button>
					</DialogClose>
				</DialogFooter>
			</>
		);
	}

	return (
		<form action={action} className="flex flex-col gap-4">
			<DialogHeader>
				<DialogTitle>{t("title")}</DialogTitle>
				<DialogDescription>{t("description")}</DialogDescription>
			</DialogHeader>
			<Input name="name" placeholder={t("namePlaceholder")} required autoFocus maxLength={60} />
			<fieldset className="grid gap-2">
				<legend className="sr-only">{t("access")}</legend>
				{LEVELS.map((value) => (
					<label
						key={value}
						className="flex items-start gap-3 rounded-lg p-3 shadow-border transition-[box-shadow,background-color] duration-150 hover:shadow-border-hover has-checked:bg-muted/60 has-checked:shadow-border-hover"
					>
						<input
							type="radio"
							name="level"
							value={value}
							defaultChecked={value === "full"}
							className="mt-0.5 size-4 shrink-0 accent-foreground"
						/>
						<span className="flex flex-col gap-0.5">
							<span className="text-sm font-medium">{t(`levels.${value}.label`)}</span>
							<span className="text-xs text-pretty text-muted-foreground">{t(`levels.${value}.description`)}</span>
						</span>
					</label>
				))}
			</fieldset>
			{state?.error && <p className="text-sm text-destructive">{state.error}</p>}
			<DialogFooter>
				<Button type="submit" disabled={isPending} className="min-w-20">
					{isPending ? <Loader2 className="animate-spin" /> : t("create")}
				</Button>
			</DialogFooter>
		</form>
	);
}

const LEVELS = ["full", "signups"];
