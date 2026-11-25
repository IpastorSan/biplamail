"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { HELP_PATH, getHelpHref, localizeHelpArticle } from "@/lib/help";
import { useT } from "@/lib/i18n/client";
import { useLocalizedHref } from "@/lib/i18n/links";
import { cn } from "@/lib/utils";

// A help article's page around its sections (components/ArticleHelp.jsx), in the page's language: its group, title and
// summary, demo, then the articles before and after it. A client component so the article renders in one pass.
export default function ArticleHelpBody({ article, previous, next, demo, supportChatPath, children }) {
	const t = useT("help");
	const localize = useLocalizedHref();
	const { group, title, summary } = localizeHelpArticle(article, t);
	const neighbors = [
		{ article: previous, label: t("article.previous"), icon: ArrowLeft, isNext: false },
		{ article: next, label: t("article.next"), icon: ArrowRight, isNext: true },
	];

	return (
		<article className="max-w-2xl min-w-0">
			<header className="mb-10 animate-enter">
				<p className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
					<Link href={localize(HELP_PATH)} className="transition-colors duration-150 hover:text-foreground">
						{t("article.help")}
					</Link>
					<span aria-hidden="true">/</span>
					<span>{group}</span>
				</p>
				<h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
				<p className="mt-4 text-[17px] leading-8 text-pretty text-muted-foreground">{summary}</p>
			</header>

			{demo}

			<div style={{ "--stagger": 1 }} className={cn(PROSE, "animate-enter")}>
				{children}
			</div>

			<nav aria-label={t("article.moreArticles")} className="mt-16 grid gap-3 sm:grid-cols-2">
				{neighbors.map(({ article: neighbor, label, icon: Icon, isNext }) =>
					neighbor ? (
						<Link
							key={label}
							href={localize(getHelpHref(neighbor.slug))}
							className={cn(
								"group flex flex-col gap-1 rounded-xl bg-card p-4 shadow-border transition-shadow duration-150 hover:shadow-border-hover",
								isNext && "sm:col-start-2 sm:items-end sm:text-right"
							)}
						>
							<span className="flex items-center gap-1.5 text-xs text-muted-foreground">
								{!isNext && <Icon className="size-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />}
								{label}
								{isNext && <Icon className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />}
							</span>
							<span className="font-medium">{localizeHelpArticle(neighbor, t).title}</span>
						</Link>
					) : null
				)}
			</nav>

			{supportChatPath && (
				<p className="mt-10 text-sm text-pretty text-muted-foreground">
					{t.rich("article.stuck", {
						link: (chunks) => (
							<a href={supportChatPath} className={LINK_CLASS}>
								{chunks}
							</a>
						),
					})}
				</p>
			)}
		</article>
	);
}

const LINK_CLASS = "font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground";

// The articles are plain HTML elements: headings, paragraphs, lists, links, keys and tables. Screenshots are FigureHelp,
// styled on their own.
const PROSE = [
	"text-[15px] leading-7 text-pretty text-foreground/80 [&>:first-child]:mt-0",
	"[&_h2]:mt-12 [&_h2]:mb-3 [&_h2]:scroll-mt-24 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground",
	"[&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:scroll-mt-24 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground",
	"[&_p]:mt-4 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-2 [&_li]:pl-1",
	"[&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-4 [&_a:hover]:decoration-foreground",
	"[&_strong]:font-semibold [&_strong]:text-foreground",
	"[&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-foreground",
	"[&_kbd]:rounded-md [&_kbd]:bg-muted [&_kbd]:px-1.5 [&_kbd]:py-0.5 [&_kbd]:font-sans [&_kbd]:text-[13px] [&_kbd]:text-foreground",
	"[&_table]:mt-5 [&_table]:w-full [&_table]:text-left [&_table]:text-sm [&_th]:border-b [&_th]:border-border [&_th]:py-2 [&_th]:pr-4 [&_th]:font-medium [&_th]:text-foreground",
	"[&_td]:border-b [&_td]:border-border/60 [&_td]:py-2.5 [&_td]:pr-4 [&_td]:align-top [&_td]:tabular-nums",
].join(" ");
