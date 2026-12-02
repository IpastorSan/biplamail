import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { connectDb } from "@/lib/db";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { READER_TOKEN_HEADER } from "@/lib/i18n/links";
import { getNewsletterLanguage } from "@/lib/newsletter-language";
import { findNewsletterAnywhere } from "@/lib/public-newsletters";
import { log } from "@/lib/log";

// The pages readers open from their emails are in their newsletter's language, whatever the visitor's cookie says; a
// link that doesn't work has no newsletter, and gets the server's language.
export function getReaderLanguage(newsletter) {
	return newsletter ? getNewsletterLanguage(newsletter) : DEFAULT_LOCALE;
}

const findLanguage = cache(async (newsletterId) => {
	await connectDb();
	return findNewsletterAnywhere({ _id: newsletterId }).select("language");
});

// For their root layouts, which can't read the address: the newsletter of the token the proxy passes on. verify: the
// page's own check of its token, which gives the newsletter's id.
export async function getLinkLanguage(verify) {
	const reference = verify((await headers()).get(READER_TOKEN_HEADER) || null);
	if (!reference) return DEFAULT_LOCALE;
	try {
		return getReaderLanguage(await findLanguage(String(reference.newsletterId)));
	} catch (error) {
		log.error("reader", `Could not load the newsletter's language: ${error.message}`);
		return DEFAULT_LOCALE;
	}
}
