import LinkHelp from "@/components/LinkHelp";
import SectionRecipientsBody from "@/components/SectionRecipientsBody";
import { gravatarHash } from "@/lib/gravatar";
import { formatLinkUrl } from "@/lib/link-stats";

// Who a sent campaign went to and what each did with it (lib/campaign-recipients.js), a filter at a time, kept in the
// page's address like Show more: ?recipients= and ?shown=. Each person opens their contact's page. The server hashes
// their addresses for their pictures and reads their links; the browser's part has the words, in the page's language.
export default function SectionRecipients({ recipients, ...props }) {
	return (
		<SectionRecipientsBody
			{...props}
			recipients={recipients.map((recipient) => ({
				...recipient,
				gravatarHash: recipient.email ? gravatarHash(recipient.email) : null,
				links: recipient.clickedLinks.filter((url) => /^https?:\/\//i.test(url)).map((url) => ({ url, label: formatLinkUrl(url) })),
			}))}
			help={<LinkHelp article="sending" section="recipients" />}
		/>
	);
}
