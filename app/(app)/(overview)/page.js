import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { ChevronRight, Newspaper, Plus } from "lucide-react";
import BannerUsage from "@/components/BannerUsage";
import ButtonPeriod from "@/components/ButtonPeriod";
import CardUsage from "@/components/CardUsage";
import ChartSends from "@/components/ChartSends";
import ChartSubscribers from "@/components/ChartSubscribers";
import CookieTimezone from "@/components/CookieTimezone";
import HeaderPage from "@/components/HeaderPage";
import ListLegend from "@/components/ListLegend";
import ListStats from "@/components/ListStats";
import NoticeOwnDomain from "@/components/NoticeOwnDomain";
import SkeletonCampaigns from "@/components/SkeletonCampaigns";
import { SkeletonSends, SkeletonStats, SkeletonSubscribers } from "@/components/SkeletonOverview";
import StateEmpty from "@/components/StateEmpty";
import TableCampaigns from "@/components/TableCampaigns";
import { Button } from "@/components/ui/button";
import { hasActiveSubscription } from "@/lib/account-state";
import { listNewsletterCampaigns } from "@/lib/campaign-queries";
import { getSharedDomain } from "@/lib/config";
import { INTL_LOCALES } from "@/lib/i18n/config";
import { createLocaleFormat, createT } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
import { ADD_NEWSLETTER_PATH } from "@/lib/newsletters";
import { getEmailStats, getSends, getSubscriberHistory } from "@/lib/overview-data";
import { buildSendBars, getBarUnit, getPeriodPoints, readPeriod } from "@/lib/overview-series";
import { describePeriod } from "@/lib/period-text";
import { getAccountPlan } from "@/lib/plans";
import { getSelectedNewsletter, openNewsletter } from "@/lib/selected-newsletter";
import { findAccountDomains } from "@/lib/sender";
import { getOwnDomainNudge, isOwnDomainNudgeShown } from "@/lib/sender-rules";
import { OWNER_ROLE } from "@/lib/team-rules";
import { TIME_ZONE_COOKIE, resolveTimeZone, timeZoneLabel, toDateKey } from "@/lib/time-zone";
import { getUsage, hasWelcomeEmailsOn } from "@/lib/usage";
import { cn } from "@/lib/utils";

// The open newsletter's numbers, then the plan its account's newsletters share. The page waits for the
// newsletter; every section then loads on its own behind a skeleton of its size. The header's button picks the
// period of the numbers and both charts (?days=, or ?from= and ?to=), which their Suspense keys leave out: another
// period replaces them in place, without skeletons.
export default async function OverviewPage({ searchParams }) {
	const [view, params, cookieStore, locale] = await Promise.all([getSelectedNewsletter(), searchParams, cookies(), getLocale()]);
	const t = createT(locale, "settings.overview");
	openNewsletter(view, params.newsletter, "/");
	const { account, selected } = view;
	// The plan and the sender's domain are the owner's: a team member sees the newsletter's numbers.
	const isOwner = view.role === OWNER_ROLE;
	const usage = await getUsage(account);
	const timeZone = resolveTimeZone(cookieStore.get(TIME_ZONE_COOKIE)?.value);
	const now = new Date();
	const todayKey = toDateKey(now, timeZone);
	const period = readPeriod(params, todayKey);
	const words = describePeriod(period, createT(locale, "settings.period"), INTL_LOCALES[locale]);
	const points = getPeriodPoints(period, { timeZone, now });
	const fades = "transition-opacity duration-200 group-has-[[data-pending]]/overview:opacity-60";
	const selectedId = selected?._id.toString();
	const accountId = account._id;
	const hasPlan = isOwner && hasActiveSubscription(account);
	const isWelcomePaused = usage.welcomeEmailsPaused && (await hasWelcomeEmailsOn(accountId));
	// With a plan only: until then there's no shared address, and adding a domain waits for one.
	const domainNudge =
		selected && hasPlan
			? getOwnDomainNudge({ fromEmail: selected.fromEmail, domains: await findAccountDomains(accountId), sharedDomain: getSharedDomain() })
			: null;

	return (
		<div className="group/overview">
			<Suspense fallback={null}>
				<CookieTimezone />
			</Suspense>
			{hasPlan && <BannerUsage usage={usage} isWelcomePaused={isWelcomePaused} locale={locale} />}
			<HeaderPage title={t("title")}>{selected && <ButtonPeriod period={period} todayKey={todayKey} />}</HeaderPage>

			<div className="flex flex-col gap-8">
				{isOwnDomainNudgeShown(domainNudge, selected) && (
					<NoticeOwnDomain
						variant="card"
						nudge={domainNudge}
						newsletter={{ _id: selectedId, name: selected.name }}
						stagger={1}
					/>
				)}
				{selected ? (
					<>
						<Section aria-label={words.label} stagger={1}>
							<div className={cn("overflow-hidden rounded-2xl bg-card shadow-border", fades)}>
								<Suspense key={`stats-${selectedId}`} fallback={<SkeletonStats />}>
									<StatsEmail accountId={accountId} newsletterId={selected._id} timeZone={timeZone} period={period} span={words.span} locale={locale} />
								</Suspense>
								<div className="border-t border-border/60">
									<Suspense key={`subscribers-${selectedId}`} fallback={<SkeletonSubscribers />}>
										<CardSubscribers accountId={accountId} newsletterId={selected._id} timeZone={timeZone} words={words} points={points} locale={locale} />
									</Suspense>
								</div>
							</div>
						</Section>

						<Section aria-label={t("emailsSent")} stagger={2}>
							<div className={fades}>
								<Suspense key={`sends-${selectedId}`} fallback={<SkeletonSends />}>
									<CardSends accountId={accountId} newsletterId={selected._id} timeZone={timeZone} period={period} words={words} points={points} locale={locale} />
								</Suspense>
							</div>
						</Section>

						<Section title={t("campaigns")} href="/campaigns" stagger={3}>
							<Suspense key={`campaigns-${selectedId}`} fallback={<SkeletonCampaigns rows={5} />}>
								<TableRecentCampaigns account={account} newsletter={selected} t={t} />
							</Suspense>
						</Section>
					</>
				) : (
					<StateEmpty icon={Newspaper} title={t("noNewsletters")}>
						<Button asChild variant="outline" size="sm">
							<Link href={ADD_NEWSLETTER_PATH}>
								<Plus data-icon="inline-start" />
								{t("addNewsletter")}
							</Link>
						</Button>
					</StateEmpty>
				)}

				{hasPlan && usage.emailsLimit !== null && (
					<Section title={getAccountPlan(account) ? t("plan", { plan: getAccountPlan(account).name }) : t("yourPlan")} href="/billing" stagger={4}>
						<CardUsage usage={usage} isShared={view.ownCount > 1} locale={locale} />
					</Section>
				)}
			</div>
		</div>
	);
}

async function StatsEmail({ accountId, newsletterId, timeZone, period, span, locale }) {
	const stats = await getEmailStats({ accountId, newsletterId, timeZone, days: period.days, from: period.from, to: period.to });
	return (
		<div className="animate-fade-in">
			<ListStats current={stats.current} previous={stats.previous} span={span} locale={locale} />
		</div>
	);
}

async function CardSubscribers({ accountId, newsletterId, timeZone, words, points, locale }) {
	const history = await getSubscriberHistory({ accountId, newsletterId, timeZone, points });
	const t = createT(locale, "settings.overview");
	const { formatNumber, formatSigned } = createLocaleFormat(locale);

	return (
		<div className="flex flex-col gap-6 p-5 animate-fade-in sm:p-6">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="flex flex-col gap-1">
					<h2 className="text-sm font-medium text-muted-foreground">{t("subscribers")}</h2>
					<p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<span className="text-4xl font-semibold tracking-tight tabular-nums">
							{formatNumber(history.total)}
						</span>
						<span className={cn("text-sm font-medium tabular-nums", growthTone(history.growth))}>
							{t("growthIn", { growth: formatSigned(history.growth), span: words.span })}
						</span>
					</p>
				</div>
				<ListLegend
					items={[
						{ swatch: "line", label: words.label, value: formatSigned(history.growth) },
						{ swatch: "dashed", label: t("previous", { span: words.span }), value: formatSigned(history.previousGrowth) },
					]}
				/>
			</div>
			<ChartSubscribers current={history.current} previous={history.previous} locale={locale} />
		</div>
	);
}

async function CardSends({ accountId, newsletterId, timeZone, period, words, points, locale }) {
	const counts = await getSends({ accountId, newsletterId, timeZone, points });
	const t = createT(locale, "settings.overview");
	const { formatNumber } = createLocaleFormat(locale);
	const unit = getBarUnit(points);
	const sent = counts.current.reduce((total, count) => total + count, 0);
	const previousSent = counts.previous.reduce((total, count) => total + count, 0);

	return (
		<div className="flex flex-col gap-6 rounded-2xl bg-card p-5 shadow-border animate-fade-in sm:p-6">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="flex flex-col gap-1">
					<h2 className="text-sm font-medium text-muted-foreground">{t("sentPer", { unit })}</h2>
					<p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<span className="text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(sent)}</span>
						<span className="text-sm text-muted-foreground tabular-nums">
							{t("inPrevious", { count: formatNumber(previousSent), span: words.span })}
						</span>
					</p>
				</div>
				<ListLegend
					items={[
						{ swatch: "bar", label: words.label },
						{ swatch: "ghost", label: t("previous", { span: words.span }) },
						{ label: timeZoneLabel(timeZone) },
					]}
				/>
			</div>
			<ChartSends bars={buildSendBars(points, counts)} unit={unit} isLive={!period.from} locale={locale} />
		</div>
	);
}

async function TableRecentCampaigns({ account, newsletter, t }) {
	const campaigns = await listNewsletterCampaigns(account, newsletter._id, 5);
	if (campaigns.length === 0) {
		return (
			<p className="rounded-xl px-4 py-6 text-center text-sm text-muted-foreground shadow-border animate-fade-in">
				{t("noCampaigns")}
			</p>
		);
	}

	return (
		<div className="animate-fade-in">
			<TableCampaigns campaigns={campaigns} newsletter={newsletter} />
		</div>
	);
}

function Section({ title, href, stagger, children, ...props }) {
	return (
		<section style={{ "--stagger": stagger }} className="flex flex-col gap-3 animate-enter" {...props}>
			{title && <SectionTitle href={href}>{title}</SectionTitle>}
			{children}
		</section>
	);
}

function SectionTitle({ href, children }) {
	if (!href) return <h2 className="text-sm font-medium text-muted-foreground">{children}</h2>;
	return (
		<h2 className="text-sm font-medium text-muted-foreground">
			<Link href={href} className="group inline-flex items-center gap-1 transition-colors hover:text-foreground">
				{children}
				<ChevronRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
			</Link>
		</h2>
	);
}

function growthTone(value) {
	if (value > 0) return "text-emerald-600 dark:text-emerald-400";
	if (value < 0) return "text-red-600 dark:text-red-400";
	return "text-muted-foreground";
}
