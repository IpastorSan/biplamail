import { formatSentence } from "./format.js";
import { hasEmailBody, htmlParagraph } from "./newsletter-emails.js";
import { getNewsletterT } from "./newsletter-i18n.js";

// Where the settings form starts a welcome email switched on with no subject and no content, in the editor's HTML. Only
// a prefill: saved welcome emails go out as they are (lib/sending-rules.js). welcome: as the form has it, { subject,
// previewText, format, content }. newsletter: { name, description, language }.
export function prefillWelcome(welcome, newsletter) {
	if (welcome.subject.trim() || hasEmailBody(welcome)) return welcome;
	const t = getNewsletterT(newsletter, "emails.welcome");
	const name = newsletter?.name?.trim() || t("theNewsletter");
	const intro = [t("intro", { name }), formatSentence(newsletter?.description)].filter(Boolean).join(" ");
	return {
		...welcome,
		subject: t("subject", { name }),
		format: "rich",
		content: [htmlParagraph(intro), htmlParagraph(t("nextStep"))].join(""),
	};
}
