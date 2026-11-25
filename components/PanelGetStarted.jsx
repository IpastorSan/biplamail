import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ButtonNewCampaign from "@/components/ButtonNewCampaign";
import IconBrand, { AGENTS } from "@/components/IconBrand";
import ListSteps from "@/components/ListSteps";
import PickerTheme from "@/components/PickerTheme";
import ShellGetStarted from "@/components/ShellGetStarted";
import { Button } from "@/components/ui/button";
import { getGetStartedSteps, isGetStartedOpen } from "@/lib/get-started";
import { getT } from "@/lib/i18n/server";
import { DESIGN_SECTION, getSectionPath } from "@/lib/newsletter-sections";
import { ADD_DOMAIN_PATH } from "@/lib/newsletters";
import { getSelectedNewsletter } from "@/lib/selected-newsletter";
import { getFontFaceCss, getFontStack } from "@/lib/theme-fonts";
import { THEME_PRESETS, getSwatchColors, resolveTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

// The open newsletter's steps to a first send (lib/get-started.js), on every dashboard page. Each one says what it
// takes and how to do it, or takes the click itself, like the design's themes; ListSteps opens the first one left that
// isn't optional. Keyed by newsletter: switching from one whose panel was just closed or finished still opens the next
// one's.
export default async function PanelGetStarted({ account }) {
	const { selected } = await getSelectedNewsletter();
	if (!isGetStartedOpen(account, selected)) return null;
	const newsletterId = String(selected._id);
	const { steps, draftId, isFinished } = await getGetStartedSteps(account, selected._id);
	const t = await getT("shell.getStarted");
	const doneCount = steps.filter(({ isDone }) => isDone).length;
	const nextId = steps.find(({ isDone, isOptional }) => !isDone && !isOptional)?.id;

	return (
		<ShellGetStarted key={newsletterId} newsletterId={newsletterId} done={doneCount} total={steps.length} isFinished={isFinished}>
			<header className="px-3 pt-2.5 pb-3">
				<h2 id="get-started-title" className="pr-16 font-semibold tracking-tight">
					{t("title")}
				</h2>
				<ProgressSteps done={doneCount} total={steps.length} t={t} />
			</header>
			<ListSteps
				nextId={nextId}
				steps={steps.map((step, index) => ({
					id: step.id,
					number: index + 1,
					title: t(`steps.${step.id}.title`),
					isDone: step.isDone,
					isOptional: Boolean(step.isOptional),
					decoration: step.id === "agent" ? <IconsAgents /> : null,
					content: <ContentStep id={step.id} link={getLink(step.id, draftId, t)} newsletterId={newsletterId} t={t} />,
				}))}
			/>
		</ShellGetStarted>
	);
}

// The docs open in a new tab, so the dashboard and this list stay where they were.
function ContentStep({ id, link, newsletterId, t }) {
	const isDocs = link.href.startsWith("/docs");
	const Arrow = isDocs ? ArrowUpRight : ArrowRight;
	return (
		<>
			<p className="text-sm text-pretty text-muted-foreground">{t(`steps.${id}.description`)}</p>
			{id === "design" ? (
				<>
					<style dangerouslySetInnerHTML={{ __html: THEME_FONT_FACES }} />
					<PickerTheme newsletterId={newsletterId} themes={THEME_TILES} designPath={DESIGN_PATH} />
				</>
			) : id === "write" ? (
				<ButtonNewCampaign newsletterId={newsletterId} label={t("newDraft")} size="sm" />
			) : (
				<Button asChild size="sm">
					<Link href={link.href} target={isDocs ? "_blank" : undefined}>
						{link.label}
						<Arrow data-icon="inline-end" />
					</Link>
				</Button>
			)}
		</>
	);
}

function IconsAgents() {
	return (
		<span className="hidden shrink-0 items-center gap-1 opacity-70 grayscale transition-[opacity,filter] duration-150 group-hover:opacity-100 group-hover:grayscale-0 sm:flex">
			{AGENTS.map(({ id }) => (
				<IconBrand key={id} brand={id} className="size-4" />
			))}
		</span>
	);
}

function ProgressSteps({ done, total, t }) {
	return (
		<div className="mt-2.5 flex items-center gap-3">
			<div
				role="progressbar"
				aria-label={t("progress")}
				aria-valuemin={0}
				aria-valuemax={total}
				aria-valuenow={done}
				aria-valuetext={t("count", { done, total })}
				className="flex flex-1 gap-1"
			>
				{Array.from({ length: total }, (_, index) => (
					<span
						key={index}
						className={cn(
							"h-1.5 flex-1 rounded-full transition-colors duration-300",
							index < done ? "bg-foreground" : "bg-foreground/10"
						)}
					/>
				))}
			</div>
			<span aria-hidden="true" className="text-sm text-muted-foreground tabular-nums">
				{t("count", { done, total })}
			</span>
		</div>
	);
}

function getLink(id, draftId, t) {
	if (id === "send" && draftId) return { href: `/campaigns/${draftId}`, label: t("openDraft") };
	return { href: STEP_PATHS[id], label: t(`steps.${id}.action`) };
}

const DESIGN_PATH = getSectionPath(DESIGN_SECTION.id);

// Each step's link; its words are in shell.getStarted.steps.
const STEP_PATHS = {
	design: DESIGN_PATH,
	write: "/campaigns",
	subscribers: "/contacts",
	agent: "/docs/mcp",
	domain: ADD_DOMAIN_PATH,
	send: "/campaigns",
};

// The design step's tiles: each theme's light and dark colors, the dashboard's mode picking one, and its heading font,
// whose files only load while the tiles show. The dashboard has Geist already.
const THEMES = THEME_PRESETS.map(({ id }) => resolveTheme({ preset: id }));
const THEME_TILES = THEMES.map((theme) => ({
	id: theme.id,
	name: theme.name,
	colors: getSwatchColors(theme),
	font: {
		...(theme.fonts.heading.id !== "geist" && { fontFamily: getFontStack(theme.fonts.heading) }),
		fontWeight: theme.headingWeight,
		letterSpacing: `${theme.tracking}em`,
	},
}));
const THEME_FONT_FACES = getFontFaceCss(THEMES.map(({ fonts }) => fonts.heading).filter(({ id }) => id !== "geist"));
