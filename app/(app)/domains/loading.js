import HeaderPage from "@/components/HeaderPage";
import SkeletonDomains from "@/components/SkeletonDomains";
import { getT } from "@/lib/i18n/server";

export default async function Loading() {
	const t = await getT("settings.domains");
	return (
		<>
			<HeaderPage title={t("title")} />
			<SkeletonDomains />
		</>
	);
}
