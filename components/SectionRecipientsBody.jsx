"use client";

import Link from "next/link";
import { Globe, UserX } from "lucide-react";
import AvatarContact from "@/components/AvatarContact";
import IconEmailOutcome from "@/components/IconEmailOutcome";
import ImageFavicon from "@/components/ImageFavicon";
import { Button } from "@/components/ui/button";
import { RECIPIENT_FILTERS } from "@/lib/campaign-recipient-rules";
import { INTL_LOCALES } from "@/lib/i18n/config";
import { useFormat, useLocale, useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

// The others only show once someone is in them.
const ALWAYS_SHOWN = new Set(["all", "opened", "clicked", "unopened"]);
const OUTCOME_AT = { complained: "complainedAt", bounced: "bouncedAt", clicked: "clickedAt", opened: "openedAt", delivered: "deliveredAt" };

// SectionRecipients' list, with each recipient's gravatarHash and links ({ url, label }) from the server. help: the link to
// its article.
export default function SectionRecipientsBody({ campaignId, filter, counts, recipients, hasMore, shown, step, timeZone, help }) {
	const t = useT("compose.sectionRecipients");
	const { formatNumber } = useFormat();
	const filters = RECIPIENT_FILTERS.filter((key) => ALWAYS_SHOWN.has(key) || counts[key] > 0 || key === filter);

	function hrefFor(key, count = step) {
		const params = new URLSearchParams({ ...(key !== "all" && { recipients: key }), ...(count > step && { shown: String(count) }) });
		return params.size ? `/campaigns/${campaignId}?${params}` : `/campaigns/${campaignId}`;
	}

	return (
		<section id="recipients" aria-label={t("recipients")} className="flex flex-col gap-2">
			<div className="overflow-hidden rounded-xl bg-card shadow-border">
				<div className="p-4 sm:px-5">
					<nav aria-label={t("toShow")} className="-m-1 flex gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]">
						{filters.map((key) => (
							<Link
								key={key}
								href={hrefFor(key)}
								scroll={false}
								aria-current={key === filter ? "page" : undefined}
								className={cn(
									"inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm whitespace-nowrap shadow-border outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
									key === filter ? "bg-muted/60 font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
								)}
							>
								{t(`filters.${key}`)}
								<span className="text-xs font-normal text-muted-foreground tabular-nums">{formatNumber(counts[key])}</span>
							</Link>
						))}
					</nav>
				</div>
				{recipients.length > 0 ? (
					<ul className="divide-y divide-border/60 border-t border-border/60">
						{recipients.map((recipient, index) => (
							<RowRecipient key={recipient.contactId ?? `deleted-${index}`} recipient={recipient} timeZone={timeZone} />
						))}
					</ul>
				) : (
					<p className="border-t border-border/60 px-4 py-8 text-center text-sm text-muted-foreground">{t("noOne")}</p>
				)}
				{hasMore && (
					<div className="border-t border-border/60 p-2">
						<Button asChild variant="ghost" className="w-full text-muted-foreground">
							<Link href={hrefFor(filter, shown + step)} scroll={false}>
								{t("showMore")}
							</Link>
						</Button>
					</div>
				)}
			</div>
			<p className="px-1 text-xs text-pretty text-muted-foreground">
				{t("estimate")} {help}
			</p>
		</section>
	);
}

// A person, what the email came to and when, the links they clicked, and whether they unsubscribed through it.
function RowRecipient({ recipient, timeZone }) {
	const t = useT("compose.sectionRecipients");
	const tc = useT("common");
	const { formatDateTime } = useFormat();
	const intlLocale = INTL_LOCALES[useLocale()];
	const at = recipient[OUTCOME_AT[recipient.outcome]] ?? recipient.sentAt;

	return (
		<li className="relative flex items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/40 sm:px-5">
			{recipient.email ? (
				<AvatarContact email={recipient.email} gravatarHash={recipient.gravatarHash} size={28} />
			) : (
				<span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
					<UserX className="size-3.5" />
				</span>
			)}
			<div className="flex min-w-0 flex-1 flex-col gap-0.5">
				{recipient.contactId ? (
					<Link href={`/contacts/${recipient.contactId}`} className="truncate text-sm font-medium after:absolute after:inset-0">
						{recipient.firstName ?? recipient.email}
					</Link>
				) : (
					<span className="text-sm text-muted-foreground">{t("deleted")}</span>
				)}
				{recipient.firstName && recipient.email && <span className="truncate text-xs text-muted-foreground">{recipient.email}</span>}
				{recipient.links.length > 0 && (
					<ul className="relative z-10 mt-1 flex flex-col gap-1">
						{recipient.links.map(({ url, label }) => (
							<li key={url} className="flex min-w-0">
								<a
									href={url}
									target="_blank"
									rel="noopener noreferrer nofollow"
									title={url}
									className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground"
								>
									{hostOf(url) ? <ImageFavicon domain={hostOf(url)} size={14} /> : <Globe className="size-3.5 shrink-0" />}
									<span className="truncate">{label}</span>
								</a>
							</li>
						))}
					</ul>
				)}
			</div>
			<div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
				<span className="flex items-center gap-2 text-sm">
					<IconEmailOutcome outcome={recipient.outcome} className="size-5" />
					{tc(`emailOutcome.${recipient.outcome}`)}
				</span>
				{at && (
					<time
						dateTime={new Date(at).toISOString()}
						title={formatDateTime(at, timeZone)}
						className="text-xs text-muted-foreground tabular-nums"
					>
						{formatMoment(at, timeZone, intlLocale)}
					</time>
				)}
				{recipient.unsubscribedAt && <span className="text-xs font-medium text-red-600 dark:text-red-400">{t("unsubscribed")}</span>}
			</div>
		</li>
	);
}

// "Oct 7, 4:12 PM"
function formatMoment(value, timeZone, intlLocale) {
	return new Date(value).toLocaleString(intlLocale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone });
}

function hostOf(url) {
	try {
		return new URL(url).hostname;
	} catch {
		return null;
	}
}
