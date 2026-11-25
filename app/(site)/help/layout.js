import NavHelp from "@/components/NavHelp";
import { ArticleUpsell } from "@/components/SiteExtensions";
import { APP_NAME, isCloud } from "@/lib/config";
import { getHelpGroups } from "@/lib/help";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
	const t = await getT("help.metadata");
	return { title: { default: t("title"), template: t("titleTemplate", { appName: APP_NAME }) }, description: t("description") };
}

export default async function HelpLayout({ children }) {
	const t = await getT("help");
	return (
		<div
			data-layout="help"
			className="mx-auto grid max-w-(--site-width) grid-cols-1 gap-6 px-4 py-6 sm:px-6 md:grid-cols-[12.5rem_minmax(0,1fr)] md:gap-12 md:py-10 lg:px-8"
		>
			<aside className="min-w-0 md:sticky md:top-24 md:self-start">
				<NavHelp groups={getHelpGroups(process.env, t)} />
			</aside>
			<main className="min-w-0 pb-24">
				{children}
				{isCloud() && ArticleUpsell && <ArticleUpsell />}
			</main>
		</div>
	);
}
