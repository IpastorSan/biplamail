"use client";

import Link from "next/link";
import { useLocalizedHref } from "@/lib/i18n/links";

// next/link for a link between public pages (the help center, the docs, the marketing site): it stays in the page's
// language, so /help/sending is /en/help/sending on an English page. Dashboard pages take LinkApp.
export default function LinkSite({ href, ...props }) {
	const localize = useLocalizedHref();
	return <Link href={typeof href === "string" ? localize(href) : href} {...props} />;
}
