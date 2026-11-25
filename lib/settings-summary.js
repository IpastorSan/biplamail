import { getCleanupSettings } from "./cleanup.js";
import { createT } from "./i18n/locale.js";
import { getWebsiteAddress } from "./newsletter-form.js";
import { getPostalAddress } from "./postal-address.js";
import { isOnSharedDomain } from "./sender-rules.js";
import { toSignupFormSettings } from "./signup-form.js";
import { getSummaryFrequency } from "./summary.js";
import { MAX_TEAM_MEMBERS } from "./team-rules.js";

// What the settings overview's cards say about each section, at a glance. tone: on and off show a dot, warning asks for
// a look, none is plain. defaultPostalAddress: the server's (lib/postal-address.js). isWelcomePaused: the month's
// emails are used up, so welcome emails are skipped. hasPlan: a website only goes online with one, and the form for the
// owner's site only takes signups with one. t: the newsletters.summary translator of the page's language; the
// default speaks English.
export function getSettingsSummary({
	newsletter,
	domains = [],
	sharedDomain = null,
	appUrl,
	defaultPostalAddress = null,
	hasSentIssue = false,
	hasPlan = true,
	isWelcomePaused = false,
	t = ENGLISH,
}) {
	return {
		general: { text: t("general", { name: newsletter.name, slug: newsletter.slug }), tone: "none" },
		sender: getSenderSummary({ newsletter, domains, sharedDomain, defaultPostalAddress }, t),
		signups: newsletter.requireConfirmation ? { text: t("doubleOptInOn"), tone: "on" } : { text: t("doubleOptInOff"), tone: "off" },
		welcome: getWelcomeSummary(newsletter, isWelcomePaused, t),
		cleanup: getCleanupSummary(newsletter, t),
		website: getWebsiteSummary({ newsletter, sharedDomain, appUrl, hasSentIssue, hasPlan }, t),
		form: getSignupFormSummary(newsletter, hasPlan, t),
		notifications: getNotificationsSummary(newsletter, t),
	};
}

// The Team card: who works on the newsletter besides its owner, joined or still invited.
export function getTeamSummary(members, t = ENGLISH) {
	if (members.length === 0) return { text: t("teamEmpty", { max: MAX_TEAM_MEMBERS }), tone: "none" };
	const joined = members.filter(({ joinedAt }) => joinedAt).length;
	const invited = members.length - joined;
	const parts = [joined > 0 && t("teamJoined", { count: joined }), invited > 0 && t("teamInvited", { count: invited })];
	return { text: parts.filter(Boolean).join(" · "), tone: "none" };
}

function getNotificationsSummary(newsletter, t) {
	const frequency = getSummaryFrequency(newsletter);
	if (frequency === "off") return { text: t("summaryOff"), tone: "off" };
	return { text: frequency === "daily" ? t("summaryDaily") : t("summaryWeekly"), tone: "on" };
}

function getSignupFormSummary(newsletter, hasPlan, t) {
	const { enabled, allowedDomains } = toSignupFormSettings(newsletter.signupForm);
	if (!enabled) return { text: t("off"), tone: "off" };
	if (!hasPlan) return { text: t("needsPlan"), tone: "warning" };
	const [first, ...others] = allowedDomains;
	if (!first) return { text: t("formAnySite"), tone: "on" };
	return { text: t("formSites", { first, others: others.length }), tone: "on" };
}

// design: { name, isCustomized, colors: { background, text, accent } }, the newsletter's theme.
export function getDesignSummary({ name, isCustomized, colors }, t = ENGLISH) {
	return {
		text: isCustomized ? t("designCustomized", { name }) : name,
		tone: "none",
		swatches: [colors.background, colors.text, colors.accent],
	};
}

function getSenderSummary({ newsletter, domains, sharedDomain, defaultPostalAddress }, t) {
	const fromEmail = newsletter.fromEmail ?? "";
	if (!getPostalAddress(newsletter, defaultPostalAddress)) return { text: t("postalAddressMissing"), tone: "warning" };
	const domain = fromEmail.split("@")[1];
	if (isOnSharedDomain(fromEmail, sharedDomain)) return { text: t("sharedAddress", { email: fromEmail }), tone: "none" };
	const current = domains.find((item) => item.domain === domain);
	if (current?.dnsProblems?.length > 0) return { text: t("dnsProblem", { domain }), tone: "warning" };
	return current && !current.verified ? { text: t("unverified", { domain }), tone: "warning" } : { text: fromEmail, tone: "none" };
}

// The confirmation email takes the welcome email's place while signups confirm (lib/sending-rules.js).
function getWelcomeSummary(newsletter, isWelcomePaused, t) {
	if (newsletter.requireConfirmation) return { text: t("welcomeReplaced"), tone: "none" };
	if (!newsletter.welcome?.enabled) return { text: t("off"), tone: "off" };
	return isWelcomePaused ? { text: t("paused"), tone: "warning" } : { text: t("on"), tone: "on" };
}

function getCleanupSummary(newsletter, t) {
	const { enabled, issues } = getCleanupSettings(newsletter);
	return enabled ? { text: t("cleanupOn", { issues }), tone: "on" } : { text: t("offFeminine"), tone: "off" };
}

function getWebsiteSummary({ newsletter, sharedDomain, appUrl, hasSentIssue, hasPlan }, t) {
	if (!newsletter.archiveEnabled) return { text: t("offFeminine"), tone: "off" };
	if (!hasSentIssue) return { text: t("websiteWaiting"), tone: "none" };
	if (!hasPlan) return { text: t("needsPlan"), tone: "warning" };
	const address = getWebsiteAddress(newsletter, { sharedDomain, appUrl }).replace(/^https?:\/\//, "");
	return { text: t("websiteLive", { address }), tone: "on" };
}

const ENGLISH = createT("en", "newsletters.summary");
