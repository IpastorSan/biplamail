import { redirect } from "next/navigation";
import FormEmbed from "@/components/FormEmbed";
import HeaderPage from "@/components/HeaderPage";
import LayoutNarrow from "@/components/LayoutNarrow";
import { scoped } from "@/lib/account-scope";
import { isBotIdEnabled } from "@/lib/bot-check";
import { getAppUrl } from "@/lib/config";
import { getT } from "@/lib/i18n/server";
import { SETTINGS_PARENT } from "@/lib/newsletter-sections";
import { ADD_NEWSLETTER_PATH } from "@/lib/newsletters";
import { requireRole } from "@/lib/selected-newsletter";
import { serialize } from "@/lib/serialize";
import Newsletter from "@/models/Newsletter";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("form") };
}

export default async function FormPage() {
	const [{ account, selected }, t] = await Promise.all([requireRole("admin"), getT("newsletters.sections")]);
	if (!selected) redirect(ADD_NEWSLETTER_PATH);
	const newsletter = await Newsletter.findOne(scoped(account, { _id: selected._id }))
		.select({ name: 1, language: 1, description: 1, theme: 1, requireConfirmation: 1, "welcome.enabled": 1, signupForm: 1 })
		.lean();

	return (
		<LayoutNarrow>
			<HeaderPage title={t("form")} parent={{ ...SETTINGS_PARENT, label: t("settings") }} />
			<FormEmbed key={String(newsletter._id)} newsletter={serialize(newsletter)} appUrl={getAppUrl()} hasBotCheck={isBotIdEnabled()} />
		</LayoutNarrow>
	);
}
