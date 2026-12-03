import CardPublishedPageBody from "@/components/CardPublishedPageBody";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { isOptimizableImage } from "@/lib/thumbnail";

// A sent issue's page as its website and link previews show it, { title, description, imageUrl } (its own picture or
// the card Biplamail draws), with what changes it: its editor, its place at the top of the website, which only a page
// the website lists can take, and its address. Its addresses come from the server's settings; the card itself
// (CardPublishedPageBody) speaks the dashboard's language.
export default function CardPublishedPage({ id, page, slug, newsletter, isPinned, isListed, className, style }) {
	const urls = getArchiveUrls(newsletter);
	return (
		<CardPublishedPageBody
			id={id}
			page={{ ...page, isOptimizable: Boolean(page.imageUrl) && isOptimizableImage(page.imageUrl) }}
			slug={slug}
			pageUrl={urls.absolutePost(slug)}
			urlBase={urls.absolutePost("")}
			isPinned={isPinned}
			isListed={isListed}
			className={className}
			style={style}
		/>
	);
}
