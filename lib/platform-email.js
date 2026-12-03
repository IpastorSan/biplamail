import "server-only";
import { APP_NAME, getAppUrl, getEmailFrom, getEmailReplyTo, isCloud } from "@/lib/config";
import { getEmailProvider, isEmailProviderConfigured } from "@/lib/email-provider";
import { getT } from "@/lib/i18n/server";
import { escapeHtml } from "@/lib/render-email";

const RESEND_URL = "https://api.resend.com/emails";

async function sendWithResend({ from, to, subject, text, html, headers, replyTo }) {
	const response = await fetch(RESEND_URL, {
		method: "POST",
		headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
		body: JSON.stringify({ from, to: [to], subject, text, ...(html && { html }), ...(replyTo && { reply_to: replyTo }), ...(headers && { headers }) }),
		signal: AbortSignal.timeout(10_000),
	});
	if (!response.ok) throw new Error(`Resend answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
}

// Biplamail's own emails (sign-in codes, alerts, summaries) go through Resend, apart from customers' emails, so a
// problem at the email provider never blocks a login. Biplamail Cloud never sends them any other way; a self-hosted
// server without RESEND_API_KEY sends them through its email provider. headers: extra ones, like List-Unsubscribe or
// OTP-Token. replyTo: where replies go, support's address by default (lib/config.js).
export async function sendPlatformEmail({ to, subject, text, html, headers, replyTo = getEmailReplyTo() }) {
	const from = getEmailFrom();
	if (!from) throw new Error("EMAIL_FROM is not set: Biplamail's own emails need a from address on a domain Resend or the email provider verified");
	if (process.env.RESEND_API_KEY) return sendWithResend({ from, to, subject, text, html, headers, replyTo });
	if (isCloud()) throw new Error("RESEND_API_KEY is not set: Biplamail Cloud sends its own emails through Resend only");
	await getEmailProvider().sendPlatformEmail({ from, to, subject, text, html, headers, replyTo });
}

// Without a way out, alerts are only logged.
export function canSendPlatformEmail() {
	if (!getEmailFrom()) return false;
	return Boolean(process.env.RESEND_API_KEY) || (!isCloud() && isEmailProviderConfigured());
}

// Without a Resend key in development, the code shows in the server console instead. Never in production.
// purpose heads the HTML; sentence is the text version's first line.
async function sendCode({ email, code, label, subject, purpose, sentence = `${purpose} is ${code}.`, expires = "It expires in 5 minutes.", ifNotAsked }) {
	if (!process.env.RESEND_API_KEY && process.env.NODE_ENV === "development") {
		console.info(`[${label}] Code for ${email}: ${code}`);
		return;
	}
	const safeCode = escapeHtml(code);
	await sendPlatformEmail({
		to: email,
		subject,
		text: `${sentence} ${expires}\n\n${ifNotAsked}`,
		html: `<div style="max-width:420px;margin:0 auto;padding:32px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#18181b"><p style="margin:0 0 12px;font-size:15px">${purpose}:</p><p style="margin:0 0 24px;font-size:32px;font-weight:600;letter-spacing:6px">${safeCode}</p><p style="margin:0;font-size:13px;line-height:1.5;color:#71717a">${expires} ${ifNotAsked}</p></div>`,
		// Mail apps that read OTP-Token offer the code to copy, and autofill it only on this origin.
		headers: { "OTP-Token": `"${code}"; origin="${new URL(getAppUrl()).origin}"` },
	});
}

// In the language of the request that asked for it: the sign-in page's.
export async function sendSigninCode({ email, code }) {
	const t = await getT("auth.signinEmail");
	return sendCode({
		email,
		code,
		label: "signin",
		subject: t("subject", { code, appName: APP_NAME }),
		purpose: t("purpose"),
		sentence: t("sentence", { code }),
		expires: t("expires"),
		ifNotAsked: t("ifNotAsked"),
	});
}

// A subject of its own: the owner sees what a code is for, and that someone asked for it. In the language of the
// account page that asked for it.
export async function sendDeletionCode({ email, code }) {
	const t = await getT("settings.deletionEmail");
	return sendCode({
		email,
		code,
		label: "account",
		subject: t("subject", { code, appName: APP_NAME }),
		purpose: t("purpose", { appName: APP_NAME }),
		sentence: t("sentence", { code, appName: APP_NAME }),
		expires: t("expires"),
		ifNotAsked: t("ifNotAsked"),
	});
}
