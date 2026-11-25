"use client";

import ListIconLinks from "@/components/ListIconLinks";
import { useT } from "@/lib/i18n/client";
import { getShareLinks } from "@/lib/social";

export default function LinksShare({ url, text, className }) {
	const t = useT("reader");
	const items = getShareLinks({ url, text }).map(({ href, platform, path }) => ({
		href,
		label: t("shareOn", { platform }),
		rel: "noopener",
		platform: { path },
	}));
	return <ListIconLinks items={items} className={className} />;
}
