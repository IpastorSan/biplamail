import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ScriptJsonLd from "@/components/ScriptJsonLd";
import { LAST_CHANCE_DAYS, getCleanupDefaults } from "@/lib/cleanup";
import { APP_NAME, FIRST_SEND, LIMITS, SENDER_WARMUP, getSharedDomain, isCloud } from "@/lib/config";
import { getHelpGroups, getHelpHref } from "@/lib/help";
import { localizePath } from "@/lib/i18n/links";
import { getFormat, getLocale, getT } from "@/lib/i18n/server";

export async function generateMetadata() {
	const t = await getT("help.index");
	return { title: { absolute: t("metadataTitle", { appName: APP_NAME }) }, description: t("metadataDescription") };
}

export default async function HelpPage() {
	const locale = await getLocale();
	const t = await getT("help");
	const localize = (path) => localizePath(path, locale);
	const groups = getHelpGroups(process.env, t);
	const questions = getQuestions(t, await getFormat());

	return (
		<>
			<header className="mb-12 max-w-2xl animate-enter">
				<h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("index.title")}</h1>
				<p className="mt-4 text-[17px] leading-8 text-pretty text-muted-foreground">
					{t.rich("index.intro", {
						link: (chunks) => (
							<Link href={localize("/docs")} className={LINK_CLASS}>
								{chunks}
							</Link>
						),
					})}
				</p>
			</header>

			<div className="flex flex-col gap-12">
				{groups.map(({ group, articles }, index) => (
					<section key={group} style={{ "--stagger": index + 1 }} className="animate-enter">
						<h2 className="font-semibold tracking-tight">{group}</h2>
						<div className="mt-4 grid gap-3 sm:grid-cols-2">
							{articles.map(({ slug, title, summary }) => (
								<Link
									key={slug}
									href={localize(getHelpHref(slug))}
									className="group flex flex-col gap-1.5 rounded-xl bg-card p-4 shadow-border transition-shadow duration-150 hover:shadow-border-hover"
								>
									<span className="flex items-center justify-between gap-3 font-medium">
										{title}
										<ArrowRight className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5" />
									</span>
									<span className="text-sm text-pretty text-muted-foreground">{summary}</span>
								</Link>
							))}
						</div>
					</section>
				))}
			</div>

			<section id="questions" style={{ "--stagger": groups.length + 1 }} className="mt-16 max-w-2xl scroll-mt-24 animate-enter">
				<h2 className="text-xl font-semibold tracking-tight">{t("index.questions")}</h2>
				<dl className="mt-6 flex flex-col divide-y divide-border/60">
					{questions.map(({ question, answer, href }) => (
						<div key={question} className="py-5 first:pt-0">
							<dt className="font-medium">{question}</dt>
							<dd className="mt-2 text-[15px] leading-7 text-pretty text-foreground/80">
								{answer}{" "}
								<Link href={localize(href)} className={LINK_CLASS}>
									{t("index.readMore")}
								</Link>
							</dd>
						</div>
					))}
				</dl>
			</section>

			<ScriptJsonLd
				data={{
					"@context": "https://schema.org",
					"@type": "FAQPage",
					mainEntity: questions.map(({ question, answer }) => ({
						"@type": "Question",
						name: question,
						acceptedAnswer: { "@type": "Answer", text: answer },
					})),
				}}
			/>
		</>
	);
}

const LINK_CLASS = "font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground";

// Plain text: the structured data repeats them for search results.
function getQuestions(t, { formatNumber, formatPercent }) {
	const sharedDomain = getSharedDomain();
	const cleanup = getCleanupDefaults();
	const { pause, block } = LIMITS;
	const question = (key, values, href) => ({ question: t(`questions.${key}.question`), answer: t(`questions.${key}.answer`, values), href });
	return [
		isCloud() && question("warmUp", { gmailFirstDay: formatNumber(SENDER_WARMUP.gmailFirstDay) }, getHelpHref("warm-up", "new-domain")),
		question(
			"pause",
			{
				bounceRate: formatPercent(pause.bounceRate),
				minBounces: pause.minBounces,
				complaintRate: formatPercent(pause.complaintRate),
				minComplaints: pause.minComplaints,
				refusalRate: formatPercent(pause.refusalRate),
				minRefusals: pause.minRefusals,
				blockBounceRate: formatPercent(block.bounceRate),
				blockComplaintRate: formatPercent(block.complaintRate),
			},
			getHelpHref("deliverability", "pauses")
		),
		question(
			"firstSend",
			{
				firstShare: formatPercent(FIRST_SEND.steps[0].share),
				secondShare: formatPercent(FIRST_SEND.steps[1].share),
				waitMinutes: FIRST_SEND.waitMinutes,
			},
			getHelpHref("sending", "first-send")
		),
		sharedDomain && question("ownDomain", { sharedDomain }, getHelpHref("sender-addresses")),
		question("dormant", { issues: cleanup.issues, days: cleanup.days, lastChanceDays: LAST_CHANCE_DAYS }, getHelpHref("list-cleanup")),
		question("unsend", {}, getHelpHref("sending", "pause")),
		isCloud() && question("emailCount", {}, getHelpHref("plans")),
	].filter(Boolean);
}
