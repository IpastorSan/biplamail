import { CircleAlert, Link2Off, MailCheck, MailX } from "lucide-react";
import { cache } from "react";
import StyleTheme from "@/components/StyleTheme";
import { Button } from "@/components/ui/button";
import { connectDb } from "@/lib/db";
import { getLanguageT } from "@/lib/newsletter-i18n";
import { findNewsletterAnywhere } from "@/lib/public-newsletters";
import { getReaderLanguage } from "@/lib/reader-language";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import Contact from "@/models/Contact";
import { log } from "@/lib/log";

const SUBSCRIBED_STATUSES = ["active", "dormant"];

// The URL carries the unsubscribe token: keep it out of search results and referrer headers.
export async function generateMetadata({ searchParams }) {
	const { t } = await getPage(searchParams);
	return { title: t("unsubscribe.metaTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

async function getPage(searchParams) {
	const { token, status } = await searchParams;
	const validToken = typeof token === "string" ? token : null;
	const reference = verifyUnsubscribeToken(validToken);
	const subscription = reference ? await getSubscription(String(reference.contactId), String(reference.newsletterId)) : null;
	const language = subscription?.language ?? getReaderLanguage(null);
	return { validToken, reference, status, subscription, t: getLanguageT(language, "reader") };
}

export default async function UnsubscribePage({ searchParams }) {
	const { validToken, reference, status, subscription, t } = await getPage(searchParams);
	const view = getView({ reference, status, subscription });
	const { icon: Icon, title, description } = getCopy(view, subscription?.newsletterName, t);
	const hasForm = view === "confirm" || view === "error";

	return (
		<main className="flex min-h-dvh items-center justify-center bg-background px-4 py-16">
			<StyleTheme theme={subscription?.theme} />
			<div className="w-full max-w-sm rounded-xl bg-card p-6 text-center shadow-border sm:p-8">
				<div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
					<Icon className="size-5" aria-hidden="true" />
				</div>
				<h1 className="mt-4 text-lg font-theme-heading text-balance">{title}</h1>
				<p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
					{description}
				</p>

				{hasForm && (
					<form method="post" action={`/api/unsubscribe?token=${validToken}`} className="mt-6">
						<input type="hidden" name="source" value="page" />
						<Button type="submit" size="lg" className="w-full">
							{t("unsubscribe.button")}
						</Button>
					</form>
				)}
			</div>
		</main>
	);
}

// Once per request: the metadata and the page both ask.
const getSubscription = cache(async (contactId, newsletterId) => {
	try {
		await connectDb();
		const newsletter = await findNewsletterAnywhere({ _id: newsletterId });
		const contact =
			newsletter &&
			(await Contact.findOne({ accountId: newsletter.accountId, _id: contactId, newsletterId })
				.select({ status: 1 })
				.lean());
		return {
			newsletterName: newsletter?.name,
			language: getReaderLanguage(newsletter),
			theme: newsletter?.theme,
			isSubscribed: !contact || SUBSCRIBED_STATUSES.includes(contact.status),
		};
	} catch (error) {
		log.error("unsubscribe", `Could not load the subscription: ${error.message}`);
		return { language: getReaderLanguage(null), isSubscribed: true };
	}
});

function getView({ reference, status, subscription }) {
	if (!reference) return "invalid";
	if (status === "done" || status === "error") return status;
	return subscription?.isSubscribed === false ? "done" : "confirm";
}

function getCopy(view, newsletterName, t) {
	const name = newsletterName || t("unsubscribe.thisNewsletter");
	return {
		invalid: { icon: Link2Off, title: t("linkBroken"), description: t("unsubscribe.invalidText") },
		confirm: { icon: MailX, title: t("unsubscribe.confirmTitle", { name }), description: t("unsubscribe.confirmText") },
		error: { icon: CircleAlert, title: t("unsubscribe.errorTitle"), description: t("unsubscribe.errorText", { name }) },
		done: { icon: MailCheck, title: t("unsubscribe.doneTitle"), description: t("unsubscribe.doneText", { name }) },
	}[view];
}
