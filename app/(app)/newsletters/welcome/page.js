import LayoutSettingsSection from "@/components/LayoutSettingsSection";
import { getT } from "@/lib/i18n/server";
import { getSettingsPage } from "@/lib/settings-page";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("welcome") };
}

export default async function WelcomePage() {
	return <LayoutSettingsSection section="welcome" page={await getSettingsPage({ section: "welcome" })} />;
}
