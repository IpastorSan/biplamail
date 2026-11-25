import { KEEP_URL_PLACEHOLDER } from "./action-links.js";
import { getLanguageT, getNewsletterT } from "./newsletter-i18n.js";
import { htmlButton, htmlParagraph, isSameEmail, readEmail, toEmailContent } from "./newsletter-emails.js";
import { renderEmail } from "./render-email.js";

export { KEEP_URL_PLACEHOLDER };
const KEEP_LINK = `href="${KEEP_URL_PLACEHOLDER}"`;

// The text of the button the editor adds to a last-chance email, in its newsletter's language ("es", "en").
export function getKeepButtonText(language) {
	return getLanguageT(language, "emails.lastChance")("button");
}

// What a cold contact gets instead of an issue (lib/cleanup.js), and where a newsletter's own version starts, in the
// editor's HTML and the newsletter's language. One question, one button.
function getDefaultLastChance(newsletter) {
	const t = getNewsletterT(newsletter, "emails.lastChance");
	const name = newsletter?.name?.trim() || t("thisNewsletter");
	const question = t("subject", { name });
	return {
		subject: question,
		previewText: t("previewText"),
		format: "rich",
		html: [
			htmlParagraph(question, { isBold: true }),
			htmlParagraph(t("notOpened")),
			htmlButton(KEEP_URL_PLACEHOLDER, t("button")),
			htmlParagraph(t("lastEmail", { name })),
		].join(""),
	};
}

export function isDefaultLastChance(lastChance, ...newsletters) {
	return newsletters.some((newsletter) => isSameEmail(lastChance, getDefaultLastChance(newsletter)));
}

export function getLastChanceProblem(lastChance) {
	if (!lastChance?.subject?.trim()) return "Last-chance email needs a subject";
	if (!renderEmail(toEmailContent(lastChance)).html.includes(KEEP_LINK)) {
		return `Last-chance email needs its button: a link to ${KEEP_URL_PLACEHOLDER}, which keeps each contact who clicks it`;
	}
	return null;
}

// The newsletter's own last-chance email, or null without one that keeps its button.
export function getOwnLastChance(newsletter) {
	const custom = newsletter?.lastChance && readEmail(newsletter.lastChance);
	return custom && !getLastChanceProblem(custom) ? toEmailContent(custom) : null;
}

// The newsletter's own, unless the content check holds it (builtIn): then, or without one, the built-in one goes out.
export function getLastChanceContent(newsletter, { builtIn = false } = {}) {
	return (!builtIn && getOwnLastChance(newsletter)) || toEmailContent(getDefaultLastChance(newsletter));
}
