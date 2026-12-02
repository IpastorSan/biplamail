"use server";

import { getSessionCookie } from "better-auth/cookies";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { saveUserLocale } from "@/lib/accounts";
import { getSession } from "@/lib/auth";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { log } from "@/lib/log";

const ONE_YEAR = 365 * 24 * 60 * 60;

// The dashboard's language, from the user menu: also the one Mailfast's emails to the user are in.
export async function setLocale(locale) {
	if (!isLocale(locale)) return;
	(await cookies()).set(LOCALE_COOKIE, locale, { maxAge: ONE_YEAR, path: "/", sameSite: "lax" });
	if (getSessionCookie(await headers())) await keepUserLocale(locale);
	revalidatePath("/", "layout");
}

// For what Mailfast emails them outside a request. The cookie already switched the dashboard: a failure here waits for
// the next switch.
async function keepUserLocale(locale) {
	try {
		const session = await getSession();
		if (session?.user) await saveUserLocale(session.user.id, locale);
	} catch (error) {
		log.error("locale", `Could not keep the user's language: ${error?.message}`);
	}
}
