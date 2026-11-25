import HeaderPage from "@/components/HeaderPage";
import SkeletonContacts from "@/components/SkeletonContacts";
import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n/server";

export default async function Loading() {
	const t = await getT("contacts.page");
	return (
		<>
			<HeaderPage title={t("title")}>
				<Skeleton className="h-9 w-24 rounded-lg" />
			</HeaderPage>
			<SkeletonContacts />
		</>
	);
}
