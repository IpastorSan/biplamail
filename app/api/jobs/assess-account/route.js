import { NextResponse } from "next/server";
import { runAssessment } from "@/lib/account-assessment";
import { withQStashSignature } from "@/lib/qstash-route";
import { log } from "@/lib/log";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Handled outcomes answer 200 so QStash doesn't retry them: a failing AI already left the account to a person. A thrown
// error (database down) is retried.
async function handleAssessment(request) {
	const body = await request.json().catch(() => null);
	const job = { accountId: body?.accountId, trigger: body?.trigger };
	const result = await runAssessment(job);
	log.info("review", "Assessed", { accountId: String(job.accountId), ...result });
	return NextResponse.json(result);
}

export const POST = withQStashSignature(handleAssessment);
