import { notFound } from "next/navigation";
import ArticleHelpBody from "@/components/ArticleHelpBody";
import NavArticleSections from "@/components/NavArticleSections";
import { ArticleDemo } from "@/components/SiteExtensions";
import { getArticleSections } from "@/lib/article-sections";
import { isCloud } from "@/lib/config";
import { getHelpArticle, getHelpArticles } from "@/lib/help";
import { siteExtensions } from "@/lib/site-extensions";

// An article of the help center (lib/help.js): its group, title and summary, on Biplamail Cloud the picture of its feature,
// its sections, then the articles around it. One this server doesn't have (cloud only) answers 404. Sections are h2s
// with an id, for links to them; on wide screens, a list of them stays beside the article, from MIN_SECTIONS on. The page
// hands over its sections in the page's language (Spanish from the es.jsx next to its page.js); ArticleHelpBody
// translates the rest.
export default function ArticleHelp({ slug, children }) {
	const article = getHelpArticle(slug);
	if (!article) notFound();
	const articles = getHelpArticles();
	const index = articles.findIndex((item) => item.slug === slug);
	const sections = getArticleSections(children);

	return (
		<div className="xl:grid xl:grid-cols-[minmax(0,42rem)_11rem] xl:justify-between xl:gap-10">
			<ArticleHelpBody
				article={article}
				previous={articles[index - 1]}
				next={articles[index + 1]}
				demo={isCloud() && ArticleDemo && <ArticleDemo slug={slug} />}
				supportChatPath={siteExtensions.supportChatPath}
			>
				{children}
			</ArticleHelpBody>
			{sections.length >= MIN_SECTIONS && (
				<aside
					style={{ "--stagger": 1 }}
					className="hidden animate-enter xl:sticky xl:top-24 xl:block xl:max-h-[calc(100dvh-8rem)] xl:self-start xl:overflow-y-auto"
				>
					<NavArticleSections sections={sections} />
				</aside>
			)}
		</div>
	);
}

// Shorter articles fit on a screen or so, where a list of their sections adds nothing.
const MIN_SECTIONS = 4;
