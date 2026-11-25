import AvatarNewsletter from "@/components/AvatarNewsletter";
import BadgeDate from "@/components/BadgeDate";
import BylineAuthor from "@/components/BylineAuthor";
import FrameIssue from "@/components/FrameIssue";
import { getCatalogMessages } from "@/lib/i18n/catalog";
import { ProviderI18n, useT } from "@/lib/i18n/client";
import { getNewsletterLanguage } from "@/lib/newsletter-language";

// An issue's page in the web page preview (components/DialogPreviewWebPage.jsx), in the newsletter's language, as its
// website is, whatever the dashboard's: what it reads is in lib/i18n/messages.js's CATALOG_NAMESPACES, which dashboard
// pages send in every language.
export default function PreviewIssuePage(props) {
	const language = getNewsletterLanguage(props.newsletter);
	return (
		<ProviderI18n locale={language} messages={getCatalogMessages(language)}>
			<PageIssue {...props} />
		</ProviderI18n>
	);
}

// The archive's issue page (app/archive/[slug]/p/[post]/page.js) in its own classes: its header, the issue's title,
// description, author and date, its content and the newsletter's pitch.
function PageIssue({ newsletter, title, description, author, byline, date, body }) {
	const t = useT("reader.subscribe");

	return (
		<div className="flex min-h-dvh flex-col">
			<header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
				<div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
					<span className="flex min-w-0 items-center gap-2.5 font-medium tracking-tight [font-family:var(--theme-font-heading)]">
						<AvatarNewsletter newsletter={newsletter} size={28} />
						<span className="truncate">{newsletter.name}</span>
					</span>
					<ButtonMock>{t("button")}</ButtonMock>
				</div>
			</header>
			<main className="flex-1">
				<article className="mx-auto max-w-2xl px-5 pt-12 sm:pt-16">
					<header>
						<h1 className="text-4xl font-theme-heading text-balance sm:text-[2.75rem] sm:leading-[1.1]">{title}</h1>
						{description && <p className="mt-4 text-xl text-pretty text-muted-foreground">{description}</p>}
						<div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground tabular-nums">
							{byline ? (
								<BylineAuthor author={byline} />
							) : (
								<span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
									<AvatarNewsletter newsletter={author} size={24} className="rounded-full" />
									<span className="truncate">{author.name}</span>
								</span>
							)}
							{date && <BadgeDate date={date} />}
						</div>
					</header>
					{body.kind === "article" ? (
						<div className="prose-issue mt-10" dangerouslySetInnerHTML={{ __html: body.html }} />
					) : (
						<FrameIssue html={body.html} className="-mx-5 mt-10 rounded-none sm:mx-0 sm:rounded-xl" />
					)}
				</article>
				<section className="mx-auto max-w-2xl px-5 pt-16 pb-24">
					<div className="flex flex-col items-center gap-4 rounded-2xl bg-card px-6 py-10 text-center shadow-border sm:px-10">
						<AvatarNewsletter newsletter={newsletter} size={48} />
						<p className="text-2xl font-theme-heading text-balance">{newsletter.name}</p>
						{newsletter.description && <p className="max-w-md text-pretty text-muted-foreground">{newsletter.description}</p>}
						<div className="flex w-full max-w-sm items-center gap-1.5 rounded-xl bg-background p-1.5 shadow-border">
							<span className="min-w-0 flex-1 truncate px-2.5 text-left text-sm text-muted-foreground">{t("placeholder")}</span>
							<ButtonMock>{t("button")}</ButtonMock>
						</div>
					</div>
				</section>
			</main>
		</div>
	);
}

function ButtonMock({ children }) {
	return (
		<span className="inline-flex h-8 shrink-0 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground">{children}</span>
	);
}
