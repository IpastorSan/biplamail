import { getFormat, getT } from "@/lib/i18n/server";
import { siteExtensions } from "@/lib/site-extensions";
import { cn } from "@/lib/utils";

// Under the plans: sending more than the largest plan gets a price in the support chat. emails: that plan's.
export default async function TextContactUs({ emails, className }) {
	const { supportChatPath } = siteExtensions;
	if (!supportChatPath) return null;
	const [t, { formatNumber }] = await Promise.all([getT("settings.textContactUs"), getFormat()]);

	return (
		<p className={cn("text-center text-sm text-muted-foreground", className)}>
			{t.rich("text", {
				emails: formatNumber(emails),
				link: (chunks) => (
					<a href={supportChatPath} className="font-medium text-foreground underline underline-offset-4">
						{chunks}
					</a>
				),
			})}
		</p>
	);
}
