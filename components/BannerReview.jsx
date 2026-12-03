import { Hourglass } from "lucide-react";
import LinkHelp from "@/components/LinkHelp";
import { getT } from "@/lib/i18n/server";

// Across the top of every dashboard page while Biplamail Cloud reviews a new account (lib/account-review.js): its
// campaigns wait, and everything else works.
export default async function BannerReview() {
	const t = await getT("editor.bannerReview");

	return (
		<div
			data-plan-bar
			data-review-bar
			role="status"
			className="sticky top-0 z-40 flex h-(--plan-bar-height) items-center justify-center gap-3 bg-foreground px-3 text-background sm:gap-4 sm:px-4"
		>
			<Hourglass aria-hidden className="size-4 shrink-0" />
			<p className="line-clamp-2 min-w-0 text-[13px] leading-snug font-medium text-pretty md:truncate md:text-sm">
				{t("title")}
				<span className="hidden font-normal text-background/60 lg:inline">{t("detail")}</span>
			</p>
			<LinkHelp article="plans" section="review" className="shrink-0 text-[13px] text-background decoration-background/40 hover:decoration-background" />
		</div>
	);
}
