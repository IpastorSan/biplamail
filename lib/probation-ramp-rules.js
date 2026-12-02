import { PROBATION_RAMP } from "./config.js";
import { formatRate, getRateName } from "./rate-levels.js";

// How one campaign of an account on probation is judged (PROBATION_RAMP in lib/config.js), and what it does to its daily
// cap. lib/probation-ramp.js runs it.

// Who decides for the ramp in the account review (lib/account-review.js): what review.decidedBy and its history say.
export const RAMP_DECIDER = "auto";
export const RAMP_VERDICTS = ["bad", "healthy", "weak", "small"];

const HOUR_MS = 60 * 60 * 1000;
const BAD_METRICS = [
	{ metric: "bounce", count: "bounced", rate: "bounceRate", min: "minBounces" },
	{ metric: "complaint", count: "complained", rate: "complaintRate", min: "minComplaints" },
	{ metric: "refusal", count: "refused", rate: "refusalRate", min: "minRefusals" },
];

// The issue's emails and its last-chance emails, which go to the least engaged contacts, so their bounces, complaints and
// refusals count too. Opens are the issue's own.
function countSend({ stats = {}, lastChance = {} }) {
	const total = (key) => (stats[key] ?? 0) + (lastChance[key] ?? 0);
	return { sent: total("sent"), bounced: total("bounced"), complained: total("complained"), refused: total("refused"), issueSent: stats.sent ?? 0, opened: stats.opened ?? 0 };
}

// A campaign's verdict: { verdict, metric, rate, limit }, metric, rate and limit only for "bad", or null while it's too
// soon to tell. bad: over a bad level, which bounces, complaints and refusals reach at any time and opens only once
// they're in. healthy, weak (neither healthy nor bad) or small (fewer than minSent emails): only judgeAfterHours after its
// last email went out.
export function judgeProbationSend(campaign, now = new Date()) {
	const counts = countSend(campaign);
	if (counts.sent === 0) return null;
	const { bad, healthy } = PROBATION_RAMP;
	for (const { metric, count, rate, min } of BAD_METRICS) {
		if (counts[count] >= bad[min] && counts[count] / counts.sent > bad[rate]) return { verdict: "bad", metric, rate: counts[count] / counts.sent, limit: bad[rate] };
	}
	const finishedAt = campaign.finishedAt ? new Date(campaign.finishedAt) : null;
	if (campaign.status !== "sent" || !finishedAt || now - finishedAt < PROBATION_RAMP.judgeAfterHours * HOUR_MS) return null;

	const openRate = counts.issueSent > 0 ? counts.opened / counts.issueSent : 0;
	if (counts.issueSent >= bad.minSentForOpens && openRate < bad.openRate) return { verdict: "bad", metric: "open", rate: openRate, limit: bad.openRate };
	if (counts.sent < PROBATION_RAMP.minSent) return { verdict: "small" };
	const isHealthy = counts.bounced / counts.sent <= healthy.bounceRate && counts.refused / counts.sent <= healthy.refusalRate && openRate >= healthy.openRate;
	return { verdict: isHealthy ? "healthy" : "weak" };
}

// The daily cap after a verdict: doubled after a healthy send, up to maxDailyLimit; halved after a weak one, down to
// minDailyLimit. Never lower after a healthy send, nor higher after a weak one.
export function getNextProbationLimit(limit, verdict) {
	const { growth, shrink, minDailyLimit, maxDailyLimit } = PROBATION_RAMP;
	if (verdict === "healthy") return Math.max(limit, Math.min(maxDailyLimit, limit * growth));
	if (verdict === "weak") return Math.min(limit, Math.max(minDailyLimit, Math.floor(limit * shrink)));
	return limit;
}

// healthySends and sent: the healthy sends since the ramp started, and their emails.
export function isReadyToApprove({ healthySends, sent }) {
	return healthySends >= PROBATION_RAMP.approveAfter.healthySends && sent >= PROBATION_RAMP.approveAfter.sent;
}

// "Bounce rate of 3.00% (probation's limit 2.00%)", for the admins and the review's history.
export function describeBadSend({ metric, rate, limit }) {
	const name = metric === "open" ? "open rate" : getRateName(metric);
	const verb = metric === "open" ? "minimum" : "limit";
	return `${name[0].toUpperCase()}${name.slice(1)} of ${formatRate(rate)} (probation's ${verb} ${formatRate(limit)})`;
}
