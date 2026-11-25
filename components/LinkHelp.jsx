"use client";

import { getHelpHref } from "@/lib/help";
import { useT } from "@/lib/i18n/client";
import { useLocalizedHref } from "@/lib/i18n/links";
import { cn } from "@/lib/utils";

// "Learn more" in the dashboard: an article of the help center (lib/help.js) in the dashboard's language, in a new tab so
// the page stays as it was.
export default function LinkHelp({ article, section, className, children, ...props }) {
	const t = useT("help.linkHelp");
	const localize = useLocalizedHref();
	return (
		<a
			{...props}
			href={localize(getHelpHref(article, section))}
			target="_blank"
			rel="noopener"
			className={cn(
				"font-medium whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors duration-150 hover:decoration-foreground",
				className
			)}
		>
			{children ?? t("learnMore")}
		</a>
	);
}
