import LayoutSettingsSection from "@/components/LayoutSettingsSection";
import { findNewsletterAuthors, getAuthorSuggestion, toAuthorView } from "@/lib/authors";
import { gravatarHash } from "@/lib/gravatar";
import { getT } from "@/lib/i18n/server";
import { getSettingsPage } from "@/lib/settings-page";

export async function generateMetadata() {
	return { title: (await getT("newsletters.sections"))("sender") };
}

// ?domain=<id>, from a helper or the Domains page, picks that domain of the account in the from field, ready to save.
export default async function SenderPage({ searchParams }) {
	const [page, { domain }] = await Promise.all([getSettingsPage({ section: "sender" }), searchParams]);
	const preselectDomain = page.domains.find(({ _id }) => String(_id) === String(domain ?? ""))?.domain ?? null;
	const { authors, defaultAuthor } = await findNewsletterAuthors(page.account, page.newsletter._id);
	return (
		<LayoutSettingsSection
			section="sender"
			page={page}
			preselectDomain={preselectDomain}
			authors={{
				list: authors.map((author) => ({ ...toAuthorView(author), gravatarHash: gravatarHash(author.email) })),
				defaultId: defaultAuthor ? String(defaultAuthor._id) : null,
				suggestion: getAuthorSuggestion(page),
			}}
		/>
	);
}
