import HeaderPage from "@/components/HeaderPage";
import SkeletonCampaigns from "@/components/SkeletonCampaigns";
import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";

export default async function Loading() {
	const t = await getT("campaigns.campaignsPage");
	return (
		<>
			<HeaderPage title={t("title")}>
				<Skeleton className="h-9 w-32 rounded-lg" />
			</HeaderPage>
			<SkeletonCampaigns rows={10} hasActions />
		</>
	);
}
