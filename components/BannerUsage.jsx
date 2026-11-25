import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createLocaleFormat, createT } from "@/lib/i18n/locale";

// Shown near or over a plan limit: campaign sends stop at the limit, and so do welcome emails; signups don't.
// isWelcomePaused: the month's emails are used up while a newsletter has its welcome email on. locale: the page's.
export default function BannerUsage({ usage, isWelcomePaused = false, locale }) {
	const t = createT(locale, "settings.bannerUsage");
	const message = getMessage(usage, isWelcomePaused, locale, t);
	if (!message) return null;

	return (
		<div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-4 py-3 text-sm animate-enter">
			<p className="flex min-w-0 flex-1 basis-64 items-center gap-2.5">
				<TriangleAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
				<span className="text-pretty">{message}</span>
			</p>
			<Button asChild size="sm">
				<Link href="/billing">{t("upgrade")}</Link>
			</Button>
		</div>
	);
}

// What the owner reads once welcome emails stop, in the page's language. Their alert says it in theirs (lib/sending.js).
export function describeWelcomePause({ emailsLimit, periodEnd }, locale) {
	const t = createT(locale, "settings.welcomePause");
	const { formatDate, formatNumber } = createLocaleFormat(locale);
	const resetsOn = formatDate(periodEnd);
	return {
		title: t("title", { limit: formatNumber(emailsLimit) }),
		detail: resetsOn ? t("detailOn", { date: resetsOn }) : t("detail"),
	};
}

function getMessage(usage, isWelcomePaused, locale, t) {
	const { emailsSent, emailsLimit, subscribers, subscribersLimit } = usage;
	const { formatNumber } = createLocaleFormat(locale);
	if (emailsLimit === null) return null;
	if (isWelcomePaused) {
		const { title, detail } = describeWelcomePause(usage, locale);
		return (
			<>
				<span className="font-medium">{title}.</span> {detail} {t("campaignsToo")}
			</>
		);
	}
	if (subscribers > subscribersLimit) {
		return t("overSubscribers", { subscribers: formatNumber(subscribers), limit: formatNumber(subscribersLimit) });
	}
	if (emailsSent >= emailsLimit) return t("emailsUsed");
	if (emailsSent >= emailsLimit * 0.9) return t("nearLimit", { sent: formatNumber(emailsSent), limit: formatNumber(emailsLimit) });
	return null;
}
