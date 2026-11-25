import FormNewsletter from "@/components/FormNewsletter";
import HeaderPage from "@/components/HeaderPage";
import LayoutNarrow from "@/components/LayoutNarrow";
import { getFieldOptions } from "@/lib/contact-fields";
import { createT } from "@/lib/i18n/locale";
import { SETTINGS_PARENT } from "@/lib/newsletter-sections";
import { serialize } from "@/lib/serialize";

// A section's page of the open newsletter's settings (lib/newsletter-sections.js), back to the overview. page: what
// lib/settings-page.js loaded for it, in its locale. The form starts over for each newsletter: its fields keep what they were given
// when it first rendered. authors: the Sender page's (FormNewsletter).
export default function LayoutSettingsSection({ section, page, preselectDomain = null, authors = null }) {
	const { newsletter } = page;
	const t = createT(page.locale, "newsletters.sections");

	return (
		<LayoutNarrow>
			<HeaderPage title={t(section)} parent={{ ...SETTINGS_PARENT, label: t("settings") }} />
			<FormNewsletter
				key={String(newsletter._id)}
				section={section}
				newsletter={serialize(newsletter)}
				domains={serialize(page.domains)}
				sharedDomain={page.sharedDomain}
				appUrl={page.appUrl}
				hasArchiveHost={page.hasArchiveHost}
				websiteDomain={serialize(page.websiteDomain)}
				hasSentIssue={page.hasSentIssue}
				defaultPostalAddress={page.defaultPostalAddress}
				isSendingEnabled={page.isSendingEnabled}
				testRecipients={page.testRecipients}
				cleanupTotals={page.cleanupTotals}
				welcomePause={page.welcomePause}
				signupReviews={page.signupReviews}
				contactFields={getFieldOptions(page.account)}
				isCloud={page.isCloud}
				preselectDomain={preselectDomain}
				authors={authors}
			/>
		</LayoutNarrow>
	);
}
