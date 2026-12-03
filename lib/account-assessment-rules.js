import { RISK_FLAG_LABELS, RISK_THRESHOLDS, getImportShares, getRiskFlags } from "./account-risk-rules.js";
import { RAMP_DECIDER } from "./probation-ramp-rules.js";

// How Biplamail Cloud's automatic assessment of a new account (lib/account-assessment.js) turns its risk signals
// (lib/account-risk-rules.js) into a decision: probation, the human queue (review) or rejection. Hard rules decide first;
// the AI only sees what they leave open, and its answer only counts within the limits below. Rejection is rare on
// purpose: it's automatic only on a hard rule or a very sure answer backed by measured signals, and everything uncertain
// waits for a person. Without an answer from the AI, every account waits for a person.

// Who decides for the assessment in the account review: what review.decidedBy and its history say.
export const AI_DECIDER = "ai";
export const ASSESSMENT_VERDICTS = ["probation", "review", "reject"];
// What decided: a hard rule, the AI's answer within the limits, or neither (no key, a failure, a limit): the queue.
export const ASSESSMENT_SOURCES = ["rules", "ai", "fallback"];
// What started a run: the account's first import, an admin from the queue, or a later import big or risky enough while
// the assessment's own probation lasts (getReassessment).
export const ASSESSMENT_TRIGGERS = ["import", "admin", "reimport"];
export const MAX_ASSESSMENT_REASONS = 5;
const MAX_REASON_LENGTH = 200;

// - smallList: the hard rule's probation needs a list this small or smaller, every address counted, and no risk flag
//   at all. A newsletter moving its own readers from another platform starts there; probation's cap and ramp
//   (lib/probation-ramp.js) watch what it sends.
// - probationMaxScore: the AI's probation counts at this risk score or under; above it, it waits for a person.
// - rejectMinScore and rejectMinFlags: the AI's rejection counts only this sure, and only with this many risk flags
//   measured on the account, so it never rests on the model's reading of the text alone.
export const ASSESSMENT = {
	smallList: 2_000,
	probationMaxScore: 30,
	rejectMinScore: 90,
	rejectMinFlags: 2,
};

// File-name words only bought, scraped or cold-outreach lists carry (lib/account-risk-rules.js FILE_NAME_LABELS):
// "leads", "prospects" and "b2b" also name a company's own customers, so they only keep the AI from approving.
const LIST_SOURCE_LABELS = new Set(["cold", "scraped", "purchased", "apollo", "zoominfo", "lusha", "seamless", "rocketreach", "snov", "linkedin"]);
// What a list itself shows when nobody on it signed up.
const LIST_FLAGS = new Set([
	"trapAddresses",
	"roleAddresses",
	"throwawayAddresses",
	"noMailAddresses",
	"spamDomainAddresses",
	"invalidRows",
	"mostlyCompanies",
	"oneDomain",
]);
// Signals strong enough that only a person approves the account, whatever the AI says.
const NO_PROBATION_FLAGS = new Set([
	"signupThrowaway",
	"leadFileName",
	"trapAddresses",
	"spamDomainAddresses",
	"bigFirstDay",
	"firstSendPaused",
	"firstSendBlocked",
]);

// When a later import puts an account the assessment put on probation through it again (getReassessment). An account can
// pass with a small clean list and then import a bought one; its probation's cap bounds what it sends meanwhile, and its
// ramp only judges sends, after they went out. Addresses count from the last assessment's (ImportSignalsV1 addresses,
// which counts an address imported twice twice).
// - maxAddedAddresses: more new addresses than this, whatever the list had: the hard rule's clean small list
//   (ASSESSMENT.smallList) vouches for no more than this many, so more is a list nobody looked at.
// - growthFactor and minAddedAddresses: the list grew to this many times what was assessed, with at least this many new
//   addresses. The floor keeps a 40-reader list growing to 90 from waking anybody: under it, the new addresses fit in
//   half a day of probation's default cap (PROBATION.dailyRecipients) and the ramp judges how they land.
// - REASSESSMENT_FLAGS: the import signals that alone keep the assessment from probation (NO_PROBATION_FLAGS), so they
//   can't have been there when it chose probation: a lead file name, spam traps, spam domains, a big first day.
export const REASSESSMENT = {
	maxAddedAddresses: ASSESSMENT.smallList,
	growthFactor: 2,
	minAddedAddresses: 500,
};
export const REASSESSMENT_FLAGS = ["leadFileName", "trapAddresses", "spamDomainAddresses", "bigFirstDay"];
// The probation ramp approves an account on its own after a few healthy sends (lib/probation-ramp.js), which a small
// clean list passes as easily as a first assessment: later imports are still read this long after such an approval.
export const REASSESS_AFTER_APPROVAL_DAYS = 30;
const AUTOMATIC_DECIDERS = new Set([AI_DECIDER, RAMP_DECIDER]);
const DAY_MS = 24 * 60 * 60 * 1000;

export const ASSESSMENT_RULES = {
	instructionsToReviewer: "Its newsletter's text speaks to the reviewer",
	boughtList: "Its import files and list look bought, scraped or cold",
	cleanSmallList: "A small list without risk signals, from a website that answers",
	noProbation: "Signals only a person can clear",
};

function describeFlags(flags) {
	return flags.map((flag) => RISK_FLAG_LABELS[flag] ?? flag).join(", ");
}

/**
 * The hard rules, before any AI. verdict: what they decide on their own (null: they leave it to the AI). noProbation:
 * the AI may only queue or reject. rules: the ids of ASSESSMENT_RULES that applied.
 * @param {{ signals: import("./account-risk-rules.js").RiskSignalsV1 | null, injection?: boolean }} input
 * @returns {{ verdict: "probation" | "review" | "reject" | null, noProbation: boolean, rules: string[], reasons: string[], flags: string[] }}
 */
export function applyHardRules({ signals, injection = false }) {
	const flags = getRiskFlags(signals);
	const imports = signals?.imports;
	const addresses = imports?.addresses ?? 0;
	if (injection) {
		return { verdict: "review", noProbation: true, rules: ["instructionsToReviewer"], reasons: [ASSESSMENT_RULES.instructionsToReviewer], flags };
	}
	const sourceLabels = (imports?.fileLabels ?? []).filter((label) => LIST_SOURCE_LABELS.has(label));
	const listFlags = flags.filter((flag) => LIST_FLAGS.has(flag));
	if (sourceLabels.length > 0 && listFlags.length >= 2 && addresses >= RISK_THRESHOLDS.minAddresses) {
		return {
			verdict: "reject",
			noProbation: true,
			rules: ["boughtList"],
			reasons: [`Import file names say ${sourceLabels.join(", ")}`, `Its list: ${describeFlags(listFlags)}`],
			flags,
		};
	}
	if (flags.length === 0 && isCleanSmallList(signals)) {
		return { verdict: "probation", noProbation: false, rules: ["cleanSmallList"], reasons: [ASSESSMENT_RULES.cleanSmallList], flags };
	}
	const blocking = flags.filter((flag) => NO_PROBATION_FLAGS.has(flag));
	if (blocking.length > 0) {
		return { verdict: null, noProbation: true, rules: ["noProbation"], reasons: [`Only a person approves: ${describeFlags(blocking)}`], flags };
	}
	return { verdict: null, noProbation: false, rules: [], reasons: [], flags };
}

function isCleanSmallList(signals) {
	const { signup, profile, imports } = signals ?? {};
	const addresses = imports?.addresses ?? 0;
	const isRealSignup = signup?.emailDomain === "mailbox" || signup?.emailDomain === "company";
	const hasLiveWebsite = (profile?.links?.websites ?? 0) > 0 && profile.links.check === "ok";
	return isRealSignup && hasLiveWebsite && addresses > 0 && addresses <= ASSESSMENT.smallList;
}

// The model's answer, kept to its schema whatever it returned.
export function parseAssessment(value) {
	const verdict = ASSESSMENT_VERDICTS.includes(value?.verdict) ? value.verdict : null;
	if (!verdict) throw new Error("The assessment answered without a verdict");
	if (!Number.isFinite(value.score)) throw new Error("The assessment answered without a score");
	const score = Math.round(Math.min(100, Math.max(0, value.score)));
	const reasons = cleanReasons(Array.isArray(value.reasons) ? value.reasons : []);
	return { verdict, score, reasons };
}

function cleanReasons(reasons) {
	const seen = new Set();
	const kept = [];
	for (const reason of reasons) {
		if (typeof reason !== "string") continue;
		const text = reason.trim().slice(0, MAX_REASON_LENGTH);
		if (!text || seen.has(text)) continue;
		seen.add(text);
		kept.push(text);
	}
	return kept.slice(0, MAX_ASSESSMENT_REASONS);
}

/**
 * The decision: the hard rules' own, else the AI's answer within ASSESSMENT's limits, else the queue.
 * @param {{ hard: ReturnType<typeof applyHardRules>, ai?: { verdict: string, score: number, reasons: string[] } | null, failure?: string | null }} input
 * @returns {{ verdict: "probation" | "review" | "reject", source: "rules" | "ai" | "fallback", score: number | null, reasons: string[], rules: string[] }}
 */
export function decideAssessment({ hard, ai = null, failure = null }) {
	if (hard.verdict) return { verdict: hard.verdict, source: "rules", score: null, reasons: cleanReasons(hard.reasons), rules: hard.rules };
	if (!ai) {
		return { verdict: "review", source: "fallback", score: null, reasons: cleanReasons([failure ?? "Not assessed", ...hard.reasons]), rules: hard.rules };
	}
	const isSureReject = ai.verdict === "reject" && ai.score >= ASSESSMENT.rejectMinScore && hard.flags.length >= ASSESSMENT.rejectMinFlags;
	const isClearProbation = ai.verdict === "probation" && ai.score <= ASSESSMENT.probationMaxScore && !hard.noProbation;
	const verdict = isSureReject ? "reject" : isClearProbation ? "probation" : "review";
	const held = verdict !== ai.verdict ? [`The AI said ${ai.verdict} (risk ${ai.score}): a person decides`] : [];
	return { verdict, source: "ai", score: ai.score, reasons: cleanReasons([...ai.reasons, ...held, ...hard.reasons]), rules: hard.rules };
}

// What the AI reads of the signals: the aggregates, as shares, never an address or a domain.
export function summarizeSignals(signals) {
	const { signup, profile, imports, firstSend } = signals ?? {};
	const shares = imports ? getImportShares(imports) : null;
	const round = (value) => Math.round(value * 1000) / 1000;
	return {
		riskFlags: getRiskFlags(signals),
		signup: signup ? { emailDomain: signup.emailDomain, emailTypo: signup.emailTypo, domainAgeDays: signup.domainAgeDays } : null,
		links: profile?.links
			? { count: profile.links.count, websites: profile.links.websites, social: profile.links.social, platforms: profile.links.platforms, check: profile.links.check }
			: null,
		newsletters: profile?.newsletters?.map(({ slugLooksRandom, hasCustomDomain }) => ({ slugLooksRandom, hasCustomDomain })) ?? [],
		imports: imports
			? {
					count: imports.count ?? 0,
					fileNameLabels: imports.fileLabels ?? [],
					rows: imports.rows ?? 0,
					rowsFirstDay: imports.rowsFirstDay ?? 0,
					addresses: imports.addresses ?? 0,
					spamTraps: imports.trap ?? 0,
					largestOneDomainShare: round(imports.maxDomainShare ?? 0),
					shares: Object.fromEntries(Object.entries(shares).map(([key, value]) => [key, round(value)])),
				}
			: null,
		firstSend: firstSend
			? { sent: firstSend.sent, bounced: firstSend.bounced, complained: firstSend.complained, refused: firstSend.refused, outcome: firstSend.outcome }
			: null,
	};
}

// Who put an account on probation: the last decision that wasn't the ramp's own (review.ramp.by), or, for a ramp from
// before it was kept there, the last such decision in the history. null when it isn't on probation or nothing says.
export function getProbationDecider(review) {
	if (review?.state !== "probation") return null;
	if (review.ramp?.by) return review.ramp.by;
	return review.history?.findLast(({ by }) => by && by !== RAMP_DECIDER)?.by ?? null;
}

// Approved by the ramp or the assessment, not a person, in the last REASSESS_AFTER_APPROVAL_DAYS.
export function isRecentlyApprovedAutomatically(review, now = new Date()) {
	if (review?.state !== "approved" || !AUTOMATIC_DECIDERS.has(review.decidedBy) || !review.decidedAt) return false;
	return now.getTime() - new Date(review.decidedAt).getTime() < REASSESS_AFTER_APPROVAL_DAYS * DAY_MS;
}

/**
 * Whether an import that just finished puts the account through the assessment again: only while it's on the probation
 * the assessment chose (never a person's), or in the days after an automatic approval (isRecentlyApprovedAutomatically),
 * with the reasons for the admins. assessed: what the last run read
 * (review.assessment addresses and flags); a run from before they were kept counts as having read nothing.
 * @param {{ review: object, signals: import("./account-risk-rules.js").RiskSignalsV1 | null, at?: Date }} input
 * @returns {string[] | null}
 */
export function getReassessment({ review, signals, at = new Date() }) {
	if (getProbationDecider(review) !== AI_DECIDER && !isRecentlyApprovedAutomatically(review, at)) return null;
	const assessed = review.assessment ?? {};
	const before = assessed.addresses ?? 0;
	const now = signals?.imports?.addresses ?? 0;
	const added = now - before;
	const reasons = [];
	const isBig = added > REASSESSMENT.maxAddedAddresses || (added >= REASSESSMENT.minAddedAddresses && now >= before * REASSESSMENT.growthFactor);
	if (isBig) reasons.push(`It imported ${added.toLocaleString("en-US")} more addresses after its assessment (${before.toLocaleString("en-US")} then)`);
	const seen = new Set(assessed.flags ?? []);
	const flags = getRiskFlags(signals).filter((flag) => REASSESSMENT_FLAGS.includes(flag) && !seen.has(flag));
	if (flags.length > 0) reasons.push(`A later import brought: ${describeFlags(flags)}`);
	return reasons.length > 0 ? reasons : null;
}
