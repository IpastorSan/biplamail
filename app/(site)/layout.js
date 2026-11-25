import { headers } from "next/headers";
import FooterSite from "@/components/FooterSite";
import HeaderSite from "@/components/HeaderSite";
import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { SiteAnalytics, SiteBand } from "@/components/SiteExtensions";
import { getAppUrl, isCloud } from "@/lib/config";
import { newsreader } from "@/lib/fonts";
import { PATH_HEADER, localizePath } from "@/lib/i18n/links";
import { getLocale } from "@/lib/i18n/server";
import { OPEN_GRAPH_LOCALES, SITE_OPEN_GRAPH, getSiteAlternates } from "@/lib/site";
import { siteExtensions } from "@/lib/site-extensions";
import { cn } from "@/lib/utils";

const TWITTER_CREATOR = isCloud() ? siteExtensions.twitterCreator : null;

// The address the page was asked at comes from the proxy (proxy.js): /en/<path> renders <path>'s page.
export async function generateMetadata() {
	const locale = await getLocale();
	const path = (await headers()).get(PATH_HEADER);
	return {
		...ROOT_METADATA,
		metadataBase: new URL(getAppUrl()),
		robots: { index: true, follow: true },
		manifest: "/site.webmanifest",
		...(path && { alternates: getSiteAlternates(path, locale) }),
		openGraph: { ...SITE_OPEN_GRAPH, locale: OPEN_GRAPH_LOCALES[locale], url: path ? localizePath(path, locale) : "./" },
		twitter: { card: "summary_large_image", ...(TWITTER_CREATOR && { creator: TWITTER_CREATOR }) },
	};
}

// The docs need a wider page than the rest, and so does the help center, for the list of an article's sections beside
// it; the header and footer follow whichever page is open.
export const viewport = ROOT_VIEWPORT;

export default async function SiteLayout({ children }) {
	return (
		<RootDocument lang={await getLocale()}>
			<div
				className={cn(
					newsreader.variable,
					"flex min-h-dvh flex-col bg-site [--site-width:72rem] has-[[data-layout=docs]]:[--site-width:80rem] has-[[data-layout=help]]:[--site-width:80rem]"
				)}
			>
				<HeaderSite />
				<div className="flex-1">{children}</div>
				{isCloud() && SiteBand && <SiteBand />}
				<FooterSite />
				{SiteAnalytics && <SiteAnalytics />}
			</div>
		</RootDocument>
	);
}
