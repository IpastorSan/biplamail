import "server-only";
import { decideReview } from "@/lib/account-review";
import { getProbationLimit } from "@/lib/account-review-rules";
import { sendAlert } from "@/lib/alerts";
import { isCloud } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { log } from "@/lib/log";
import { ownerText } from "@/lib/owner-text";
import { RAMP_DECIDER, describeBadSend, getNextProbationLimit, isReadyToApprove, judgeProbationSend } from "@/lib/probation-ramp-rules";
import Account from "@/models/Account";
import Campaign from "@/models/Campaign";

// Probation grows with healthy sends and shrinks with bad ones (PROBATION_RAMP in lib/config.js), every hour from
// app/api/cron/hourly: each campaign an account on probation started since its ramp began is judged once
// (lib/probation-ramp-rules.js). Healthy: the daily cap doubles, and enough of them approve the account. Weak: it halves.
// Bad: the account goes back to the review's queue and the admins hear of it. Its decisions go through decideReview as
// RAMP_DECIDER, into the review's history. An admin's decision wins: it restarts the ramp, and one that sets a daily cap
// pins it there, so only a bad send still moves the account, back to review, until the next admin decision.

const JUDGED_STATUSES = ["sending", "paused", "sent"];

// What it did, by account: { judged, review, approved, limit }.
export async function rampProbation(now = new Date()) {
	if (!isCloud()) return { skipped: "self-hosted" };
	await connectDb();
	const accounts = await Account.find({ "review.state": "probation" }).select({ review: 1 }).lean();
	const done = { accounts: accounts.length, judged: 0, review: 0, approved: 0, limit: 0 };
	for (const account of accounts) {
		try {
			const result = await rampAccount(account, now);
			for (const key of ["judged", "review", "approved", "limit"]) done[key] += result[key] ?? 0;
		} catch (error) {
			log.error("probation-ramp", `Could not judge account ${account._id}'s sends`, error);
		}
	}
	return done;
}

// An account on probation since before the ramp: its ramp starts at its last decision.
async function getRampStart(account, now) {
	const since = account.review?.ramp?.since;
	if (since) return { since, isPinned: account.review.ramp.isPinned === true };
	const start = account.review?.decidedAt ?? now;
	await Account.updateOne({ _id: account._id, "review.ramp.since": { $exists: false } }, { $set: { "review.ramp": { since: start, isPinned: false } } });
	return { since: start, isPinned: false };
}

async function rampAccount(account, now) {
	const { since, isPinned } = await getRampStart(account, now);
	const campaigns = await Campaign.find({
		accountId: account._id,
		startedAt: { $gte: since },
		status: { $in: JUDGED_STATUSES },
		"probationCheck.verdict": { $exists: false },
		"stats.sent": { $gt: 0 },
	})
		.select({ status: 1, finishedAt: 1, stats: 1, lastChance: 1 })
		.sort({ startedAt: 1 })
		.lean();
	const result = { judged: 0 };
	let limit = getProbationLimit(account);
	for (const campaign of campaigns) {
		const judged = judgeProbationSend(campaign, now);
		if (!judged) continue;
		const { modifiedCount } = await Campaign.updateOne(
			{ accountId: account._id, _id: campaign._id, "probationCheck.verdict": { $exists: false } },
			{ $set: { probationCheck: { verdict: judged.verdict, at: now } } }
		);
		if (!modifiedCount) continue;
		result.judged += 1;
		const decide = (decision) => decideReview({ accountId: account._id, by: RAMP_DECIDER, rampSince: since, ...decision });

		if (judged.verdict === "bad") {
			const why = describeBadSend(judged);
			const decided = await decide({
				state: "pending_review",
				reason: `Campaign ${campaign._id}: ${why}`,
				detail: ownerText("alerts.accountInReview.bad", { metric: judged.metric, rate: judged.rate, limit: judged.limit }),
			});
			if (decided.ok) await alertAdmins(account._id, campaign._id, why);
			return { ...result, review: decided.ok ? 1 : 0 };
		}
		if (isPinned || judged.verdict === "small") continue;

		if (judged.verdict === "healthy") {
			const healthy = await countHealthySends(account._id, since);
			if (isReadyToApprove(healthy)) {
				const decided = await decide({ state: "approved", reason: `${healthy.healthySends} healthy sends on probation, ${healthy.sent} emails` });
				return { ...result, approved: decided.ok ? 1 : 0 };
			}
		}
		const next = getNextProbationLimit(limit, judged.verdict);
		if (next === limit) continue;
		const decided = await decide({ state: "probation", dailyLimit: next, reason: `Campaign ${campaign._id}: ${judged.verdict} send` });
		if (!decided.ok) return result;
		limit = next;
		result.limit = 1;
	}
	return result;
}

async function countHealthySends(accountId, since) {
	const campaigns = await Campaign.find({ accountId, startedAt: { $gte: since }, "probationCheck.verdict": "healthy" }).select({ stats: 1, lastChance: 1 }).lean();
	const sent = campaigns.reduce((total, { stats, lastChance }) => total + (stats?.sent ?? 0) + (lastChance?.sent ?? 0), 0);
	return { healthySends: campaigns.length, sent };
}

// The account waits in the review's queue again, its owner told why (lib/account-review.js).
async function alertAdmins(accountId, campaignId, why) {
	await sendAlert({
		accountId: null,
		key: `account-back-in-review:${accountId}`,
		title: "Account on probation back in review",
		detail: `Account ${accountId}, campaign ${campaignId}: ${why}. Its campaigns wait for your review again.`,
		action: "Approve it, put it back on probation or reject it on the admin page.",
		path: `/admin?account=${accountId}#review`,
		cooldownMinutes: 0,
	});
}
