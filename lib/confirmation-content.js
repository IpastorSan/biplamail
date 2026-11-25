import { CONFIRM_URL_PLACEHOLDER } from "./action-links.js";
import { formatSentence } from "./format.js";
import { getLanguageT, getNewsletterT } from "./newsletter-i18n.js";
import { htmlButton, htmlParagraph, isSameEmail, readEmail, toEmailContent } from "./newsletter-emails.js";
import { renderEmail } from "./render-email.js";

export { CONFIRM_URL_PLACEHOLDER };
const CONFIRM_LINK = `href="${CONFIRM_URL_PLACEHOLDER}"`;

// The text of the button the editor adds to a confirmation email, in its newsletter's language ("es", "en").
export function getConfirmButtonText(language) {
	return getLanguageT(language, "emails.confirmation")("button");
}

// The built-in email, and where a newsletter's own version starts, in the editor's HTML and the newsletter's language.
// Kept short: one job, one button.
function getDefaultConfirmation(newsletter) {
	const t = getNewsletterT(newsletter, "emails.confirmation");
	const name = newsletter?.name?.trim() || t("theNewsletter");
	const description = formatSentence(newsletter?.description);
	const intro = t("intro", { name });
	const nextStep = t("nextStep");
	return {
		subject: t("subject", { name }),
		previewText: t("previewText", { name }),
		format: "rich",
		html: [
			htmlParagraph(t("lead"), { isBold: true }),
			...(description ? [htmlParagraph(`${intro} ${description}`), htmlParagraph(nextStep)] : [htmlParagraph(`${intro} ${nextStep}`)]),
			htmlButton(CONFIRM_URL_PLACEHOLDER, t("button")),
			htmlParagraph(t("ignore")),
		].join(""),
	};
}

export function isDefaultConfirmation(confirmation, ...newsletters) {
	return newsletters.some((newsletter) => isSameEmail(confirmation, getDefaultConfirmation(newsletter)));
}

// Markdown links encode the braces (%7B%7B), so in Markdown only an HTML link keeps the placeholder; in the editor, a
// button or a link to it does.
export function getConfirmationProblem(confirmation) {
	if (!confirmation?.subject?.trim()) return "Confirmation email needs a subject";
	if (!renderEmail(toEmailContent(confirmation)).html.includes(CONFIRM_LINK)) {
		return `Confirmation email needs its button: a link to ${CONFIRM_URL_PLACEHOLDER}, which becomes each subscriber's own link`;
	}
	return null;
}

// The newsletter's own confirmation email, or null without one that keeps its button.
export function getOwnConfirmation(newsletter) {
	const custom = newsletter?.confirmation && readEmail(newsletter.confirmation);
	return custom && !getConfirmationProblem(custom) ? toEmailContent(custom) : null;
}

// What a new subscriber gets when their newsletter asks them to confirm. It's the only email they get,
// so a newsletter can write its own; without one, if it lost its button, or while the content check holds it
// (builtIn), the built-in one goes out.
export function getConfirmationContent(newsletter, { builtIn = false } = {}) {
	return (!builtIn && getOwnConfirmation(newsletter)) || toEmailContent(getDefaultConfirmation(newsletter));
}
