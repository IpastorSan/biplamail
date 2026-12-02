import "server-only";
import { getTeamAccess } from "@/lib/account-scope";
import { ERROR_CODES } from "@/lib/account-state";
import { actionError, toActionError } from "@/lib/actions/errors";
import { runAction } from "@/lib/actions/run-action";
import { requireAccount } from "@/lib/auth";
import { translateMessage } from "@/lib/error-words";
import { createLocaleFormat, createT } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
import { getSelectedNewsletter } from "@/lib/selected-newsletter";

const UPGRADE_CODES = new Set(Object.values(ERROR_CODES));
// The owner's plan and account aren't the team's to change: their toast says who can, without the paywall.
const OWNER_NEEDED = {
	[ERROR_CODES.subscriptionRequired]: { message: "This newsletter's owner needs a plan for this", key: "ownerNeeded.plan" },
	[ERROR_CODES.accountBlocked]: { message: "This newsletter's account is paused for now: its owner knows why", key: "ownerNeeded.blocked" },
	[ERROR_CODES.accountInReview]: { message: "This newsletter's account is in review: its campaigns go out once it's approved", key: "ownerNeeded.review" },
	[ERROR_CODES.accountRejected]: { message: "This newsletter's account wasn't approved: its owner knows why", key: "ownerNeeded.rejected" },
	[ERROR_CODES.probationLimit]: {
		message: "This newsletter's account sends a limited number of emails a day for now: send to fewer contacts, or later",
		key: "ownerNeeded.probation",
	},
	[ERROR_CODES.planLimitEmails]: {
		message: "This newsletter's plan has no emails left this month: its owner can upgrade it",
		key: "ownerNeeded.emails",
	},
	[ERROR_CODES.planLimitSubscribers]: {
		message: "This newsletter's plan is over its subscribers: its owner can upgrade it",
		key: "ownerNeeded.subscribers",
	},
};
const ZOD_LIMITS = { string: "Length", array: "Count", set: "Count" };

// Every dashboard server action goes through here, so the dashboard runs exactly what an API key runs, in the account
// of the newsletter it has open (lib/selected-newsletter.js): the user's own, or one a team shares with them, with what
// their role there allows. An account without a plan runs only the actions marked tryWithoutPlan; the others fail with
// subscription_required, which opens the paywall. Failures come back as { failure: { code, message } }: a thrown error
// would replace the page with the error boundary.
export async function runDashboardAction(name, input) {
	const { user, account } = await getSelectedNewsletter();
	return run(name, { account, user, input });
}

// What the user does for their own account whichever newsletter is open: billing, and adding a newsletter of their own.
export async function runAccountAction(name, input) {
	const { user, account } = await requireAccount();
	return run(name, { account, user, input });
}

async function run(name, { account, user, input }) {
	try {
		return { output: await runAction(name, { account, user, input, via: "dashboard" }) };
	} catch (error) {
		const owner = getTeamAccess(account) ? OWNER_NEEDED[error?.code] : null;
		return { failure: await toDashboardFailure(owner ? actionError("forbidden", owner.message, owner.key) : error) };
	}
}

// What the dashboard shows for a failed action, { code, message }: the API's code, and its message in the user's
// language. English keeps the API's own words; another language takes them from messages/<locale>/errors.json, by the
// key the error carries (lib/actions/errors.js actionError), its code, its schema issues or its English
// (lib/error-words.js), and keeps the English for the rest.
export async function toDashboardFailure(error) {
	const failure = toActionError(error);
	const locale = await getLocale();
	if (locale === "en") return failure;
	const { messageKey, messageValues, issues } = failure.code === error?.code ? error : {};
	return { ...failure, message: translateFailure({ ...failure, messageKey, messageValues, issues }, locale) };
}

function translateFailure({ code, message, messageKey, messageValues, issues }, locale) {
	const t = createT(locale, "errors");
	if (messageKey) return t(messageKey, withLocaleValues(messageValues, locale));
	if (code === "internal_error") return t("internal");
	if (issues?.length) return issues.map((issue) => translateIssue(t, issue)).join("; ");
	return translateMessage(t, message);
}

// A rate limit's window in the locale's words, "an hour" -> "por hora".
function withLocaleValues(values, locale) {
	if (!values?.window) return values;
	return { ...values, window: createLocaleFormat(locale).formatWindow(values.window) };
}

// One of zod's issues, as formatIssues (lib/actions/errors.js) writes it: the field's path, then what's wrong with it.
function translateIssue(t, issue) {
	const message = translateZodMessage(t, issue);
	return issue.path?.length > 0 ? t("withField", { field: issue.path.join("."), message }) : message;
}

function translateZodMessage(t, { code, origin, minimum, maximum, format, values, message, expected }) {
	const limit = ZOD_LIMITS[origin] ?? "Value";
	if (code === "too_small") return origin === "string" && Number(minimum) === 1 ? t("zod.empty") : t(`zod.min${limit}`, { minimum: Number(minimum) });
	if (code === "too_big") return t(`zod.max${limit}`, { maximum: Number(maximum) });
	if (code === "invalid_type") return /received undefined$/.test(message) ? t("zod.required") : t("zod.type", { expected: t.has(`zod.types.${expected}`) ? t(`zod.types.${expected}`) : String(expected) });
	if (code === "invalid_format") return t(format === "email" ? "zod.email" : format === "url" ? "zod.url" : "zod.format");
	if (code === "invalid_value" && values?.length) return t("zod.oneOf", { values: values.join(", ") });
	return code === "custom" ? translateMessage(t, message) : t("zod.invalid");
}

// A message a successful action answers with, like check_domain's dnsProblem, in the user's language (lib/error-words.js).
export async function toDashboardWords(message) {
	const locale = await getLocale();
	return locale === "en" ? message : translateMessage(createT(locale, "errors"), message);
}

// A dashboard server action's own refusal, { error }, in the user's language: errors.<key> in messages/<locale>/errors.json.
export async function toActionMessage(key, values) {
	return { error: createT(await getLocale(), "errors")(key, values) };
}

// What toasts show. Plan and account codes stay, so the toast can link to billing.
export function toFormError({ code, message }) {
	return { error: message, ...(UPGRADE_CODES.has(code) && { code }) };
}

// Billing's failures go back to the billing page, which says what happened from ?error=.
export function toBillingError({ code }) {
	if (code === ERROR_CODES.accountBlocked) return "blocked";
	return code === "rate_limited" ? "rate_limited" : "stripe";
}
