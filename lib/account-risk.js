import "server-only";
import { scoped } from "@/lib/account-scope";
import {
	IMPORT_COUNTS,
	RISK_SIGNALS_KEY,
	classifyEmailDomain,
	getFileNameLabels,
	getFirstSendSignals,
	getImportChunkSignals,
	getProfileSignals,
	getSignupSignals,
	pickLinkToCheck,
	readRiskSignals,
} from "@/lib/account-risk-rules";
import { isCloud } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { getDomainRegisteredAt } from "@/lib/domain-age";
import { getDomainLists } from "@/lib/domain-lists";
import { log } from "@/lib/log";
import { isRateLimited } from "@/lib/rate-limit";
import { checkWebsite } from "@/lib/website-check";
import Account from "@/models/Account";
import Newsletter from "@/models/Newsletter";

// Collects the signals Biplamail Cloud's account review reads (their shape and meaning: lib/account-risk-rules.js) into
// review.signals: at sign-up, as newsletters are saved, on each import before its contacts are written, and after the
// first send's checks. A self-hosted server reviews nothing, so it collects nothing. A signal that can't be collected is
// logged and skipped: it never stops what it's collected from.

const PATH = `review.signals.${RISK_SIGNALS_KEY}`;
const DAY_MS = 24 * 60 * 60 * 1000;
// Links change rarely: past this, a script changing them can't make Biplamail ask site after site.
const LINK_CHECKS = { name: "account-link-checks", limit: 5, window: "1 d" };

async function collect(what, accountId, run) {
	if (!isCloud()) return;
	try {
		await connectDb();
		await run();
	} catch (error) {
		log.error("risk", `Could not collect the ${what} signals of account ${accountId}`, error);
	}
}

// The new owner's email domain: its kind, and a company domain's age.
export function collectSignupSignals(user) {
	return collect("sign-up", user?.id, async () => {
		const lists = await getDomainLists();
		const isCompany = classifyEmailDomain(user.email, lists) === "company";
		const registeredAt = isCompany ? await getDomainRegisteredAt(String(user.email).split("@")[1].toLowerCase()) : null;
		const signup = getSignupSignals({ email: user.email, lists, registeredAt });
		await Account.updateOne({ ownerId: user.id }, { $set: { [`${PATH}.signup`]: signup } });
	});
}

// The account's newsletters as they're saved now, and whether the site they link to answers, asked again only when the
// links change, LINK_CHECKS.limit times a day at most.
export function collectProfileSignals(accountId) {
	return collect("profile", accountId, async () => {
		const [account, newsletters] = await Promise.all([
			Account.findById(accountId).select({ [PATH]: 1 }).lean(),
			Newsletter.find(scoped(accountId)).select({ name: 1, slug: 1, description: 1, socialLinks: 1, websiteDomain: 1 }).sort({ _id: 1 }).lean(),
		]);
		if (!account) return;
		const previous = readRiskSignals(account)?.profile;
		const unchecked = getProfileSignals({ newsletters, previous });
		const link = unchecked.links.checkedAt === null ? pickLinkToCheck(newsletters.flatMap(({ socialLinks }) => socialLinks ?? [])) : null;
		const canCheck = link && !(await isRateLimited({ ...LINK_CHECKS, key: String(account._id) }));
		const profile = canCheck ? getProfileSignals({ newsletters, previous, check: await checkWebsite(link) }) : unchecked;
		await Account.updateOne({ _id: account._id }, { $set: { [`${PATH}.profile`]: profile } });
	});
}

// An import starting, with what its file name says.
export function collectImportStart({ account, fileName }) {
	return collect("import", account?._id, async () => {
		const labels = getFileNameLabels(fileName);
		await Account.updateOne(
			{ _id: account._id },
			{
				$inc: { [`${PATH}.imports.count`]: 1 },
				...(labels.length > 0 && { $addToSet: { [`${PATH}.imports.fileLabels`]: { $each: labels } } }),
			}
		);
	});
}

// One chunk of an import, counted before its contacts are written. emails: its addresses that would get emails, which
// are only counted. A chunk that fails and runs again is counted again.
export function collectImportChunk({ account, rows, emails, dropped, lists }) {
	return collect("import", account?._id, async () => {
		const counts = getImportChunkSignals({ rows, emails, dropped, lists });
		const now = new Date();
		const isFirstDay = account.createdAt && now - new Date(account.createdAt) < DAY_MS;
		const imports = `${PATH}.imports`;
		await Account.updateOne(
			{ _id: account._id },
			{
				$inc: {
					...Object.fromEntries(["rows", "addresses", "mailbox", "company", ...IMPORT_COUNTS].map((key) => [`${imports}.${key}`, counts[key]])),
					...(isFirstDay && { [`${imports}.rowsFirstDay`]: counts.rows }),
				},
				$max: { [`${imports}.maxDomainShare`]: counts.maxDomainShare, [`${imports}.lastAt`]: now },
				$min: { [`${imports}.firstAt`]: now },
			}
		);
	});
}

// The account's first campaign with new contacts, at each of its first-send checks; a later campaign changes nothing.
export function collectFirstSend({ campaign, sent, problem }) {
	return collect("first send", campaign?.accountId, async () => {
		const firstSend = getFirstSendSignals({ campaignId: campaign._id, sent, problem });
		await Account.updateOne(
			{
				_id: campaign.accountId,
				$or: [{ [`${PATH}.firstSend`]: { $exists: false } }, { [`${PATH}.firstSend.campaignId`]: firstSend.campaignId }],
			},
			{ $set: { [`${PATH}.firstSend`]: firstSend } }
		);
	});
}
