import { announceTelegram } from "@/lib/alerts";
import { reconcileBillingPauses } from "@/lib/billing-pause";
import { withCronSecret } from "@/lib/cron";
import { recheckDomains } from "@/lib/domains";
import { mendStalledImports } from "@/lib/import-jobs";
import { checkPostshibaStatus } from "@/lib/postshiba-status";
import { rampProbation } from "@/lib/probation-ramp";
import { queueDueSummaries } from "@/lib/summary-send";
import { log } from "@/lib/log";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Every hour: PostShiba's word on whether Biplamail can send, Telegram's first message once it's set up, the summary
// emails due this hour in their owners' timezones, the daily look at verified sending domains' DNS records, the
// imports nobody looked at since they stalled, blocked accounts' billing, plans blocked too long included, and the
// probation ramp's look at the sends of accounts on probation.
export const GET = withCronSecret(async () => {
	const [postshiba, telegram, summaries, domains, imports, billing, probation] = await Promise.all([
		checkPostshibaStatus(),
		announceTelegram(),
		queueDueSummaries(),
		recheckDomains(),
		mendStalledImports(),
		reconcileBillingPauses(),
		rampProbation(),
	]);
	log.info("hourly", "Done", { postshiba, telegram, summaries, domains, imports, billing, probation });
	return { postshiba, telegram, summaries, domains, imports, billing, probation };
});
