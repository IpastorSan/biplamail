import LayoutSettingsSection from "@/components/LayoutSettingsSection";
import { getT } from "@/lib/i18n/server";
import { getSettingsPage } from "@/lib/settings-page";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("general") };
}

export default async function GeneralPage() {
	return <LayoutSettingsSection section="general" page={await getSettingsPage({ section: "general" })} />;
}
