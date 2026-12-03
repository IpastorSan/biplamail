import { getAppUrl, isCloud } from "@/lib/config";
import { DOC_PAGES } from "@/lib/docs/llms";
import { HELP_PATH, getHelpArticles, getHelpHref } from "@/lib/help";
import { LOCALES } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/links";
import { getLanguageAlternates } from "@/lib/site";
import { siteExtensions } from "@/lib/site-extensions";

// The app domain's pages: the docs, the help center, and on Biplamail Cloud its marketing site's, each in every
// language, with its address in the others. Archive hosts get their own sitemap.xml (proxy.js).
export default function sitemap() {
	const appUrl = getAppUrl();
	const toUrl = (path) => (path === "/" ? appUrl : `${appUrl}${path}`);
	return [
		...(isCloud() ? siteExtensions.publicPages : []),
		...DOC_PAGES.map(({ href }) => href),
		HELP_PATH,
		...getHelpArticles().map(({ slug }) => getHelpHref(slug)),
	].flatMap((path) => {
		const languages = Object.fromEntries(Object.entries(getLanguageAlternates(path)).map(([locale, localized]) => [locale, toUrl(localized)]));
		return LOCALES.map((locale) => ({ url: toUrl(localizePath(path, locale)), alternates: { languages } }));
	});
}
