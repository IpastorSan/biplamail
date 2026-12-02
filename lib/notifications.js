import "server-only";
import { scoped } from "@/lib/account-scope";
import { getAlertType } from "@/lib/alert-rules";
import { connectDb } from "@/lib/db";
import { cleanNotificationPath, getNotificationTone, joinSentences } from "@/lib/notification-rules";
import { getNewsletterPagePath } from "@/lib/newsletters";
import { hasOwnerText, translateOwnerText } from "@/lib/owner-i18n";
import { ownerText } from "@/lib/owner-text";
import { isObjectIdString } from "@/lib/validation";
import Newsletter from "@/models/Newsletter";
import Notification from "@/models/Notification";
import { log } from "@/lib/log";

export const NOTIFICATIONS_PAGE_SIZE = 20;
const SORT = { at: -1, _id: -1 };
const MAX_TITLE = 200;
const MAX_BODY = 1000;

// What the API and the tray show of a notification. locale: the dashboard's language, which says it from its texts; the
// API, and a notification from before they were kept, get its English.
export function toNotificationView(notification, { locale = null } = {}) {
	const said = locale && notification.text ? sayNotification(notification.text, locale) : null;
	return {
		id: String(notification._id),
		kind: notification.kind,
		tone: getNotificationTone(notification.kind),
		title: said?.title || notification.title,
		body: (said ? said.body : notification.body) || null,
		path: notification.path || null,
		domain: notification.domain || null,
		at: new Date(notification.at).toISOString(),
		read: Boolean(notification.readAt),
	};
}

// title and body in a language: each a string, an ownerText (lib/owner-text.js) or a list of them, as
// lib/owner-i18n.js translateOwnerText says them. join: how a list in body reads, "sentences" as an alert's lines
// (lib/notification-rules.js joinSentences), "items" with dots between them, or else sentences as they are. Null for a
// text whose message is gone, which leaves the English.
function sayNotification({ title, body = "", join }, locale) {
	if (!hasOwnerText([title, body], locale)) return null;
	const lines = join && Array.isArray(body) ? body.map((line) => translateOwnerText(line, locale)) : null;
	const said = !lines ? translateOwnerText(body, locale) : join === "sentences" ? joinSentences(lines) : lines.filter(Boolean).join(" · ");
	return { title: translateOwnerText(title, locale).slice(0, MAX_TITLE), body: said.slice(0, MAX_BODY) };
}

// Never throws: a notification that can't be saved must not stop what it tells of. The same key again brings it back on
// top, unread, saying what it says now, cleared or not. kind: by default, the kind of an alert's key. title and body: as
// sayNotification takes them, kept to be said in each viewer's language, and in English for the API.
export async function notify({ accountId, key, kind = getAlertType(key), title, body = "", join, path = "", domain = "", at = new Date() }) {
	if (!isObjectIdString(String(accountId ?? "")) || !key || !title) return;
	const cleanPath = cleanNotificationPath(path);
	const text = { title, body, ...(join && { join }) };
	const english = sayNotification(text, "en");
	if (!english?.title) return void log.error("notifications", `Could not say ${getAlertType(key)}: a message is missing`);
	const hasText = [title, body].some((part) => part && typeof part === "object");
	const set = {
		kind,
		title: english.title,
		body: english.body,
		at,
		...(hasText && { text }),
		...(cleanPath && { path: cleanPath }),
		...(domain && { domain: String(domain).slice(0, 253) }),
	};
	const update = {
		$set: set,
		$unset: { readAt: 1, clearedAt: 1, ...(!hasText && { text: 1 }), ...(!cleanPath && { path: 1 }), ...(!domain && { domain: 1 }) },
	};
	const save = () => Notification.updateOne(scoped(accountId, { key: String(key).slice(0, 200) }), update, { upsert: true });
	try {
		await connectDb();
		// Two at once for a new key: one inserts, the other finds it on its second try.
		await save().catch((error) => (error?.code === 11000 ? save() : Promise.reject(error)));
	} catch (error) {
		// Without the message: a database error can quote what the notification says.
		log.error("notifications", `Could not save ${getAlertType(key)}: ${error?.code ?? error?.name ?? "error"}`);
	}
}

export function countUnreadNotifications(account) {
	return Notification.countDocuments(scoped(account, { readAt: null, clearedAt: null }));
}

// Newest first. filter: where the page starts (lib/actions/shared.js afterCursor on "at"). locale: as toNotificationView.
export async function listNotifications(account, { limit = NOTIFICATIONS_PAGE_SIZE, filter = {}, locale = null } = {}) {
	await connectDb();
	const [found, unread] = await Promise.all([
		Notification.find(scoped(account, { ...filter, clearedAt: null })).sort(SORT).limit(limit + 1).lean(),
		countUnreadNotifications(account),
	]);
	return { notifications: found.slice(0, limit).map((notification) => toNotificationView(notification, { locale })), unread, hasMore: found.length > limit };
}

// ids: the ones the tray showed, or every unread one without them. Another account's ids match nothing.
export async function markNotificationsRead(account, { ids = null } = {}) {
	await connectDb();
	const only = ids ? { _id: { $in: ids.filter(isObjectIdString) } } : {};
	const { modifiedCount } = await Notification.updateMany(scoped(account, { readAt: null, clearedAt: null, ...only }), {
		$set: { readAt: new Date() },
	});
	return { marked: modifiedCount, unread: await countUnreadNotifications(account) };
}

// ids: the ones to clear, or every one without them. until: only those that last happened by then, so one that came in
// or came back on top since stays. Cleared ones are kept, out of sight, until they happen again or expire.
export async function clearNotifications(account, { ids = null, until = null } = {}) {
	await connectDb();
	const filter = { clearedAt: null, ...(ids && { _id: { $in: ids.filter(isObjectIdString) } }), ...(until && { at: { $lte: until } }) };
	const { modifiedCount } = await Notification.updateMany(scoped(account, filter), { $set: { clearedAt: new Date() } });
	return { cleared: modifiedCount, unread: await countUnreadNotifications(account) };
}

// Every import, from the dashboard or the API (lib/import-jobs.js), is one notification on the Contacts page of the
// newsletter it goes to: it says the import started, then how it went once it's done or stopped, back on top, unread.
export async function notifyImportStarted(contactImport) {
	const { accountId, _id, newsletterId, fileName, total } = contactImport;
	const newsletterName = await findNewsletterName(accountId, newsletterId);
	await notify({
		accountId,
		key: `import:${_id}`,
		kind: "import-started",
		title: ownerText("notifications.importStarted.title", { file: fileName || ownerText("notifications.contacts") }),
		body: into(total > 0 && ownerText("notifications.rows", { count: total }), newsletterName),
		path: getNewsletterPagePath(newsletterId, "/contacts"),
	});
}

// Why an import stopped, by the English lib/import-jobs.js keeps: the rest are said as they are.
const IMPORT_STOPS = {
	"The account is gone": "accountGone",
	"Part of the file couldn't be imported": "partFailed",
	"The upload stopped before the end of the file": "uploadStopped",
};

export async function notifyImportEnded(contactImport) {
	const { accountId, _id, newsletterId, status, fileName, error } = contactImport;
	if (status !== "done" && status !== "failed") return;
	const newsletterName = await findNewsletterName(accountId, newsletterId);
	const created = contactImport.created ?? 0;
	const existing = contactImport.existing ?? 0;
	const leftOut = Object.values(contactImport.dropped ?? {}).reduce((sum, count) => sum + (Number(count) || 0), 0);
	const path = getNewsletterPagePath(newsletterId, "/contacts");
	const file = fileName || ownerText("notifications.contacts");
	if (status === "failed") {
		const stop = IMPORT_STOPS[error] ?? (error ? null : "unfinished");
		await notify({
			accountId,
			key: `import:${_id}`,
			kind: "import-stopped",
			title: ownerText("notifications.importStopped.title", { file }),
			body: [
				stop ? ownerText(`notifications.importStopped.${stop}`) : `${String(error).replace(/\.$/, "")}.`,
				created > 0 && ownerText("notifications.importStopped.added", { count: created }),
				ownerText("notifications.importStopped.again"),
			],
			path,
		});
		return;
	}
	await notify({
		accountId,
		key: `import:${_id}`,
		kind: "import-done",
		title: ownerText("notifications.importDone.title", { count: created }),
		body: [
			into(fileName, newsletterName),
			existing > 0 && ownerText("notifications.importDone.existing", { count: existing }),
			leftOut > 0 && ownerText("notifications.importDone.leftOut", { count: leftOut }),
		],
		join: "items",
		path,
	});
}

// Null when it can't be read: the notification goes without it rather than not at all.
async function findNewsletterName(accountId, newsletterId) {
	try {
		await connectDb();
		const newsletter = await Newsletter.findOne(scoped(accountId, { _id: newsletterId })).select({ name: 1 }).lean();
		return newsletter?.name ?? null;
	} catch {
		return null;
	}
}

// "readers.csv into Weekly notes", or "Into Weekly notes" without what went in.
function into(what, newsletter) {
	if (!newsletter) return what || "";
	return what ? ownerText("notifications.into", { what, newsletter }) : ownerText("notifications.intoNewsletter", { newsletter });
}

// An issue's emails all went out (lib/sending.js settleCampaign): its report fills in from there.
export async function notifyCampaignSent({ accountId, _id, subject, stats }) {
	await notify({
		accountId,
		key: `campaign-sent:${_id}`,
		kind: "campaign-sent",
		title: ownerText("notifications.campaignSent.title"),
		body: ownerText("notifications.campaignSent.body", { issue: quote(subject, "yourIssue"), count: stats?.sent ?? 0 }),
		path: `/campaigns/${_id}`,
	});
}

// The content check holds an issue for a person (lib/content-review.js), then they let it go
// (lib/content-review-decisions.js): one notification, brought back on top by the decision. Never the check's reasons.
export async function notifyIssueReview({ accountId, _id, subject }, { isApproved = false } = {}) {
	const said = isApproved ? "issueApproved" : "issueReview";
	await notify({
		accountId,
		key: `issue-review:${_id}`,
		kind: isApproved ? "issue-approved" : "issue-review",
		title: ownerText(`notifications.${said}.title`),
		body: ownerText(`notifications.${said}.body`, { issue: quote(subject, isApproved ? "yourIssue" : "yourIssueLower") }),
		path: `/campaigns/${_id}`,
	});
}

// An issue by its subject, or in words when it has none yet.
function quote(subject, fallback) {
	return subject?.trim() ? `“${subject.trim()}”` : ownerText(`notifications.${fallback}`);
}
