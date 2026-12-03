import "server-only";
import { AI_DECIDER } from "@/lib/account-assessment-rules";
import { blockAccount, unblockAccount } from "@/lib/account-blocks";
import { MAX_REVIEW_REASON_LENGTH, REVIEW_DECISIONS, getProbationLimit, getReviewState } from "@/lib/account-review-rules";
import { listAccountsForAdmin } from "@/lib/accounts";
import { sendAlert } from "@/lib/alerts";
import { PROBATION, isCloud } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { log } from "@/lib/log";
import { ownerText } from "@/lib/owner-text";
import { RAMP_DECIDER } from "@/lib/probation-ramp-rules";
import Account from "@/models/Account";
import Newsletter from "@/models/Newsletter";

// Biplamail Cloud reviews every new account before its campaigns go out, because a bad actor's sends hurt the sending
// reputation every customer shares. The states and what each allows are in lib/account-review-rules.js; sends enforce
// them where they're queued (lib/sending.js), and a rejection blocks the account (lib/account-blocks.js).

export const HISTORY_KEPT = 50;
const QUEUE_SHOWN = 50;

// Once, as a new account enters the queue: the admins hear of it on Telegram too.
export async function alertAccountInReview(ownerId) {
	if (!isCloud()) return;
	try {
		await connectDb();
		const account = await Account.findOne({ ownerId }).select({ review: 1 }).lean();
		if (getReviewState(account) !== "pending_review") return;
		await sendAlert({
			accountId: null,
			key: `account-review:${account._id}`,
			title: "New account to review",
			detail: `Account ${account._id} signed up: its campaigns wait for your review.`,
			action: "Approve it, put it on probation or reject it on the admin page.",
			path: `/admin?account=${account._id}#review`,
			cooldownMinutes: 0,
		});
	} catch (error) {
		log.error("review", "Could not alert the new account", error);
	}
}

function readDailyLimit(value) {
	if (value === undefined) return undefined;
	const text = String(value ?? "").replaceAll(",", "").trim();
	if (!text) return null;
	const number = Number(text);
	return Number.isInteger(number) && number >= 0 ? number : Number.NaN;
}

// An admin's decision, or what decides for them (by: the admin's email, or the decider's name). state: approved,
// probation or rejected. reason: what the owner reads when it's rejected, which needs one; a note otherwise. dailyLimit:
// the campaign emails a day on probation (null: PROBATION's, undefined: as it was). Rejecting blocks the account;
// approving or putting on probation lifts the review's own block, never another. The owner hears of each change.
// Every decision but the probation ramp's own (by: RAMP_DECIDER, lib/probation-ramp.js) restarts the ramp, keeping who
// made it, and one that sets a daily cap pins it there. The ramp, and the automatic assessment (AI_DECIDER) after a later
// import, send an account back to pending_review, with detail, the owner's text on why. rampSince: the ramp's start the
// caller read, so a decision since then wins over it. ifState: decides only from that state, so a decision since the
// caller read it wins (the automatic assessment). reasons and score: what the assessment saw, kept in the history for
// the admins.
// { ok: true, state, previous } or { error }.
export async function decideReview({ accountId, state, reason = "", by, dailyLimit, detail, rampSince, ifState, reasons, score }) {
	if (!isCloud()) return { error: "A self-hosted server doesn't review accounts" };
	const isRamp = by === RAMP_DECIDER;
	const canQueue = isRamp || by === AI_DECIDER;
	if (!(canQueue ? [...REVIEW_DECISIONS, "pending_review"] : REVIEW_DECISIONS).includes(state)) return { error: "Approve, put on probation or reject" };
	const limit = readDailyLimit(dailyLimit);
	if (Number.isNaN(limit)) return { error: "Use a whole number of emails a day, or leave it empty for the default" };
	const text = String(reason ?? "").trim().slice(0, MAX_REVIEW_REASON_LENGTH);
	if (state === "rejected" && !text) return { error: "Give a reason: its owner reads it" };

	await connectDb();
	const account = await Account.findById(accountId).select({ review: 1, status: 1, pausedBy: 1 }).lean();
	if (!account) return { error: "Account not found" };
	const previous = getReviewState(account);
	if (ifState && previous !== ifState) return { error: "The review changed since" };
	if (previous === state && (state !== "probation" || limit === undefined)) return { error: `Already ${state.replace("_", " ")}` };

	const at = new Date();
	const set = {
		"review.state": state,
		"review.decidedBy": by,
		"review.decidedAt": at,
		...(typeof limit === "number" && { "review.dailyLimit": limit }),
		...(state === "pending_review" && { "review.queuedAt": at }),
		...(!isRamp && { "review.ramp": { since: at, by, isPinned: typeof limit === "number" } }),
	};
	const unset = { ...(!text && { "review.reason": 1 }), ...(limit === null && { "review.dailyLimit": 1 }) };
	if (text) set["review.reason"] = text;
	const entry = {
		state,
		...(text && { reason: text }),
		by,
		...(typeof limit === "number" && { dailyLimit: limit }),
		...(reasons?.length > 0 && { reasons }),
		...(Number.isFinite(score) && { score }),
		at,
	};
	const { matchedCount } = await Account.updateOne(
		{ _id: account._id, ...((isRamp || ifState) && { "review.state": previous }), ...(rampSince !== undefined && { "review.ramp.since": rampSince }) },
		{
			$set: set,
			...(Object.keys(unset).length > 0 && { $unset: unset }),
			$push: { "review.history": { $each: [entry], $slice: -HISTORY_KEPT } },
		}
	);
	if (!matchedCount) return { error: "The review changed since" };
	log.info("review", `Account ${account._id}: ${previous} -> ${state}`, { accountId: String(account._id) });

	if (state === "rejected") await blockAccount(account._id, { reason: text, by: "review" });
	else if (account.status === "paused" && account.pausedBy === "review") {
		try {
			await unblockAccount(account._id, { isReview: true });
		} catch (error) {
			log.error("review", `Account ${account._id} is ${state} but still blocked`, error);
			return { error: `It's ${state.replace("_", " ")}, but still blocked: ${error.message}` };
		}
	}
	if (previous !== state) {
		const dailyEmails = limit === undefined ? getProbationLimit(account) : (limit ?? PROBATION.dailyRecipients);
		await alertOwner(account._id, { state, previous, reason: text, limit: dailyEmails, detail, isAutomatic: by === AI_DECIDER });
	}
	return { ok: true, state, previous };
}

// What the owner reads (their emails, the bell): approved, with probation's daily emails while it lasts; limited to
// them after being approved; rejected, with the reason, and when the automatic assessment rejected it, that a person
// reviews it on request (GDPR art. 22); or back in review after a bad send on probation, with why.
async function alertOwner(accountId, { state, previous, reason, limit, detail, isAutomatic = false }) {
	if (state === "pending_review") {
		await sendAlert({
			accountId,
			key: "account-in-review",
			title: ownerText("alerts.accountInReview.title"),
			detail: detail ?? ownerText("alerts.accountInReview.detail"),
			action: ownerText("alerts.accountInReview.action"),
			path: "/campaigns",
			cooldownMinutes: 0,
			isUrgent: true,
		});
		return;
	}
	if (state === "rejected") {
		await sendAlert({
			accountId,
			key: "account-rejected",
			title: ownerText("alerts.accountRejected.title"),
			detail: ownerText("alerts.accountRejected.detail", {
				reason: isAutomatic ? ownerText("alerts.accountRejected.automatic") : `${reason.replace(/\.$/, "")}. `,
			}),
			action: ownerText(isAutomatic ? "alerts.accountRejected.automaticAction" : "alerts.accountRejected.action"),
			path: "/",
			cooldownMinutes: 0,
			isUrgent: true,
		});
		return;
	}
	if (state === "probation" && previous === "approved") {
		await sendAlert({
			accountId,
			key: "account-probation",
			title: ownerText("alerts.accountProbation.title"),
			detail: ownerText("alerts.accountProbation.detail", { limit }),
			path: "/campaigns",
			cooldownMinutes: 0,
		});
		return;
	}
	await sendAlert({
		accountId,
		key: "account-approved",
		title: ownerText("alerts.accountApproved.title"),
		detail:
			state === "probation"
				? ownerText("alerts.accountApproved.probation", { limit })
				: ownerText(previous === "probation" ? "alerts.accountApproved.full" : "alerts.accountApproved.detail"),
		path: "/campaigns",
		cooldownMinutes: 0,
	});
}

// The accounts waiting for a decision, oldest first, as the admin list has them, with their newsletters' names and
// addresses and what they answered at /welcome.
export async function listReviewQueue({ limit = QUEUE_SHOWN } = {}) {
	if (!isCloud()) return [];
	const accounts = await listAccountsForAdmin({ reviewState: "pending_review", limit });
	if (accounts.length === 0) return [];
	const newsletters = await Newsletter.find({ accountId: { $in: accounts.map(({ _id }) => _id) } })
		.select({ accountId: 1, name: 1, slug: 1, fromEmail: 1 })
		.sort({ _id: 1 })
		.setOptions({ crossAccount: true })
		.lean();
	return accounts.map((account) => ({
		...account,
		newsletters: newsletters.filter(({ accountId }) => accountId.equals(account._id)).map(({ _id, name, fromEmail }) => ({ _id, name, fromEmail })),
	}));
}

export function countReviewQueue() {
	if (!isCloud()) return 0;
	return Account.countDocuments({ "review.state": "pending_review" });
}
