import { cookies } from "next/headers";
import { Suspense } from "react";
import BannerBlocked from "@/components/BannerBlocked";
import BannerPlan from "@/components/BannerPlan";
import BannerReview from "@/components/BannerReview";
import ButtonNotifications from "@/components/ButtonNotifications";
import MenuUser from "@/components/MenuUser";
import NavMobile from "@/components/NavMobile";
import NavNewsletter from "@/components/NavNewsletter";
import NavSidebar from "@/components/NavSidebar";
import PanelGetStarted from "@/components/PanelGetStarted";
import PanelInboxCheck from "@/components/PanelInboxCheck";
import ProviderNotifications from "@/components/ProviderNotifications";
import ProviderPaywall from "@/components/ProviderPaywall";
import ProviderTeamRole from "@/components/ProviderTeamRole";
import { Skeleton } from "@/components/ui/skeleton";
import { MenuItems, SiteAnalytics, SupportChat, WhatsNew } from "@/components/SiteExtensions";
import { isInReview, isRejected } from "@/lib/account-review-rules";
import { getSendingStatus, hasActiveSubscription, isBlocked } from "@/lib/account-state";
import { translateMessage } from "@/lib/error-words";
import { getT } from "@/lib/i18n/server";
import { runAction } from "@/lib/actions/run-action";
import { isCloud } from "@/lib/config";
import { gravatarHash } from "@/lib/gravatar";
import { getRecommendedPlanId } from "@/lib/onboarding";
import { PLANS } from "@/lib/plans";
import { getPricing } from "@/lib/pricing";
import { SIDEBAR_COLLAPSED, SIDEBAR_COOKIE } from "@/lib/sidebar";
import { siteExtensions } from "@/lib/site-extensions";
import { findPlansOnSale } from "@/lib/stripe";
import { OWNER_ROLE } from "@/lib/team-rules";

// account: the one the open newsletter belongs to; ownAccount: the user's, whose notifications the bell shows. role: the
// user's on the open newsletter. On a newsletter shared with them, what's the owner's to see or decide (the plan, a
// block, the setup panels, what's new) stays out.
export default async function LayoutDashboard({ user, account, ownAccount = account, role = OWNER_ROLE, isAdmin, children }) {
	const isTeam = role !== OWNER_ROLE;
	// The team never sees plans: the owner picks them. Only an account without a plan sees them here, in the paywall and
	// the banner, so only then is Stripe read. The bell's first page is the one its server action answers; one that fails
	// leaves it empty until its next look.
	const hasPlan = isTeam || hasActiveSubscription(account);
	const [plans, notifications] = await Promise.all([
		hasPlan ? PLANS : findPlansOnSale(),
		runAction("list_notifications", { account: ownAccount, user, via: "dashboard" }).catch(() => null),
	]);
	const isSidebarCollapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === SIDEBAR_COLLAPSED;
	const menu = (
		<MenuUser
			name={user.name}
			email={user.email}
			image={user.image}
			gravatarHash={gravatarHash(user.email)}
			status={await translateSendingStatus(getSendingStatus(isTeam ? ownAccount : account))}
			hasBilling={isCloud()}
			items={isCloud() && MenuItems ? <MenuItems /> : null}
		/>
	);

	return (
		<ProviderPaywall hasPlan={hasPlan} pricing={getPricing(getRecommendedPlanId(account, plans), plans)}>
			<ProviderTeamRole role={role}>
				<ProviderNotifications initial={notifications} supportChatPath={siteExtensions.supportChatPath}>
					{!isTeam && <BannerAccount account={account} hasPlan={hasPlan} plans={plans} />}
					<div className="flex min-h-[calc(100dvh-var(--plan-bar-height))] flex-col md:flex-row">
						<NavSidebar
							isCollapsed={isSidebarCollapsed}
							isAdmin={isAdmin}
							role={role}
							switcher={
								<Suspense fallback={<Skeleton className="h-11 rounded-xl" />}>
									<NavNewsletter />
								</Suspense>
							}
							notifications={<ButtonNotifications variant="sidebar" />}
							footer={menu}
						/>
						<NavMobile
							isAdmin={isAdmin}
							role={role}
							switcher={
								<Suspense fallback={<Skeleton className="h-8 w-32 rounded-lg" />}>
									<NavNewsletter isCompact />
								</Suspense>
							}
							notifications={<ButtonNotifications variant="header" />}
							footer={menu}
						/>
						<main className="min-w-0 flex-1">
							{/* The campaign editor takes the whole width: its top bar runs across it, and it centers its own column. */}
							<div className="mx-auto w-full max-w-6xl px-4 py-6 has-[[data-campaign-steps]]:max-w-none md:px-10 md:py-10">{children}</div>
						</main>
					</div>
				</ProviderNotifications>
			</ProviderTeamRole>
			{!isTeam && (
				<>
					<Suspense fallback={null}>
						<PanelGetStarted account={account} />
					</Suspense>
					<Suspense fallback={null}>
						<PanelInboxCheck account={account} />
					</Suspense>
					{WhatsNew && (
						<Suspense fallback={null}>
							<WhatsNew account={account} />
						</Suspense>
					)}
				</>
			)}
			{SupportChat && (
				<Suspense fallback={null}>
					<SupportChat user={user} account={ownAccount} />
				</Suspense>
			)}
			{SiteAnalytics && <SiteAnalytics />}
		</ProviderPaywall>
	);
}

// getSendingStatus in the dashboard's language: a block's reason, written by an admin, stays as it is.
async function translateSendingStatus({ limit, ...status }) {
	const [t, tErrors] = await Promise.all([getT("shell.menuUser.status"), getT("errors")]);
	const hints = {
		blocked: () => translateMessage(tErrors, status.hint),
		rejected: () => t("rejectedHint"),
		noPlan: () => t("noPlanHint"),
		off: () => t("offHint"),
		inReview: () => t("inReviewHint"),
		probation: () => t("probationHint", { limit }),
	};
	return { ...status, label: t(status.id), hint: hints[status.id]?.() ?? null };
}

// Across the top while the account can't send as it should: blocked or rejected by the account review, without a plan,
// or still in the review (lib/account-review.js).
function BannerAccount({ account, hasPlan, plans }) {
	if (isBlocked(account) || isRejected(account)) return <BannerBlocked account={account} />;
	if (isCloud() && !hasPlan) return <BannerPlan account={account} plans={plans} />;
	return isInReview(account) ? <BannerReview /> : null;
}
