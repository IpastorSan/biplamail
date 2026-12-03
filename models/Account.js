import mongoose from "mongoose";
import { guardJoins } from "../lib/account-scope.js";
import { ASSESSMENT_SOURCES, ASSESSMENT_TRIGGERS, ASSESSMENT_VERDICTS } from "../lib/account-assessment-rules.js";
import { REVIEW_STATES } from "../lib/account-review-rules.js";
import { FIELD_TYPE_IDS } from "../lib/contact-fields.js";
import { INTERVALS, PLAN_IDS } from "../lib/plans.js";

export const ACCOUNT_STATUSES = ["active", "paused"];
export const BLOCK_SOURCES = ["admin", "rates", "campaign", "slice", "trap", "ses", "postshiba", "gmail", "review"];

const accountSchema = new mongoose.Schema(
	{
		// The Better Auth user who signed up. One user per account at launch.
		ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
		// Written by the Stripe webhook (lib/billing.js) and the checkout return, never from a form.
		plan: { type: String, enum: PLAN_IDS },
		interval: { type: String, enum: INTERVALS },
		stripeCustomerId: { type: String },
		stripeSubscriptionId: { type: String },
		subscriptionStatus: { type: String },
		currentPeriodStart: { type: Date },
		currentPeriodEnd: { type: Date },
		cancelAt: { type: Date },
		// When Biplamail paused the plan's billing because the account is blocked (lib/billing-pause.js): Stripe keeps the
		// subscription active and voids its renewals until unblocking resumes it. A pause set by hand in Stripe isn't here.
		billingPausedAt: { type: Date },
		// While the hourly check ends the plan of an account blocked too long (lib/billing-pause.js): unblocking waits
		// for it, so a plan never ends on an unblocked account.
		planEndingAt: { type: Date },
		// Emails sent this month of the paid period (lib/usage-period.js): every kind counts. welcomePausedAt: when the
		// month's first welcome email was skipped for want of emails left, which told the owner; a new month clears it.
		usage: {
			emailsSent: { type: Number, default: 0 },
			periodStart: { type: Date },
			periodEnd: { type: Date },
			anchor: { type: Date },
			paidThrough: { type: Date },
			welcomePausedAt: { type: Date },
		},
		// The campaign emails sends on probation are writing right now (lib/sending.js holdProbationEmails), and when one
		// last held some.
		probationHold: {
			count: { type: Number, default: undefined },
			at: { type: Date },
		},
		// "paused" is a blocked account (lib/account-blocks.js): it sends nothing, welcome and confirmation emails
		// included, and refuses every change but stopping things, until an admin unblocks it. pauseReason is what its
		// owner sees.
		status: { type: String, enum: ACCOUNT_STATUSES, default: "active" },
		pausedAt: { type: Date },
		pauseReason: { type: String, trim: true },
		// admin: by hand. rates: the 7-day check (lib/account-health.js). campaign: a send's own rates. slice: a first
		// send's slice (lib/first-send.js). trap: a bounce from a spam trap. ses, postshiba: the provider stopped the
		// account's tenant. gmail: Gmail's spam rate in Google Postmaster Tools (lib/postmaster.js). review: the account
		// review rejected it (lib/account-review.js).
		pausedBy: { type: String, enum: BLOCK_SOURCES },
		// The last time an admin unblocked it: the bounces and complaints of the emails sent before, and Gmail's data on the
		// days up to then, don't block it again.
		unblockedAt: { type: Date },
		// Biplamail Cloud's review of a new account before its campaigns go out (lib/account-review.js), apart from its
		// billing and its blocks: without a state it's from before the review, and approved (lib/account-review-rules.js).
		// reason: what its owner reads when it's rejected. decidedBy: the admin's email, or what decided it. dailyLimit: the
		// campaign emails a day on probation, instead of PROBATION's. signals: what the review read about the account.
		// ramp: since when the probation ramp (lib/probation-ramp.js) judges its sends, the last decision not its own, who
		// made that decision, and whether it set a daily cap of its own, which the ramp then leaves as it is. history: every state it
		// had, oldest first, with the daily cap a decision set, and the assessment's reasons and score.
		review: {
			state: { type: String, enum: REVIEW_STATES },
			reason: { type: String, trim: true },
			decidedBy: { type: String, trim: true },
			decidedAt: { type: Date },
			queuedAt: { type: Date },
			dailyLimit: { type: Number, min: 0 },
			signals: { type: mongoose.Schema.Types.Mixed },
			ramp: {
				since: { type: Date },
				by: { type: String, trim: true },
				isPinned: { type: Boolean },
			},
			// The automatic assessment's last run (lib/account-assessment.js): running while it goes on, then its verdict,
			// what decided it (lib/account-assessment-rules.js ASSESSMENT_SOURCES), the AI's risk score, its reasons for the
			// admins, the hard rules that applied and why the AI couldn't answer. addresses and flags: the imported addresses
			// and risk flags it read, which a later import is measured against (lib/account-assessment-rules.js getReassessment).
			assessment: {
				status: { type: String, enum: ["running", "done"] },
				trigger: { type: String, enum: ASSESSMENT_TRIGGERS },
				startedAt: { type: Date },
				addresses: { type: Number },
				flags: { type: [String], default: undefined },
				verdict: { type: String, enum: ASSESSMENT_VERDICTS },
				source: { type: String, enum: ASSESSMENT_SOURCES },
				score: { type: Number },
				reasons: { type: [String], default: undefined },
				rules: { type: [String], default: undefined },
				model: { type: String },
				failure: { type: String },
				at: { type: Date },
			},
			history: {
				type: [
					{
						_id: false,
						state: { type: String, enum: REVIEW_STATES, required: true },
						reason: { type: String, trim: true },
						by: { type: String, trim: true },
						dailyLimit: { type: Number },
						reasons: { type: [String], default: undefined },
						score: { type: Number },
						at: { type: Date, required: true },
					},
				],
				default: undefined,
			},
		},
		// The account's SES tenant and configuration set, created when its plan starts (lib/email-provider/ses.js).
		ses: {
			tenantName: { type: String },
			tenantArn: { type: String },
			configurationSet: { type: String },
			provisionedAt: { type: Date },
			// Last status SES reported through EventBridge: ENABLED, DISABLED or REINSTATED.
			tenantStatus: { type: String },
			tenantStatusAt: { type: Date },
			lastFinding: { type: String },
		},
		// The account's PostShiba tenant (slug mc-<accountId>) and SMTP credentials, created when its plan starts
		// (lib/email-provider/postshiba.js).
		postshiba: {
			tenantId: { type: String },
			tenantSlug: { type: String },
			// active, suspended (with the account's pause) or operator_hold (PostShiba's abuse team paused it).
			tenantStatus: { type: String },
			tenantStatusAt: { type: Date },
			provisionedAt: { type: Date },
			// Campaigns go out over HTTP inject with this login. PostShiba shows the password once; it's stored
			// AES-256-GCM encrypted (lib/credentials.js) and only read where a send needs it.
			bulkCredential: {
				credentialId: { type: String },
				username: { type: String },
				password: { type: String, select: false },
				clusterId: { type: String },
			},
			// POST /sends needs a live credential for the tenant on the transactional cluster, not its password.
			transactionalCredential: {
				credentialId: { type: String },
				clusterId: { type: String },
			},
		},
		// The last account-level check on recent sends.
		health: {
			checkedAt: { type: Date },
			sent: { type: Number },
			delivered: { type: Number },
			bounceRate: { type: Number },
			complaintRate: { type: Number },
		},
		// What the account answered at /welcome (lib/onboarding.js): listSize picks the plan the paywall shows first.
		// checklistDismissedAt and checklistFinishedAt are from before each newsletter had its own get-started panel
		// (lib/get-started.js): nothing sets them now, and the panel stays hidden for the newsletters the account had then.
		onboarding: {
			listSize: { type: String, trim: true },
			listSource: { type: String, trim: true },
			completedAt: { type: Date },
			checklistDismissedAt: { type: Date },
			checklistFinishedAt: { type: Date },
		},
		// The changelog entries, by id, its owner closed the dashboard's what's new card on: Biplamail Cloud's WhatsNew
		// site extension (components/SiteExtensions.jsx) only lists the others.
		changelog: {
			seen: { type: [String], default: undefined },
		},
		// The timezone its newsletters' summary emails go out in (lib/summary.js), saved from its owner's browser by the
		// dashboard. How often each one comes is the newsletter's (notifications.summary).
		summary: {
			timeZone: { type: String },
		},
		// Where its owner's test emails go when they don't name addresses, saved from a test (lib/test-recipients.js):
		// without, the owner's own address. A team member's are on their membership.
		testRecipients: { type: [String], default: undefined },
		// The fields its contacts can hold besides a first name and tags, shared by its newsletters (lib/contact-fields.js).
		// Each contact keeps its values under fields.<key>; deleting a field here leaves them on the contacts.
		contactFields: {
			type: [
				{
					_id: false,
					key: { type: String, required: true },
					label: { type: String, required: true, trim: true },
					type: { type: String, enum: FIELD_TYPE_IDS, required: true },
					createdAt: { type: Date },
				},
			],
			default: undefined,
		},
		// Set by an admin; they replace the plan's numbers.
		limitOverrides: {
			emailsPerMonth: { type: Number, min: 0 },
			subscribers: { type: Number, min: 0 },
		},
		// A free plan an admin gave from /admin (lib/billing.js grantFreePlan): the plan's limits without Stripe, from
		// grantedAt until `until`, or with no end. Ending it sets `until`. by: the admin's email.
		comp: {
			plan: { type: String, enum: PLAN_IDS },
			grantedAt: { type: Date },
			until: { type: Date },
			by: { type: String, trim: true },
		},
		// The owner deleted the account (lib/account-deletion.js): it stopped at once, and its data goes for good at
		// purgeAt unless they sign in and restore it before. Once the purge has started, it can't be restored.
		deletion: {
			requestedAt: { type: Date },
			purgeAt: { type: Date },
			purgeStartedAt: { type: Date },
		},
	},
	{ timestamps: true }
);

accountSchema.index(
	{ stripeCustomerId: 1 },
	{ unique: true, partialFilterExpression: { stripeCustomerId: { $type: "string" } } }
);
accountSchema.index({ stripeSubscriptionId: 1 }, { partialFilterExpression: { stripeSubscriptionId: { $type: "string" } } });
accountSchema.index({ createdAt: -1 });
// The account review's queue (lib/account-review.js), oldest first.
accountSchema.index({ "review.state": 1, "review.queuedAt": 1, createdAt: 1 }, { partialFilterExpression: { "review.state": "pending_review" } });
accountSchema.index({ "ses.tenantName": 1 }, { unique: true, partialFilterExpression: { "ses.tenantName": { $type: "string" } } });
accountSchema.index({ "postshiba.tenantSlug": 1 }, { unique: true, partialFilterExpression: { "postshiba.tenantSlug": { $type: "string" } } });

accountSchema.plugin(guardJoins);

export default mongoose.models.Account || mongoose.model("Account", accountSchema);
