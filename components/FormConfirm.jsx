"use client";

import { startTransition, useActionState, useEffect } from "react";
import { Link2Off, Loader2, MailCheck } from "lucide-react";
import { confirmSubscription } from "@/app/confirm/actions";
import CardNotice from "@/components/CardNotice";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

// Confirms once the page's script runs, so a link scanner that only loads the page doesn't. No <form>: posted without
// the script from this page, which sends no referrer, it would come with Origin: null, which Next.js refuses with an
// error, and some scanners post forms that way.
export default function FormConfirm({ token, newsletterName, fromName, fromEmail, archiveUrl }) {
	const [state, confirm, isPending] = useActionState(confirmSubscription.bind(null, token), null);
	const t = useT("reader");

	useEffect(() => {
		startTransition(confirm);
	}, [confirm]);

	if (state?.ok) {
		return (
			<CardNotice icon={MailCheck} tone="success" title={t("confirm.doneTitle")}>
				{t.rich("confirm.doneText", {
					name: newsletterName,
					sender: fromName || fromEmail,
					address: fromName ? fromEmail : "none",
					from: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
				})}
				{archiveUrl && (
					<Button asChild size="lg" variant="outline" className="mt-6 w-full">
						<a href={archiveUrl}>{t("readPastIssues")}</a>
					</Button>
				)}
			</CardNotice>
		);
	}

	if (state?.error) {
		return (
			<CardNotice icon={Link2Off} title={t("linkBroken")}>
				{t("confirm.invalidText")}
			</CardNotice>
		);
	}

	return (
		<CardNotice
			icon={isPending ? Loader2 : MailCheck}
			spin={isPending}
			title={t("confirm.title", { name: newsletterName })}
		>
			{t("confirm.text")}
			<Button size="lg" disabled={isPending} onClick={() => startTransition(confirm)} className="mt-6 w-full">
				{isPending ? t("confirm.pending") : t("confirm.button")}
			</Button>
		</CardNotice>
	);
}
