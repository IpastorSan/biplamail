"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

const ONE_YEAR = 365 * 24 * 60 * 60;

// The dashboard's language, from the user menu.
export async function setLocale(locale) {
	if (!isLocale(locale)) return;
	(await cookies()).set(LOCALE_COOKIE, locale, { maxAge: ONE_YEAR, path: "/", sameSite: "lax" });
	revalidatePath("/", "layout");
}
