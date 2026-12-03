"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { saveSignupForm } from "@/app/(app)/newsletters/actions";
import BarSave from "@/components/BarSave";
import BlockCode from "@/components/BlockCode";
import BlockPrompt from "@/components/BlockPrompt";
import { Segmented } from "@/components/FieldsTheme";
import { Field, Section } from "@/components/FormNewsletter";
import LinkHelp from "@/components/LinkHelp";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n/client";
import { firstNameTag } from "@/lib/merge-tags";
import { getNewsletterLanguage } from "@/lib/newsletter-language";
import { getSectionPath } from "@/lib/newsletter-sections";
import {
	SIGNUP_FORM_LIMITS,
	getAgentPrompt,
	getEmbedCode,
	getSignupFormDefaults,
	getSignupFormHeading,
	toSignupFormSettings,
} from "@/lib/signup-form";
import { renderFormPage } from "@/lib/signup-form-page";
import { toast } from "@/lib/toast";
import { useIsClient } from "@/lib/use-is-client";
import { usePaywall } from "@/lib/use-paywall";

// Form for your site: the signup form owners paste on their own site (lib/signup-form.js), previewed in its frame as a
// reader sees it, with the code to paste and the sites it works on. Saved with the bar like the other settings; the
// sites are typed one per line and come back from the server as it keeps them. hasBotCheck: Vercel BotID runs on this
// server, which is what stops a script from naming a listed site (lib/bot-check.js).
export default function FormEmbed({ newsletter, appUrl, hasBotCheck = true }) {
	const t = useT("newsletters.formEmbed");
	const tSections = useT("newsletters.sections");
	const tCommon = useT("common");
	const tNewsletters = useT("newsletters");
	const layoutOptions = LAYOUTS.map((value) => ({ value, label: t(`layouts.${value}`), content: t(`layouts.${value}`) }));
	const paywall = usePaywall();
	const hasPlan = paywall?.hasPlan ?? true;
	const [saved, setSaved] = useState(() => toDraft(newsletter.signupForm, newsletter));
	const [draft, setDraft] = useState(saved);
	const [savedAt, setSavedAt] = useState(null);
	const [isSaving, startSaving] = useTransition();
	const language = getNewsletterLanguage(newsletter);
	const defaults = getSignupFormDefaults(language);
	const settings = toSignupFormSettings(toInput(draft, newsletter), language);
	const code = getEmbedCode({ appUrl, newsletterId: newsletter._id, settings, theme: newsletter.theme, newsletter });
	const prompt = getAgentPrompt({ appUrl, newsletterId: newsletter._id, newsletter, settings, code, isOn: saved.enabled, hasPlan, t: tNewsletters });

	function set(key, value) {
		setDraft((current) => ({ ...current, [key]: value }));
	}

	function save(event) {
		event.preventDefault();
		const signupForm = toInput(draft, newsletter);
		startSaving(async () => {
			const result = await saveSignupForm(newsletter._id, signupForm);
			if (result?.error) return void toast.error(result.error);
			const next = toDraft(result.signupForm, newsletter);
			setSaved(next);
			setDraft(next);
			setSavedAt(Date.now());
		});
	}

	function discard() {
		setDraft(saved);
		setSavedAt(null);
	}

	return (
		<form onSubmit={save} className="flex flex-col gap-4">
			<Section
				title={t("title")}
				stagger={1}
				action={
					<Switch checked={draft.enabled} onCheckedChange={(isChecked) => set("enabled", isChecked)} aria-label={tSections("form")} />
				}
			>
				<p className="px-4 py-3 text-sm text-pretty text-muted-foreground">
					{t("intro", { name: newsletter.name })}{" "}
					<TextSignupPath newsletter={newsletter} />
					{!draft.enabled && ` ${t("turnOn")}`}
					{draft.enabled && !hasPlan && (
						<>
							{" "}
							{t("needsPlan")}{" "}
							<button
								type="button"
								onClick={() => paywall.open("website")}
								className="font-medium text-foreground underline decoration-foreground/30 underline-offset-2 transition-colors duration-150 hover:decoration-foreground"
							>
								{t("pickPlan")}
							</button>
						</>
					)}
				</p>
			</Section>
			<Section
				title={t("preview")}
				stagger={2}
				action={<Segmented size="sm" label={t("layout")} value={draft.layout} options={layoutOptions} onChange={(layout) => set("layout", layout)} />}
			>
				<PreviewSignupForm newsletter={newsletter} settings={settings} />
				{draft.layout === "card" && (
					<>
						<Field label={t("headline")} hint={draft.headline ? null : t("headlineEmpty")}>
							<Input
								value={draft.headline}
								maxLength={SIGNUP_FORM_LIMITS.headline}
								placeholder={newsletter.name}
								onChange={(event) => set("headline", event.target.value)}
							/>
						</Field>
						<Field label={t("text")} hint={draft.subheadline ? null : t("textEmpty")}>
							<Textarea
								value={draft.subheadline}
								rows={2}
								maxLength={SIGNUP_FORM_LIMITS.subheadline}
								placeholder={tCommon("optional")}
								className="min-h-0 resize-none"
								onChange={(event) => set("subheadline", event.target.value)}
							/>
						</Field>
					</>
				)}
				<Field
					label={t("firstName")}
					as="div"
					hint={
						<>
							{t.rich("firstNameHint", {
								tag: firstNameTag(),
								code: (chunks) => <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">{chunks}</code>,
							})}{" "}
							<LinkHelp article="writing" section="first-name" />
						</>
					}
				>
					<label className="flex items-center gap-3 text-sm text-muted-foreground sm:pt-2">
						<Switch checked={draft.askFirstName} onCheckedChange={(isChecked) => set("askFirstName", isChecked)} />
						{t("askFirstName")}
					</label>
				</Field>
				<Field label={t("button")}>
					<Input
						value={draft.buttonText}
						maxLength={SIGNUP_FORM_LIMITS.buttonText}
						placeholder={defaults.buttonText}
						onChange={(event) => set("buttonText", event.target.value)}
					/>
				</Field>
				<Field label={t("placeholder")}>
					<Input
						value={draft.placeholder}
						maxLength={SIGNUP_FORM_LIMITS.placeholder}
						placeholder={defaults.placeholder}
						onChange={(event) => set("placeholder", event.target.value)}
					/>
				</Field>
			</Section>
			<Section title={t("code")} stagger={3}>
				<CodeSignupForm code={code} prompt={prompt} />
			</Section>
			<Section title={t("where")} stagger={4}>
				{/* Without BotID, a script can still name a listed site: the frame's policy only binds browsers. */}
				<Field
					label={t("sites")}
					hint={`${t("sitesHint", { max: SIGNUP_FORM_LIMITS.domains })}${hasBotCheck ? "" : ` ${t("sitesWithoutBotCheck")}`}`}
				>
					<Textarea
						value={draft.domains}
						rows={3}
						placeholder={"example.com\nmyblog.org"}
						className="font-mono text-[13px] leading-6"
						onChange={(event) => set("domains", event.target.value)}
					/>
				</Field>
			</Section>
			<BarSave
				isDirty={JSON.stringify(toInput(draft, newsletter)) !== JSON.stringify(toInput(saved, newsletter))}
				isSaving={isSaving}
				savedAt={savedAt}
				onDiscard={discard}
			/>
		</form>
	);
}

// What happens after someone signs up there: the newsletter's confirmed opt-in, or its welcome email.
function TextSignupPath({ newsletter }) {
	const t = useT("newsletters.formEmbed");
	const tSections = useT("newsletters.sections");
	const text = newsletter.requireConfirmation ? t("pathConfirm") : newsletter.welcome?.enabled ? t("pathWelcome") : t("pathJoin");
	return (
		<>
			{text}{" "}
			<Link
				href={getSectionPath(newsletter.requireConfirmation ? "signups" : "welcome")}
				className="font-medium whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors duration-150 hover:decoration-foreground"
			>
				{tSections(newsletter.requireConfirmation ? "signups" : "welcome")}
			</Link>
		</>
	);
}

// The form as its frame draws it (lib/signup-form-page.js), on a canvas that stands for the owner's site. Submitting
// shows what a reader sees next, without signing anyone up. The frame reports its height as it does on a site.
function PreviewSignupForm({ newsletter, settings }) {
	const t = useT("newsletters.formEmbed");
	const frameRef = useRef(null);
	// The frame only gets its document in the browser: rendered on the server, it would load and report its height
	// before the page could listen.
	const isClient = useIsClient();
	const [height, setHeight] = useState(52);
	const settingsKey = useDeferredValue(JSON.stringify(settings));
	const html = useMemo(
		() => renderFormPage({ newsletter, settings: JSON.parse(settingsKey), endpoint: "#", isPreview: true }),
		[newsletter, settingsKey]
	);

	useEffect(() => {
		function onMessage(event) {
			if (event.source !== frameRef.current?.contentWindow || event.data?.type !== "biplamail:height") return;
			if (event.data.height > 0) setHeight(Math.ceil(event.data.height));
		}
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);

	return (
		<div className="bg-muted/40 bg-[radial-gradient(var(--color-border)_1px,transparent_1px)] bg-size-[16px_16px] px-4 py-10">
			<iframe
				ref={frameRef}
				title={t("previewTitle")}
				srcDoc={isClient ? html : undefined}
				sandbox="allow-scripts allow-forms"
				style={{ height }}
				className="mx-auto block w-full max-w-[480px] border-0 bg-transparent transition-[height] duration-200 ease-out"
			/>
		</div>
	);
}

// The prompt comes first: people build their sites with AI agents, which pick the code that fits. Where to paste it is for
// the codes, as the agent knows where the form goes.
function CodeSignupForm({ code, prompt }) {
	const t = useT("newsletters.formEmbed");
	const [tab, setTab] = useState("agent");

	return (
		<Tabs value={tab} onValueChange={setTab} className="gap-3 p-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<TabsList>
					<TabsTrigger value="agent" className="px-3">
						{t("agent")}
					</TabsTrigger>
					<TabsTrigger value="script" className="px-3">
						{t("script")}
					</TabsTrigger>
					<TabsTrigger value="html" className="px-3">
						{t("html")}
					</TabsTrigger>
				</TabsList>
				{tab !== "agent" && (
					<LinkHelp article="website" section="form-on-your-site" className="text-xs">
						{t("wherePaste")}
					</LinkHelp>
				)}
			</div>
			<TabsContent value="agent" className="flex flex-col gap-2">
				<BlockPrompt prompt={prompt} />
				<p className="text-xs text-pretty text-muted-foreground">
					{t("agentHint")}
				</p>
			</TabsContent>
			<TabsContent value="script" className="flex flex-col gap-2">
				<BlockCode title={t("script")} code={code.script} hasCopyLabel />
				<p className="text-xs text-pretty text-muted-foreground">
					{t("scriptHint")}
				</p>
			</TabsContent>
			<TabsContent value="html" className="flex flex-col gap-2">
				{code.html ? (
					<>
						<BlockCode title={t("html")} code={code.html} hasCopyLabel />
						<p className="text-xs text-pretty text-muted-foreground">
							{t("htmlHint")}
						</p>
					</>
				) : (
					<p className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-pretty text-muted-foreground">
						{t("htmlOff")}
					</p>
				)}
			</TabsContent>
		</Tabs>
	);
}

// The headline's fields start from what the card shows, so the newsletter's name and description are there to edit.
function toDraft(signupForm, newsletter) {
	const { allowedDomains, ...settings } = toSignupFormSettings(signupForm, getNewsletterLanguage(newsletter));
	return { ...settings, ...getSignupFormHeading(settings, newsletter), domains: allowedDomains.join("\n") };
}

// Left as the newsletter's name or description, the headline keeps following them, through a rename too.
function toInput(draft, newsletter) {
	const headline = draft.headline.trim();
	const subheadline = draft.subheadline.trim();
	return {
		enabled: draft.enabled,
		layout: draft.layout,
		headline: headline === newsletter.name ? null : headline,
		subheadline: subheadline === (newsletter.description ?? "") ? null : subheadline,
		askFirstName: draft.askFirstName,
		buttonText: draft.buttonText.trim(),
		placeholder: draft.placeholder.trim(),
		allowedDomains: draft.domains
			.split(/[\s,]+/)
			.map((domain) => domain.trim())
			.filter(Boolean),
	};
}

const LAYOUTS = ["inline", "card"];
