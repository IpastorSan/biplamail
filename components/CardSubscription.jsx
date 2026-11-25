import BadgeStatus from "@/components/BadgeStatus";
import { getAccountStatus, getBlockedPlanEnd } from "@/lib/account-state";
import { isCloud } from "@/lib/config";
import { createLocaleFormat, createT } from "@/lib/i18n/locale";
import { getAccountPlan, getPrice, isOnFreePlan } from "@/lib/plans";

// locale: the page's.
export default function CardSubscription({ account, locale }) {
	const t = createT(locale, "settings.cardSubscription");
	const plan = getAccountPlan(account);
	const status = getAccountStatus(account);
	const details = getPlanDetails(account, locale);
	const warning = status === "blocked" ? describeBlocked(account, locale) : status === "past_due" ? t("pastDue") : null;

	return (
		<div className="flex flex-col gap-3 rounded-2xl bg-card p-5 shadow-border animate-enter sm:p-6">
			<div className="flex flex-wrap items-center gap-2.5">
				<h2 className="text-lg font-semibold tracking-tight">{plan?.name ?? t("noPlan")}</h2>
				<BadgeStatus status={status} />
			</div>
			{details.length > 0 && <p className="text-sm text-muted-foreground tabular-nums">{details.join(" · ")}</p>}
			{warning && <p className="text-sm text-amber-600 dark:text-amber-400">{warning}</p>}
		</div>
	);
}

// The price and the next date, here and on the account page. A free plan has its end date, if it has one, and a
// blocked account's plan isn't billed (lib/billing-pause.js), and ends unless it's unblocked first.
export function getPlanDetails(account, locale) {
	const t = createT(locale, "settings.cardSubscription");
	const { formatDate, formatUsd } = createLocaleFormat(locale);
	const plan = getAccountPlan(account);
	if (isOnFreePlan(account)) {
		return [t("free", { plan: plan.name }), account.comp.until && t("ends", { date: formatDate(account.comp.until) })].filter(Boolean);
	}
	const price = plan && t("price", { price: formatUsd(getPrice(plan, account.interval)), interval: account.interval === "year" ? "year" : "month" });
	const blockedEnd = getBlockedPlanEnd(account.billingPausedAt);
	if (blockedEnd && !(account.cancelAt && new Date(account.cancelAt) < blockedEnd)) {
		return [price, t("notBilled"), t("endsUnlessUnblocked", { date: formatDate(blockedEnd) })].filter(Boolean);
	}
	const nextDate = account.cancelAt
		? t("ends", { date: formatDate(account.cancelAt) })
		: account.currentPeriodEnd && t("renews", { date: formatDate(account.currentPeriodEnd) });
	return [price, nextDate].filter(Boolean);
}

// lib/account-state.js getBlockedMessage in the page's language, as the dashboard says it: the API keeps that one.
export function describeBlocked(account, locale) {
	const t = createT(locale, "settings.cardSubscription");
	const reason = account?.pauseReason?.trim().replace(/\.$/, "");
	return t("blocked", { reason: reason ?? "", hasReason: reason ? "yes" : "no", isCloud: isCloud() ? "yes" : "no" });
}
