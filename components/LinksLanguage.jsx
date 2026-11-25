"use client";

import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";
import { localizePath, splitLocalePath } from "@/lib/i18n/links";
import { cn } from "@/lib/utils";

// Each language's own name, the same whatever the page's language.
const NAMES = { es: "Español", en: "English" };

// The page open in each language. usePathname() can give the rewritten path on the server (/help for /en/help) and
// the browser's on the client, so both go through splitLocalePath to render the same links. Plain links: the page's
// language is set by the root layout, which a client-side navigation keeps.
export default function LinksLanguage({ className }) {
	const current = useLocale();
	const { path } = splitLocalePath(usePathname() ?? "/");

	return (
		<span className={cn("flex items-center text-[13px] font-medium", className)}>
			{LOCALES.map((locale, index) => (
				<span key={locale} className="flex items-center">
					{index > 0 && <span aria-hidden="true" className="px-0.5 text-muted-foreground/60">·</span>}
					<a
						href={localizePath(path, locale)}
						hrefLang={locale}
						lang={locale}
						aria-label={NAMES[locale]}
						aria-current={locale === current ? "page" : undefined}
						className="rounded-md px-1.5 py-1 text-muted-foreground uppercase transition-colors hover:text-foreground aria-[current=page]:text-foreground"
					>
						{locale}
					</a>
				</span>
			))}
		</span>
	);
}
