import LayoutSettingsSection from "@/components/LayoutSettingsSection";
import { getT } from "@/lib/i18n/server";
import { getSettingsPage } from "@/lib/settings-page";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("website") };
}

export default async function WebsitePage() {
	return <LayoutSettingsSection section="website" page={await getSettingsPage({ section: "website" })} />;
}
