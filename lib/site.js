import { APP_NAME } from "./config.js";
import { LOCALES } from "./i18n/config.js";
import { UNPREFIXED_LOCALE, localizePath } from "./i18n/links.js";

export const SOURCE_URL = "https://github.com/IpastorSan/biplamail";

export const TAGLINE = "The affordable newsletter for the agentic era";

// Pages leave openGraph and alternates to the public layout, which knows the address a page was asked at: a page's
// would replace the layout's, share image included. Social cards take the page's title and description from these.
export const SITE_OPEN_GRAPH = { type: "website", siteName: APP_NAME };

export const OPEN_GRAPH_LOCALES = { es: "es_ES", en: "en_US" };

// A public page's address in each language, for hreflang links and the sitemap; x-default is the unprefixed one.
export function getLanguageAlternates(path) {
	const languages = Object.fromEntries(LOCALES.map((locale) => [locale, localizePath(path, locale)]));
	return { ...languages, "x-default": languages[UNPREFIXED_LOCALE] };
}

// The public layout's canonical address and hreflang links for a page, in the locale it's shown in.
export function getSiteAlternates(path, locale) {
	return { canonical: localizePath(path, locale), languages: getLanguageAlternates(path) };
}
