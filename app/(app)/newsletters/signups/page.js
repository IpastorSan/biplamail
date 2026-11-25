import LayoutSettingsSection from "@/components/LayoutSettingsSection";
import { getT } from "@/lib/i18n/server";
import { getSettingsPage } from "@/lib/settings-page";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("signups") };
}

export default async function SignupsPage() {
	return <LayoutSettingsSection section="signups" page={await getSettingsPage({ section: "signups" })} />;
}
