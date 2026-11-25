import { redirect } from "next/navigation";
import FormTheme from "@/components/FormTheme";
import HeaderPage from "@/components/HeaderPage";
import { scoped } from "@/lib/account-scope";
import { getT } from "@/lib/i18n/server";
import { SETTINGS_PARENT } from "@/lib/newsletter-sections";
import { ADD_NEWSLETTER_PATH } from "@/lib/newsletters";
import { getPostalAddress } from "@/lib/postal-address";
import { requireRole } from "@/lib/selected-newsletter";
import { serialize } from "@/lib/serialize";
import { siteExtensions } from "@/lib/site-extensions";
import { THEME_FONTS, getFontFaceCss } from "@/lib/theme-fonts";
import Newsletter from "@/models/Newsletter";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("design") };
}

// Every preset's fonts load here for the previews; the dashboard has Geist already.
const FONT_FACES = getFontFaceCss(THEME_FONTS.filter((font) => font.id !== "geist"));

// ?customize, from the get-started panel's message once a theme is applied there, opens its customizer at once.
export default async function DesignPage({ searchParams }) {
	const [{ account, selected }, { customize }, t] = await Promise.all([requireRole("admin"), searchParams, getT("newsletters.sections")]);
	if (!selected) redirect(ADD_NEWSLETTER_PATH);
	const newsletter = await Newsletter.findOne(scoped(account, { _id: selected._id }))
		.select({ name: 1, slug: 1, imageUrl: 1, description: 1, fromName: 1, fromEmail: 1, postalAddress: 1, postalAddressCleared: 1, theme: 1, language: 1 })
		.lean();

	return (
		<div className="mx-auto w-full max-w-5xl">
			<style dangerouslySetInnerHTML={{ __html: FONT_FACES }} />
			<HeaderPage title={t("design")} parent={{ ...SETTINGS_PARENT, label: t("settings") }} />
			<FormTheme
				key={String(newsletter._id)}
				newsletter={serialize(newsletter)}
				postalAddress={getPostalAddress(newsletter, siteExtensions.defaultPostalAddress)}
				isCustomizingAtStart={customize !== undefined}
			/>
		</div>
	);
}
