import LayoutSettingsSection from "@/components/LayoutSettingsSection";
import { getT } from "@/lib/i18n/server";
import { getSettingsPage } from "@/lib/settings-page";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("cleanup") };
}

export default async function CleanupPage() {
	return <LayoutSettingsSection section="cleanup" page={await getSettingsPage({ section: "cleanup" })} />;
}
