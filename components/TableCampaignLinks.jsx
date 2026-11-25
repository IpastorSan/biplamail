import TableCampaignLinksBody from "@/components/TableCampaignLinksBody";
import { formatLinkUrl, getLinkLabels, normalizeLink } from "@/lib/link-stats";

const SHOWN = 50;

// A sent issue's clicked links, most clicked first: the contacts who clicked each, every click, and each link's share of
// the contacts who clicked any. Labels are what the email shows: the link's text, or its picture's alt text. Only for an
// issue with clicked links: the report's Links tab says when there are none. Read here, on the server; shown in the
// page's language by its body.
export default function TableCampaignLinks({ stats, html, webUrl }) {
	const labels = getLinkLabels(html, { webUrl });
	const links = stats.links.slice(0, SHOWN).map((link) => {
		const web = normalizeLink(link.url);
		return {
			key: link.key,
			url: link.url,
			shownUrl: formatLinkUrl(link.url),
			host: web ? new URL(web).hostname : null,
			label: labels.get(link.key) ?? null,
			clickers: link.clickers,
			clicks: link.clicks,
		};
	});
	const countedSince = !stats.isComplete && stats.countedSince ? stats.countedSince : null;
	return <TableCampaignLinksBody links={links} total={stats.clickers} countedSince={countedSince} />;
}
