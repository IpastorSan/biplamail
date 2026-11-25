import { Link2Off } from "lucide-react";
import { cache } from "react";
import CardNotice from "@/components/CardNotice";
import FormConfirm from "@/components/FormConfirm";
import StyleTheme from "@/components/StyleTheme";
import { hasPublishedIssue } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { verifyConfirmToken } from "@/lib/confirmation";
import { connectDb } from "@/lib/db";
import { ProviderI18n } from "@/lib/i18n/client";
import { pickMessages, READER_NAMESPACES } from "@/lib/i18n/messages";
import { getLanguageT } from "@/lib/newsletter-i18n";
import { findOpenNewsletter } from "@/lib/public-newsletters";
import { getReaderLanguage } from "@/lib/reader-language";

// The URL carries the confirmation token: keep it out of search results and referrer headers.
export async function generateMetadata({ searchParams }) {
	const { newsletter } = await getPage(searchParams);
	const t = getLanguageT(getReaderLanguage(newsletter), "reader.confirm");
	return { title: t("metaTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

async function getPage(searchParams) {
	const { token } = await searchParams;
	const validToken = typeof token === "string" ? token : null;
	const reference = verifyConfirmToken(validToken);
	return { validToken, newsletter: reference ? await getNewsletter(String(reference.newsletterId)) : null };
}

export default async function ConfirmPage({ searchParams }) {
	const { validToken, newsletter } = await getPage(searchParams);
	const language = getReaderLanguage(newsletter);
	const t = getLanguageT(language, "reader");

	return (
		<ProviderI18n locale={language} messages={pickMessages(language, READER_NAMESPACES)}>
			<main className="flex min-h-dvh items-center justify-center bg-background px-4 py-16">
				<StyleTheme theme={newsletter?.theme} />
				{newsletter ? (
					<FormConfirm
						token={validToken}
						newsletterName={newsletter.name}
						fromName={newsletter.fromName}
						fromEmail={newsletter.fromEmail}
						archiveUrl={newsletter.isArchiveLive ? getArchiveUrls(newsletter).siteIndex : null}
					/>
				) : (
					<CardNotice icon={Link2Off} title={t("linkBroken")}>
						{t("confirm.invalidText")}
					</CardNotice>
				)}
			</main>
		</ProviderI18n>
	);
}

// Once per request: the metadata and the page both ask.
const getNewsletter = cache(async (newsletterId) => {
	try {
		await connectDb();
		const newsletter = await findOpenNewsletter({ _id: newsletterId });
		return newsletter && { ...newsletter, isArchiveLive: newsletter.archiveEnabled && (await hasPublishedIssue(newsletter)) };
	} catch (error) {
		console.error("[confirm] Could not load the newsletter:", error.message);
		return null;
	}
});
