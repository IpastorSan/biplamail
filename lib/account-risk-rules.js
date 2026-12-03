import { classifyDomain, isAllowlistedDomain } from "./domain-reputation.js";
import { getEmailSuggestion } from "./email-typos.js";
import { getSocialPlatform } from "./social.js";

// What Biplamail Cloud's account review reads about an account (lib/account-risk.js collects it): signals that tell a
// real newsletter from a spammer, at sign-up, on its newsletters' settings, on each import and after its first send.
// They're stored on the account under review.signals.<version key>, aggregates only: counts, shares, booleans and short
// labels, never an address or a list. A change to their meaning gets a new version key, so readers of the old one (the
// admin queue, an AI verdict) never misread them.

export const RISK_SIGNALS_VERSION = 1;
export const RISK_SIGNALS_KEY = `v${RISK_SIGNALS_VERSION}`;

/**
 * Risk signals, version 1: Account.review.signals.v1. Each part is set by its own step and missing until then.
 *
 * @typedef {object} RiskSignalsV1
 * @property {SignupSignalsV1} [signup]
 * @property {ProfileSignalsV1} [profile]
 * @property {ImportSignalsV1} [imports]
 * @property {FirstSendSignalsV1} [firstSend]
 *
 * The owner's sign-up email, by its domain alone (the address isn't stored).
 * @typedef {object} SignupSignalsV1
 * @property {Date} at
 * @property {"mailbox" | "company" | "disposable" | "spam"} emailDomain mailbox: a mailbox provider, ISP or privacy
 *   relay (lib/domain-reputation.js); disposable or spam: on a throwaway or spam domain list; company: anything else.
 * @property {boolean} emailTypo Its domain is a known misspelling (lib/email-typos.js).
 * @property {number | null} domainAgeDays A company domain's age from its registry; null when unknown or not company.
 * @property {boolean | null} isNewDomain A company domain registered in the last NEW_DOMAIN_DAYS, or with no registry to
 *   say when; null when not company.
 *
 * The account's newsletters and the links they show, as last saved.
 * @typedef {object} ProfileSignalsV1
 * @property {Date} at
 * @property {Array<{ name: string, slug: string, description: string, slugLooksRandom: boolean, hasCustomDomain: boolean }>} newsletters
 *   name and description cut to MAX_PROFILE_TEXT; the slug is also the newsletter's subdomain.
 * @property {{ count: number, websites: number, social: number, platforms: string[], check: LinkCheck | null, status: number | null, checkedAt: Date | null, key: string }} links
 *   platforms: social platform ids (lib/social.js), "website" for other sites. check: whether the first website, or
 *   the first link without one, answered. key: which links were checked, to check again only when they change.
 *
 * Every import's rows, summed: counts and the largest shares, never addresses or domains.
 * @typedef {object} ImportSignalsV1
 * @property {number} count Imports started.
 * @property {string[]} fileLabels Words in import file names that lists bought or scraped carry (FILE_NAME_LABELS).
 * @property {Date} firstAt
 * @property {Date} lastAt
 * @property {number} rows Rows processed.
 * @property {number} rowsFirstDay Rows processed in the account's first day.
 * @property {number} addresses Distinct valid addresses that would get emails (rows recording a past unsubscribe,
 *   bounce or complaint aren't).
 * @property {number} mailbox Of addresses, on mailbox providers and ISPs.
 * @property {number} company Of addresses, on other domains that aren't throwaway or spam.
 * @property {number} maxDomainShare The largest share of addresses one non-mailbox domain had in a part of a file (an
 *   import's chunk of up to 1,000 rows) with at least CONCENTRATION_MIN_ADDRESSES addresses, 0 to 1.
 * @property {number} invalid
 * @property {number} duplicate
 * @property {number} typo
 * @property {number} trap
 * @property {number} role
 * @property {number} disposable
 * @property {number} spamDomain On StopForumSpam's list, when it's enabled.
 * @property {number} suppressed
 * @property {number} undeliverable
 * @property {number} noMail Domain without a mail server.
 *
 * The account's first campaign with new contacts, as its first-send checks found it (lib/sending.js checkFirstSend).
 * @typedef {object} FirstSendSignalsV1
 * @property {string} campaignId
 * @property {Date} at The last check.
 * @property {number} sent
 * @property {number} bounced
 * @property {number} complained
 * @property {number} refused Gmail refusals.
 * @property {"ok" | "pause" | "block"} outcome
 *
 * @typedef {"ok" | "error" | "unreachable"} LinkCheck ok: it answered under 400; error: 400 or more; unreachable: no
 *   public address, no answer in time, or not a plain https:// link.
 */

export const MAX_PROFILE_TEXT = 200;
export const NEW_DOMAIN_DAYS = 30;
export const CONCENTRATION_MIN_ADDRESSES = 50;
export const IMPORT_COUNTS = ["invalid", "duplicate", "typo", "trap", "role", "disposable", "spamDomain", "suppressed", "undeliverable", "noMail"];

// Words that lead lists, data brokers and scrapers put in their exports' file names.
export const FILE_NAME_LABELS = [
	["leads", /(^|[^a-z])leads?([^a-z]|$)/],
	["prospects", /prospect/],
	["cold", /(^|[^a-z])cold([^a-z]|$)/],
	["b2b", /b2b/],
	["scraped", /scrap(e|ed|er|ing)/],
	["purchased", /purchas|bought/],
	["apollo", /apollo/],
	["zoominfo", /zoominfo/],
	["lusha", /lusha/],
	["seamless", /seamless/],
	["rocketreach", /rocketreach/],
	["snov", /snov/],
	["linkedin", /linkedin|sales[ _-]?nav/],
];

// Where a signal starts to count as a risk (getRiskFlags). Shares are out of the addresses imported.
export const RISK_THRESHOLDS = {
	minAddresses: 100,
	roleShare: 0.05,
	disposableShare: 0.02,
	typoShare: 0.02,
	noMailShare: 0.03,
	spamDomainShare: 0.01,
	invalidShare: 0.1,
	companyShare: 0.6,
	maxDomainShare: 0.2,
	rowsFirstDay: 5_000,
};

export const RISK_FLAGS = [
	"signupThrowaway",
	"signupTypo",
	"signupNewDomain",
	"leadFileName",
	"trapAddresses",
	"roleAddresses",
	"throwawayAddresses",
	"misspelledAddresses",
	"noMailAddresses",
	"spamDomainAddresses",
	"invalidRows",
	"mostlyCompanies",
	"oneDomain",
	"bigFirstDay",
	"noLinks",
	"linkDown",
	"randomSlug",
	"firstSendPaused",
	"firstSendBlocked",
];

// How the admin page and the assessment's reasons name each flag.
export const RISK_FLAG_LABELS = {
	signupThrowaway: "Throwaway sign-up",
	signupTypo: "Misspelled sign-up",
	signupNewDomain: "New sign-up domain",
	leadFileName: "Lead file",
	trapAddresses: "Spam traps",
	roleAddresses: "Role addresses",
	throwawayAddresses: "Throwaway addresses",
	misspelledAddresses: "Misspelled addresses",
	noMailAddresses: "Domains without mail",
	spamDomainAddresses: "Spam domains",
	invalidRows: "Invalid rows",
	mostlyCompanies: "Mostly companies",
	oneDomain: "One domain",
	bigFirstDay: "Big first day",
	noLinks: "No links",
	linkDown: "Link down",
	randomSlug: "Random slug",
	firstSendPaused: "First send paused",
	firstSendBlocked: "First send blocked",
};

function domainOf(email) {
	return String(email ?? "").split("@")[1]?.trim().toLowerCase() ?? "";
}

// lists: the downloaded domain lists in use (lib/domain-lists.js).
export function classifyEmailDomain(email, lists = {}) {
	const domain = domainOf(email);
	const reputation = classifyDomain(domain, lists);
	if (reputation) return reputation;
	return isAllowlistedDomain(domain) ? "mailbox" : "company";
}

// registeredAt: the domain's registration from lib/domain-age.js, null when unknown.
export function getSignupSignals({ email, lists = {}, registeredAt = null, now = new Date() }) {
	const emailDomain = classifyEmailDomain(email, lists);
	const isCompany = emailDomain === "company";
	const ageDays = registeredAt ? Math.max(0, Math.floor((now.getTime() - new Date(registeredAt).getTime()) / 86_400_000)) : null;
	return {
		at: now,
		emailDomain,
		emailTypo: Boolean(getEmailSuggestion(String(email ?? "").toLowerCase())),
		domainAgeDays: isCompany ? ageDays : null,
		isNewDomain: isCompany ? ageDays === null || ageDays < NEW_DOMAIN_DAYS : null,
	};
}

export function getFileNameLabels(fileName) {
	const name = String(fileName ?? "").toLowerCase();
	return name ? FILE_NAME_LABELS.filter(([, pattern]) => pattern.test(name)).map(([label]) => label) : [];
}

// Long runs of digits or consonants: what a generated slug looks like, and a name a person picked rarely does.
export function looksRandom(slug) {
	return /\d{4,}|[bcdfghjklmnpqrstvwxz]{5,}/.test(String(slug ?? "").replaceAll("-", ""));
}

function cut(text) {
	return String(text ?? "").trim().slice(0, MAX_PROFILE_TEXT);
}

// The link the profile check asks: the first website, or the first link when they're all social profiles.
export function pickLinkToCheck(links) {
	return links.find((link) => getSocialPlatform(link)?.id === "website") ?? links[0] ?? null;
}

// newsletters: lean Newsletter documents. previous: the profile stored before, whose link check is kept while the links
// stay the same. check: the new check's { check, status } when the links changed and were checked.
export function getProfileSignals({ newsletters, previous, check, now = new Date() }) {
	const links = [...new Set(newsletters.flatMap(({ socialLinks }) => socialLinks ?? []))];
	const platforms = links.map((link) => getSocialPlatform(link)?.id).filter(Boolean);
	const key = getLinksKey(links);
	const kept = previous?.links?.key === key ? previous.links : null;
	return {
		at: now,
		newsletters: newsletters.map(({ name, slug, description, websiteDomain }) => ({
			name: cut(name),
			slug: String(slug ?? ""),
			description: cut(description),
			slugLooksRandom: looksRandom(slug),
			hasCustomDomain: Boolean(websiteDomain?.host),
		})),
		links: {
			count: links.length,
			websites: platforms.filter((id) => id === "website").length,
			social: platforms.filter((id) => id !== "website").length,
			platforms: [...new Set(platforms)],
			check: check?.check ?? kept?.check ?? null,
			status: check?.status ?? kept?.status ?? null,
			checkedAt: check ? now : (kept?.checkedAt ?? null),
			key,
		},
	};
}

// Which links a profile has, as a short fingerprint that holds none of them.
export function getLinksKey(links) {
	let hash = 0x811c9dc5;
	for (const char of [...links].sort().join("\n")) {
		hash ^= char.codePointAt(0);
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return `${links.length}:${hash.toString(36)}`;
}

// One chunk of an import, counted: rows, its addresses that would get emails, the import's drop counts
// (lib/import-checks.js DROP_REASONS) and how they split between mailbox providers, companies and one domain.
export function getImportChunkSignals({ rows, emails, dropped = {}, lists = {} }) {
	let mailbox = 0;
	let company = 0;
	const byDomain = new Map();
	for (const email of emails) {
		const kind = classifyEmailDomain(email, lists);
		if (kind === "mailbox") mailbox++;
		else if (kind === "company") {
			company++;
			const domain = domainOf(email);
			byDomain.set(domain, (byDomain.get(domain) ?? 0) + 1);
		}
	}
	const top = Math.max(0, ...byDomain.values());
	return {
		rows,
		addresses: emails.length,
		mailbox,
		company,
		maxDomainShare: emails.length >= CONCENTRATION_MIN_ADDRESSES ? top / emails.length : 0,
		...Object.fromEntries(IMPORT_COUNTS.map((reason) => [reason, dropped[reason] ?? 0])),
	};
}

// sent, bounced, complained and refused from the first-send check; problem: its getFirstSendProblem (lib/first-send.js).
export function getFirstSendSignals({ campaignId, sent, problem, now = new Date() }) {
	return {
		campaignId: String(campaignId),
		at: now,
		sent: sent.sent ?? 0,
		bounced: sent.bounced ?? 0,
		complained: sent.complained ?? 0,
		refused: sent.refused ?? 0,
		outcome: problem?.level ?? "ok",
	};
}

/** @returns {RiskSignalsV1 | null} */
export function readRiskSignals(account) {
	const signals = account?.review?.signals?.[RISK_SIGNALS_KEY];
	return signals && typeof signals === "object" ? signals : null;
}

function share(count, total) {
	return total > 0 ? (count ?? 0) / total : 0;
}

// The imports' counts as shares of their addresses (invalid: of their rows), 0 to 1.
export function getImportShares(imports) {
	const addresses = imports?.addresses ?? 0;
	return {
		role: share(imports?.role, addresses),
		disposable: share(imports?.disposable, addresses),
		typo: share(imports?.typo, addresses),
		trap: share(imports?.trap, addresses),
		noMail: share(imports?.noMail, addresses),
		spamDomain: share(imports?.spamDomain, addresses),
		suppressed: share(imports?.suppressed, addresses),
		mailbox: share(imports?.mailbox, addresses),
		company: share(imports?.company, addresses),
		invalid: share(imports?.invalid, imports?.rows ?? 0),
	};
}

/**
 * The signals past RISK_THRESHOLDS, in RISK_FLAGS' order.
 * @param {RiskSignalsV1 | null} signals
 * @returns {string[]}
 */
export function getRiskFlags(signals) {
	if (!signals) return [];
	const { signup, profile, imports, firstSend } = signals;
	const shares = getImportShares(imports);
	const isLarge = (imports?.addresses ?? 0) >= RISK_THRESHOLDS.minAddresses;
	const flags = {
		signupThrowaway: signup?.emailDomain === "disposable" || signup?.emailDomain === "spam",
		signupTypo: signup?.emailTypo === true,
		signupNewDomain: signup?.isNewDomain === true,
		leadFileName: (imports?.fileLabels?.length ?? 0) > 0,
		trapAddresses: (imports?.trap ?? 0) > 0,
		roleAddresses: shares.role > RISK_THRESHOLDS.roleShare,
		throwawayAddresses: shares.disposable > RISK_THRESHOLDS.disposableShare,
		misspelledAddresses: shares.typo > RISK_THRESHOLDS.typoShare,
		noMailAddresses: shares.noMail > RISK_THRESHOLDS.noMailShare,
		spamDomainAddresses: shares.spamDomain > RISK_THRESHOLDS.spamDomainShare,
		invalidRows: shares.invalid > RISK_THRESHOLDS.invalidShare,
		mostlyCompanies: isLarge && shares.company > RISK_THRESHOLDS.companyShare,
		oneDomain: (imports?.maxDomainShare ?? 0) > RISK_THRESHOLDS.maxDomainShare,
		bigFirstDay: (imports?.rowsFirstDay ?? 0) >= RISK_THRESHOLDS.rowsFirstDay,
		noLinks: Boolean(profile) && profile.links?.count === 0,
		linkDown: profile?.links?.check === "error" || profile?.links?.check === "unreachable",
		randomSlug: Boolean(profile?.newsletters?.some(({ slugLooksRandom }) => slugLooksRandom)),
		firstSendPaused: firstSend?.outcome === "pause",
		firstSendBlocked: firstSend?.outcome === "block",
	};
	return RISK_FLAGS.filter((flag) => flags[flag]);
}
