"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDeletionBlockers, requestDeletion } from "@/lib/account-deletion";
import { notifyActivity } from "@/lib/alerts";
import { checkDeletionCode, requireAccount, sendDeletionCodeEmail } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { saveProfile } from "@/lib/profile";
import { isRateLimited } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/validation";
import { log } from "@/lib/log";

// Each code also dies after 3 wrong tries and 5 minutes (Better Auth's emailOTP).
const CODES_PER_ACCOUNT = { name: "deletion-code", limit: 3, window: "15 m" };
const CHECKS_PER_ACCOUNT = { name: "deletion-check", limit: 10, window: "15 m" };
const CODE_PATTERN = /^\d{6}$/;

export async function updateProfile(_state, formData) {
	const { user, account } = await requireAccount();
	const result = await saveProfile({ user, account, name: formData.get("name"), image: formData.get("image") });
	if (result.ok) revalidatePath("/", "layout");
	return result;
}

export async function sendDeletionCode() {
	const { user, account } = await requireAccount();
	const t = await getT("settings.account.errors");
	if (await getDeletionBlockers(account)) return { error: t("blocked") };
	if (await isRateLimited({ ...CODES_PER_ACCOUNT, key: String(account._id) })) return { error: t("tooManyCodes") };
	try {
		await sendDeletionCodeEmail(user.email);
	} catch (error) {
		log.error("account", `Could not send a deletion code: ${error.message}`);
		return { error: t("sendFailed") };
	}
	return { sent: true };
}

// A session left open somewhere isn't enough: it takes a code sent for this, and the email typed out.
export async function deleteAccount(_state, formData) {
	const { user, account } = await requireAccount();
	const t = await getT("settings.account.errors");
	const code = String(formData.get("code") ?? "").replace(/\s/g, "");
	if (normalizeEmail(formData.get("email")) !== normalizeEmail(user.email)) return { error: t("typeEmail") };
	if (!CODE_PATTERN.test(code)) return { error: t("enterCode") };
	if (await isRateLimited({ ...CHECKS_PER_ACCOUNT, key: String(account._id) })) return { error: t("tooManyTries") };
	if (await getDeletionBlockers(account)) return { error: t("blocked") };
	if (!(await checkDeletionCode(user.email, code))) return { error: t("wrongCode") };
	try {
		await requestDeletion({ account, user });
	} catch (error) {
		log.error("account", "Deletion failed", error);
		return { error: t("deleteFailed") };
	}
	await notifyActivity(["Account deleted", user.email], { accountId: account._id });
	redirect("/signin?deleted=1");
}
