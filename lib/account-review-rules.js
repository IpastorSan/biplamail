import { AI_DECIDER } from "./account-assessment-rules.js";
import { PROBATION, isCloud } from "./config.js";

// Where an account stands in Biplamail Cloud's review of new accounts (lib/account-review.js), apart from its billing and
// its blocks. pending_review: it writes, imports and sends test emails, but no campaigns. probation: campaigns go out, up
// to a number of emails a day (getProbationLimit). approved: the plan's limits. rejected: blocked, with the reason.
export const REVIEW_STATES = ["pending_review", "probation", "approved", "rejected"];
export const MAX_REVIEW_REASON_LENGTH = 300;
// What a decision can set: an account goes back to the queue only as a new one.
export const REVIEW_DECISIONS = ["approved", "probation", "rejected"];

// A new account's review (lib/accounts.js createAccount): a self-hosted server has no review, so its accounts start
// approved.
export function getInitialReview(now = new Date(), env = process.env) {
	if (!isCloud(env)) return { state: "approved", history: [{ state: "approved", by: "signup", at: now }] };
	return { state: "pending_review", queuedAt: now, history: [{ state: "pending_review", by: "signup", at: now }] };
}

// An account from before the review, without a state, counts as approved, and so does every account on a self-hosted
// server, whatever it stored.
export function getReviewState(account) {
	if (!isCloud()) return "approved";
	const state = account?.review?.state;
	return REVIEW_STATES.includes(state) ? state : "approved";
}

export function isInReview(account) {
	return getReviewState(account) === "pending_review";
}

export function isOnProbation(account) {
	return getReviewState(account) === "probation";
}

export function isRejected(account) {
	return getReviewState(account) === "rejected";
}

// What its owner reads on a rejected account, without the final period.
export function getReviewReason(account) {
	return account?.review?.reason?.trim().replace(/\.$/, "") ?? "";
}

// Rejected by the automatic assessment (lib/account-assessment.js), not a person: its owner can ask for one.
export function isRejectedAutomatically(account) {
	return isRejected(account) && account.review.decidedBy === AI_DECIDER;
}

// The campaign emails an account on probation sends in PROBATION.windowHours: an admin's number for it, or the default.
export function getProbationLimit(account) {
	const limit = account?.review?.dailyLimit;
	return Number.isInteger(limit) && limit >= 0 ? limit : PROBATION.dailyRecipients;
}
