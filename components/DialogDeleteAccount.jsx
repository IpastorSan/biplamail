"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { deleteAccount, sendDeletionCode } from "@/app/(account)/account/actions";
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
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";

const CODE_PATTERN = /^\d{6}$/;

export default function DialogDeleteAccount({ email, graceDays, isDisabled }) {
	const t = useT("settings.dialogDeleteAccount");
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button type="button" variant="destructive" disabled={isDisabled}>
					{t("delete")}
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<StepsDelete email={email} graceDays={graceDays} />
			</DialogContent>
		</Dialog>
	);
}

// Inside the dialog's content, which unmounts on close: each opening starts from the first step.
function StepsDelete({ email, graceDays }) {
	const t = useT("settings.dialogDeleteAccount");
	const tCommon = useT("common");
	const [isCodeSent, setIsCodeSent] = useState(false);
	const [isSending, startSending] = useTransition();
	const [state, action, isDeleting] = useActionState(deleteAccount, null);
	const [code, setCode] = useState("");
	const [typedEmail, setTypedEmail] = useState("");
	const isConfirmed = CODE_PATTERN.test(code.replace(/\s/g, "")) && typedEmail.trim().toLowerCase() === email.toLowerCase();

	function sendCode() {
		startSending(async () => {
			const result = await sendDeletionCode();
			if (result?.error) return void toast.error(result.error);
			if (isCodeSent) toast.success(t("codeSent", { email }));
			setIsCodeSent(true);
		});
	}

	if (!isCodeSent) {
		return (
			<>
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription>
						{t("description")}
					</DialogDescription>
				</DialogHeader>
				<p className="text-sm text-pretty text-muted-foreground">
					{t("grace", { days: graceDays })}
				</p>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">{tCommon("cancel")}</Button>
					</DialogClose>
					<Button onClick={sendCode} disabled={isSending} className="min-w-32">
						{isSending ? <Loader2 className="animate-spin" /> : t("emailCode")}
					</Button>
				</DialogFooter>
			</>
		);
	}

	return (
		<form action={action} className="grid gap-4">
			<DialogHeader>
				<DialogTitle>{t("confirmTitle")}</DialogTitle>
				<DialogDescription>
					{t.rich("confirmDescription", { email, strong: (chunks) => <span className="font-medium text-foreground">{chunks}</span> })}
				</DialogDescription>
			</DialogHeader>
			<div className="grid gap-2">
				<Label htmlFor="deletion-code">{t("code")}</Label>
				<Input
					id="deletion-code"
					name="code"
					value={code}
					onChange={(event) => setCode(event.target.value)}
					inputMode="numeric"
					autoComplete="one-time-code"
					placeholder="000000"
					maxLength={10}
					required
					autoFocus
					className="h-11 text-center font-mono text-lg tracking-[0.4em] tabular-nums"
				/>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="deletion-email">{t("email")}</Label>
				<Input
					id="deletion-email"
					name="email"
					type="email"
					value={typedEmail}
					onChange={(event) => setTypedEmail(event.target.value)}
					placeholder={email}
					autoComplete="off"
					spellCheck={false}
					required
				/>
			</div>
			{state?.error && (
				<p role="alert" className="text-sm text-pretty text-destructive">
					{state.error}
				</p>
			)}
			<DialogFooter className="sm:items-center">
				<button
					type="button"
					onClick={sendCode}
					disabled={isSending}
					className="text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground disabled:opacity-50 sm:mr-auto"
				>
					{isSending ? t("sending") : t("newCode")}
				</button>
				<DialogClose asChild>
					<Button type="button" variant="outline">
						{tCommon("cancel")}
					</Button>
				</DialogClose>
				<Button type="submit" variant="destructive" disabled={!isConfirmed || isDeleting} className="min-w-32">
					{isDeleting ? <Loader2 className="animate-spin" /> : t("delete")}
				</Button>
			</DialogFooter>
		</form>
	);
}
