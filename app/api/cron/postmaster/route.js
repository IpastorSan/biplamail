import { withCronSecret } from "@/lib/cron";
import { checkPostmaster } from "@/lib/postmaster";
import { log } from "@/lib/log";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Every day: Gmail's spam rates from Google Postmaster Tools (lib/postmaster.js).
export const GET = withCronSecret(async () => {
	const postmaster = await checkPostmaster();
	log.info("postmaster", "Done", { postmaster });
	return { postmaster };
});
