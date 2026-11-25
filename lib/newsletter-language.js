// The language a newsletter's emails and website are in, whichever language its owner's dashboard is in.
export const NEWSLETTER_LANGUAGES = ["es", "en"];
export const DEFAULT_NEWSLETTER_LANGUAGE = "es";

// Newsletters saved before they had a language are in the default one.
export function getNewsletterLanguage(newsletter) {
	return NEWSLETTER_LANGUAGES.includes(newsletter?.language) ? newsletter.language : DEFAULT_NEWSLETTER_LANGUAGE;
}
