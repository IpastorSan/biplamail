import FooterArchive from "@/components/FooterArchive";
import HeaderArchive from "@/components/HeaderArchive";
import ProviderSubscribe from "@/components/ProviderSubscribe";
import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import ScriptBotId from "@/components/ScriptBotId";
import ScriptWebsiteAnalytics from "@/components/ScriptWebsiteAnalytics";
import ScriptWebsiteCode from "@/components/ScriptWebsiteCode";
import StyleTheme from "@/components/StyleTheme";
import { countReaders, getArchiveNewsletter } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { BOTID_WEBSITE, isBotIdEnabled } from "@/lib/bot-check";
import { getAppHost, getSharedDomain } from "@/lib/config";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { READER_NAMESPACES } from "@/lib/i18n/messages";
import { getNewsletterLanguage } from "@/lib/newsletter-language";
import { getOwnDomain, getWebsiteAnalytics } from "@/lib/website-analytics";

export const metadata = ROOT_METADATA;
export const viewport = ROOT_VIEWPORT;

// The website's root layout, in its newsletter's language: it reads no cookie, so its pages stay cached (ISR). A
// website that's off renders its pages' 404 in the server's language.
export default async function ArchiveLayout({ children, params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) return <RootDocument lang={DEFAULT_LOCALE} namespaces={READER_NAMESPACES}>{children}</RootDocument>;

	const readers = await countReaders(newsletter);
	const { index, host } = getArchiveUrls(newsletter);
	const domains = { sharedDomain: getSharedDomain(), appHost: getAppHost() };
	const analytics = getWebsiteAnalytics(newsletter, { host, ...domains });
	const ownDomain = getOwnDomain(newsletter, domains);
	const pitch = {
		name: newsletter.name,
		slug: newsletter.slug,
		imageUrl: newsletter.imageUrl,
		description: newsletter.description,
	};

	return (
		<RootDocument lang={getNewsletterLanguage(newsletter)} namespaces={READER_NAMESPACES}>
			<ProviderSubscribe newsletter={pitch} readers={readers}>
				<StyleTheme theme={newsletter.theme} />
				{isBotIdEnabled() && <ScriptBotId protect={BOTID_WEBSITE} />}
				{analytics && <ScriptWebsiteAnalytics analytics={analytics} />}
				{newsletter.customCode && ownDomain && <ScriptWebsiteCode ownDomain={ownDomain} />}
				<div className="flex min-h-dvh flex-col">
					<HeaderArchive newsletter={newsletter} indexHref={index} />
					<main className="flex-1">{children}</main>
					<FooterArchive newsletter={newsletter} indexHref={index} />
				</div>
			</ProviderSubscribe>
		</RootDocument>
	);
}
