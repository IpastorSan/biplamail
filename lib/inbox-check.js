import { hasActiveSubscription } from "@/lib/account-state";
import { isCloud } from "@/lib/config";
import { isGetStartedOpen } from "@/lib/get-started";
import { getOwnerT } from "@/lib/owner-i18n";

// The inbox check: an email from Biplamail's own address that its owner replies to, so their mail app files the next
// ones, like a campaign that needs them or their summary, in their inbox instead of spam. A card at the dashboard's
// bottom right offers it (components/CardInboxCheck.jsx). It always goes to the account's owner, never to an address
// someone typed.
export const INBOX_CHECK_LIMIT = { limit: 3, window: "1 d" };

// For an account with a plan, the one Biplamail's emails that matter go to, once the open newsletter's get-started
// panel, which holds the same corner first, is gone for good, until its owner closes this one for that newsletter. On
// Biplamail Cloud only: a self-hosted server sends Biplamail's emails from its operator's own domain.
export function isInboxCheckOpen(account, newsletter, env = process.env) {
	if (!isCloud(env) || !newsletter || newsletter.dismissedNudges?.inboxCheck) return false;
	return hasActiveSubscription(account) && !isGetStartedOpen(account, newsletter);
}

const LINES = ["reply", "why", "noMarketing"];

// Nothing in it comes from a customer, so it has nothing to escape.
export function renderInboxCheckEmail(locale) {
	const t = getOwnerT(locale, "inboxCheck");
	const [first, ...rest] = LINES.map((line) => t(line));
	const spamLine = t("spam");
	return {
		subject: t("subject"),
		text: [first, ...rest, spamLine].join("\n\n"),
		html: `<div style="max-width:460px;margin:0 auto;padding:32px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#18181b"><p style="margin:0 0 16px;font-size:16px;line-height:1.5;font-weight:600">${first}</p>${rest.map((line) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${line}</p>`).join("")}<p style="margin:0;font-size:13px;line-height:1.5;color:#71717a">${spamLine}</p></div>`,
	};
}
