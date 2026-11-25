import { Ban, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";
import { siteExtensions } from "@/lib/site-extensions";

// Across the top of every dashboard page while the account is blocked (lib/account-blocks.js), instead of
// BannerPlan: why, and who unblocks it.
export default async function BannerBlocked({ account }) {
	const t = await getT("editor.bannerBlocked");
	const reason = account.pauseReason?.trim().replace(/\.$/, "");
	const { supportChatPath } = siteExtensions;

	return (
		<div
			data-plan-bar
			data-blocked-bar
			role="status"
			className="sticky top-0 z-40 flex h-(--plan-bar-height) items-center justify-center gap-3 bg-red-600 px-3 text-white sm:gap-4 sm:px-4 dark:bg-red-700"
		>
			<Ban aria-hidden className="size-4 shrink-0" />
			<p className="line-clamp-2 min-w-0 text-[13px] leading-snug font-medium text-pretty md:truncate md:text-sm" title={reason}>
				{reason ? t("titleWithReason", { reason }) : t("title")}
				<span className="hidden font-normal text-white/75 xl:inline">
					{account.billingPausedAt ? t("nothingSentOrBilled") : t("nothingSent")}
				</span>
			</p>
			{supportChatPath ? (
				<Button asChild size="sm" variant="secondary" className="shrink-0">
					<a href={supportChatPath}>
						<MessageCircle data-icon="inline-start" />
						{t("chat")}
					</a>
				</Button>
			) : (
				<span className="hidden shrink-0 text-[13px] text-white/75 sm:inline">{t("adminCanUnblock")}</span>
			)}
		</div>
	);
}
