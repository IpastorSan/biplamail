import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { LIMITS, PROBATION, PROBATION_RAMP } from "../lib/config.js";
import { getNextProbationLimit, isReadyToApprove, judgeProbationSend } from "../lib/probation-ramp-rules.js";
import { as, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";

// The probation ramp (lib/probation-ramp.js): healthy sends raise an account's daily cap and approve it, weak ones lower
// it, bad ones send it back to review, and an admin's decision always wins.

const HOUR_MS = 60 * 60 * 1000;
const NOW = new Date("2026-12-10T12:00:00Z");
const settled = new Date(NOW.getTime() - (PROBATION_RAMP.judgeAfterHours + 1) * HOUR_MS);

function send(stats, { status = "sent", finishedAt = settled, lastChance = {} } = {}) {
	return { status, finishedAt, stats: { delivered: stats.sent, ...stats }, lastChance };
}

describe("judging a send on probation", () => {
	test("bounces, complaints and refusals send it back as soon as they're over a bad level, opens only once they're in", () => {
		const sending = { status: "sending", finishedAt: null };
		assert.equal(judgeProbationSend(send({ sent: 1000, bounced: 5, opened: 0 }, sending), NOW), null);
		assert.deepEqual(judgeProbationSend(send({ sent: 1000, bounced: 25, opened: 0 }, sending), NOW), { verdict: "bad", metric: "bounce", rate: 0.025, limit: PROBATION_RAMP.bad.bounceRate });
		assert.equal(judgeProbationSend(send({ sent: 1000, complained: 2 }, sending), NOW).metric, "complaint");
		assert.equal(judgeProbationSend(send({ sent: 1000, refused: 11 }, sending), NOW).metric, "refusal");
		// One complaint is never enough, whatever the rate.
		assert.equal(judgeProbationSend(send({ sent: 200, complained: 1, opened: 100 }), NOW).verdict, "healthy");
		// Last-chance emails' bounces count too.
		assert.equal(judgeProbationSend(send({ sent: 300, bounced: 2 }, { ...sending, lastChance: { sent: 100, bounced: 8 } }), NOW).metric, "bounce");

		const recent = { finishedAt: new Date(NOW.getTime() - (PROBATION_RAMP.judgeAfterHours - 1) * HOUR_MS) };
		assert.equal(judgeProbationSend(send({ sent: 1000, opened: 0 }, recent), NOW), null, "opens are still arriving");
		assert.deepEqual(judgeProbationSend(send({ sent: 1000, opened: 20 }), NOW), { verdict: "bad", metric: "open", rate: 0.02, limit: PROBATION_RAMP.bad.openRate });
		assert.equal(judgeProbationSend(send({ sent: 400, opened: 0 }), NOW).verdict, "weak", "too few emails for opens alone to send it back");
	});

	test("healthy, weak or too small to tell", () => {
		assert.equal(judgeProbationSend(send({ sent: 1000, bounced: 5, refused: 3, opened: 300 }), NOW).verdict, "healthy");
		assert.equal(judgeProbationSend(send({ sent: 1000, bounced: 15, opened: 300 }), NOW).verdict, "weak");
		assert.equal(judgeProbationSend(send({ sent: 1000, opened: 60 }), NOW).verdict, "weak");
		assert.equal(judgeProbationSend(send({ sent: PROBATION_RAMP.minSent - 1, opened: 50 }), NOW).verdict, "small");
		assert.equal(judgeProbationSend(send({ sent: 0 }), NOW), null);
	});

	test("its bad levels are stricter than a campaign's pause and block levels", () => {
		const { bad } = PROBATION_RAMP;
		for (const level of [LIMITS.pause, LIMITS.block]) {
			for (const [rate, min] of [["bounceRate", "minBounces"], ["complaintRate", "minComplaints"], ["refusalRate", "minRefusals"]]) {
				if (level[rate] === undefined) continue;
				assert.ok(bad[rate] < level[rate], rate);
				assert.ok(bad[min] <= level[min], min);
			}
		}
		assert.ok(PROBATION_RAMP.healthy.bounceRate < bad.bounceRate && PROBATION_RAMP.healthy.refusalRate < bad.refusalRate);
	});

	test("the cap doubles up to its most, halves down to its least, and enough healthy sends approve", () => {
		assert.equal(getNextProbationLimit(1000, "healthy"), 2000);
		assert.equal(getNextProbationLimit(PROBATION_RAMP.maxDailyLimit - 1, "healthy"), PROBATION_RAMP.maxDailyLimit);
		assert.equal(getNextProbationLimit(PROBATION_RAMP.maxDailyLimit * 2, "healthy"), PROBATION_RAMP.maxDailyLimit * 2, "never lower");
		assert.equal(getNextProbationLimit(1000, "weak"), 500);
		assert.equal(getNextProbationLimit(300, "weak"), PROBATION_RAMP.minDailyLimit);
		assert.equal(getNextProbationLimit(50, "weak"), 50, "never higher");
		assert.equal(getNextProbationLimit(1000, "small"), 1000);
		const { healthySends, sent } = PROBATION_RAMP.approveAfter;
		assert.equal(isReadyToApprove({ healthySends, sent }), true);
		assert.equal(isReadyToApprove({ healthySends: healthySends - 1, sent }), false);
		assert.equal(isReadyToApprove({ healthySends, sent: sent - 1 }), false);
	});
});

let app;
let m;
let admin;

before(async () => {
	app = await startTestApp();
	m = {
		admin: await import("../app/admin/actions.js"),
		review: await import("../lib/account-review.js"),
		ramp: await import("../lib/probation-ramp.js"),
		Account: (await import("../models/Account.js")).default,
		Alert: (await import("../models/Alert.js")).default,
		Campaign: (await import("../models/Campaign.js")).default,
	};
	admin = await signIn("admin@example.com");
});

after(() => app?.stop());

function decide(user, decision) {
	return as(admin, () => m.admin.decideReviewAction(String(user.accountId), decision));
}

async function onProbation(email, dailyLimit = "") {
	const user = await signIn(email, { isReviewed: false });
	assert.equal((await decide(user, { state: "probation", dailyLimit })).ok, true);
	return user;
}

// A campaign the account sent, its stats as given, started an hour after its ramp began and finished 49 hours ago.
async function sentCampaign(user, stats, { status = "sent", hoursAgo = PROBATION_RAMP.judgeAfterHours + 1 } = {}) {
	const finishedAt = new Date(Date.now() - hoursAgo * HOUR_MS);
	const campaign = await m.Campaign.create({
		accountId: user.accountId,
		newsletterId: new mongoose.Types.ObjectId(),
		subject: "Issue",
		status,
		startedAt: new Date(),
		...(status === "sent" && { finishedAt }),
		stats: { recipients: stats.sent, delivered: stats.sent, ...stats },
	});
	return campaign._id;
}

const loadReview = async (user) => (await m.Account.findById(user.accountId).lean()).review;
const emailsTo = (user, since) => platformEmails.slice(since).filter(({ to }) => to.includes(user.email));
const healthy = { sent: 1000, bounced: 2, opened: 300 };

describe("the probation ramp", () => {
	test("healthy sends double the cap without a word, and enough of them approve the account", async () => {
		const user = await onProbation("ramp-healthy@example.com");
		const since = platformEmails.length;
		const first = await sentCampaign(user, healthy);
		await sentCampaign(user, healthy, { hoursAgo: 1 });

		await m.ramp.rampProbation();
		let review = await loadReview(user);
		assert.deepEqual([review.state, review.dailyLimit, review.decidedBy], ["probation", PROBATION.dailyRecipients * 2, "auto"]);
		assert.deepEqual(review.history.at(-1), { state: "probation", reason: `Campaign ${first}: healthy send`, by: "auto", dailyLimit: 2000, at: review.decidedAt });
		assert.equal((await m.Campaign.findOne({ accountId: user.accountId, _id: first }).lean()).probationCheck.verdict, "healthy");
		assert.deepEqual(emailsTo(user, since), [], "a new cap alone tells nobody");

		// Judged once: the next run leaves it, and the newer one waits for its opens.
		await m.ramp.rampProbation();
		assert.equal((await loadReview(user)).dailyLimit, 2000);

		await sentCampaign(user, healthy);
		await m.ramp.rampProbation();
		assert.equal((await loadReview(user)).dailyLimit, 4000);
		await sentCampaign(user, healthy);
		await m.ramp.rampProbation();
		review = await loadReview(user);
		assert.deepEqual([review.state, review.decidedBy, review.reason], ["approved", "auto", "3 healthy sends on probation, 3000 emails"]);
		assert.deepEqual(emailsTo(user, since).map(({ subject }) => subject), ["[Biplamail] Your account is approved"]);
		assert.match(emailsTo(user, since)[0].text, /up to your plan's limits now/);
	});

	test("a weak send halves the cap, and small ones change nothing", async () => {
		const user = await onProbation("ramp-weak@example.com");
		await sentCampaign(user, { sent: 1000, bounced: 15, opened: 300 });
		const small = await sentCampaign(user, { sent: 20, opened: 10 });
		await m.ramp.rampProbation();
		const review = await loadReview(user);
		assert.deepEqual([review.state, review.dailyLimit], ["probation", PROBATION.dailyRecipients / 2]);
		assert.equal((await m.Campaign.findOne({ accountId: user.accountId, _id: small }).lean()).probationCheck.verdict, "small");
	});

	test("a bad send puts the account back in the queue at once, and its owner and the admins hear why", async () => {
		const user = await onProbation("ramp-bad@example.com");
		const since = platformEmails.length;
		const id = await sentCampaign(user, { sent: 500, bounced: 15 }, { status: "sending" });
		await m.ramp.rampProbation();

		const review = await loadReview(user);
		assert.deepEqual([review.state, review.decidedBy, review.reason], ["pending_review", "auto", `Campaign ${id}: Bounce rate of 3.00% (probation's limit 2.00%)`]);
		assert.ok(review.queuedAt >= review.decidedAt);
		assert.ok((await m.review.listReviewQueue()).some(({ _id }) => _id.equals(user.accountId)));
		const [email] = emailsTo(user, since);
		assert.equal(email.subject, "[Biplamail] Your campaigns wait for a new review");
		assert.match(email.text, /Your latest campaign had a bounce rate of 3\.00% \(limit on a new account: 2\.00%\)/);
		const alert = await m.Alert.findOne({ accountId: null, key: `account-back-in-review:${user.accountId}` }).lean();
		assert.match(alert.occurrences.at(-1).detail, /Bounce rate of 3\.00%/);

		// Back in review, the ramp leaves it alone: it only judges accounts on probation.
		await sentCampaign(user, healthy);
		await m.ramp.rampProbation();
		assert.equal((await loadReview(user)).state, "pending_review");
	});

	test("almost no opens on a sizeable list sends it back too, in its owner's language", async () => {
		const user = await onProbation("ramp-unopened@example.com");
		await mongoose.connection.db.collection("users").updateOne({ _id: user.userId }, { $set: { locale: "es" } });
		const since = platformEmails.length;
		await sentCampaign(user, { sent: 2000, opened: 10 });
		await m.ramp.rampProbation();
		assert.equal((await loadReview(user)).state, "pending_review");
		const [email] = emailsTo(user, since);
		assert.equal(email.subject, "[Biplamail] Tus campañas esperan una nueva revisión");
		assert.match(email.text, /una tasa de apertura del 0,50\s?%/);
	});

	test("an admin always wins: their decision restarts the ramp, and a cap of their own stays until the next one", async () => {
		const user = await onProbation("ramp-pinned@example.com", "1500");
		assert.deepEqual((await loadReview(user)).ramp.isPinned, true);
		await sentCampaign(user, healthy);
		await sentCampaign(user, { sent: 1000, bounced: 15, opened: 300 });
		await m.ramp.rampProbation();
		let review = await loadReview(user);
		assert.deepEqual([review.state, review.dailyLimit, review.decidedBy], ["probation", 1500, "admin@example.com"]);

		// A bad send still sends a pinned account back, and the admin can put it on probation again.
		await sentCampaign(user, { sent: 1000, complained: 3 });
		await m.ramp.rampProbation();
		assert.equal((await loadReview(user)).state, "pending_review");
		assert.equal((await decide(user, { state: "probation", dailyLimit: "" })).ok, true);
		review = await loadReview(user);
		assert.deepEqual([review.state, review.dailyLimit, review.ramp.isPinned], ["probation", undefined, false]);

		// Sends from before that decision don't count again.
		const before = await m.Campaign.create({
			accountId: user.accountId,
			newsletterId: new mongoose.Types.ObjectId(),
			subject: "Old",
			status: "sent",
			startedAt: new Date(review.ramp.since.getTime() - HOUR_MS),
			finishedAt: new Date(Date.now() - 50 * HOUR_MS),
			stats: { sent: 1000, bounced: 50 },
		});
		await m.ramp.rampProbation();
		assert.equal((await loadReview(user)).state, "probation");
		assert.equal((await m.Campaign.findOne({ accountId: user.accountId, _id: before }).lean()).probationCheck, undefined);

		// An admin's decision between the ramp's read and its write wins.
		const stale = new Date(review.ramp.since.getTime() - 1000);
		const raced = await m.review.decideReview({ accountId: user.accountId, state: "probation", dailyLimit: 9000, by: "auto", rampSince: stale });
		assert.equal(raced.error, "The review changed since");
		assert.equal((await loadReview(user)).dailyLimit, undefined);
	});

	test("an admin never sends an account back to review, and a self-hosted server has no ramp", async () => {
		const user = await onProbation("ramp-only@example.com");
		assert.equal((await decide(user, { state: "pending_review" })).error, "Approve, put on probation or reject");
		const saved = process.env.BIPLAMAIL_CLOUD;
		process.env.BIPLAMAIL_CLOUD = "";
		try {
			assert.deepEqual(await m.ramp.rampProbation(), { skipped: "self-hosted" });
		} finally {
			process.env.BIPLAMAIL_CLOUD = saved;
		}
	});
});
