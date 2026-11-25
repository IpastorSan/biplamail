"use client";

import Link from "next/link";
import NoticeWarmup from "@/components/NoticeWarmup";
import { getFirstSendSteps } from "@/lib/first-send";
import { useFormat, useLocale, useT } from "@/lib/i18n/client";
import { createWarmupStatus } from "@/lib/warmup-status";

// In the send step and the send-more dialog, only when a send won't go out at once, a section for each reason: the steps
// its contacts who never got an email go in (lib/first-send.js), and the Gmail readers a new domain sends the next day
// (lib/send-spread.js), with a way to skip that from a domain of their own. gmailShare: the audience's share of Gmail
// addresses. Self-hosted servers have no pace (null): only the steps.
export default function NoticePace({ pace, emails, newContacts = 0, gmailShare = 0, isSharedSender = false }) {
	const t = useT("shell.noticePace");
	const tWarmup = useT("settings.warmup");
	const locale = useLocale();
	const format = useFormat();
	const { formatNumber } = format;
	const { GMAIL_WHY, STEPS_WHY, getGmailTrack, getStepItems } = createWarmupStatus(tWarmup, format);
	const sender = pace?.sender ?? null;
	const neverMailed = Math.min(newContacts, emails);
	const steps = getFirstSendSteps(neverMailed);
	const gmail = getGmailTrack(sender, Math.round(emails * gmailShare));
	if (!steps && !gmail) return null;

	return (
		<NoticeWarmup
			locale={locale}
			sections={[
				steps && {
					title: t("steps", { count: neverMailed, contacts: formatNumber(neverMailed), steps: steps.length }),
					steps: getStepItems(steps),
					why: STEPS_WHY,
					help: { article: "sending", section: "first-send" },
				},
				gmail && {
					title: sender.isGradual ? t("gmailSlower") : t("gmailTomorrow"),
					tracks: [gmail],
					why: isSharedSender ? (
						<>
							{GMAIL_WHY}{" "}
							{t.rich("gmailSkip", {
								link: (chunks) => (
									<Link
										href="/domains"
										className="font-medium whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
									>
										{chunks}
									</Link>
								),
							})}
						</>
					) : (
						GMAIL_WHY
					),
					help: { article: "warm-up", section: sender.isGradual ? "gmail" : "new-domain" },
				},
			]}
		/>
	);
}
