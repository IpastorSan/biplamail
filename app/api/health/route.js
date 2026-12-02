import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getConfigProblems } from "@/lib/config";
import { pingDb } from "@/lib/db";
import { getClientIp, isLimitedInMemory } from "@/lib/rate-limit";
import packageJson from "@/package.json" with { type: "json" };

// Read on every request: it reports the environment the server runs with, not the one it was built with.
export const dynamic = "force-dynamic";

const DB_TIMEOUT_MS = 1000;
// An uptime check asks every few seconds at most; more than this from one address is something else. Counted in memory,
// so a probe costs no Redis call.
const RATE_LIMIT = { name: "health", limit: 60, window: "1 m" };
const VERSION = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || packageJson.version;

// Which commit runs tells an attacker which known bugs it has: only a request with HEALTH_TOKEN in x-health-token sees it.
function canSeeVersion(headers) {
	const token = process.env.HEALTH_TOKEN;
	const given = headers.get("x-health-token");
	if (!token || !given) return false;
	const [a, b] = [crypto.createHash("sha256").update(token).digest(), crypto.createHash("sha256").update(given).digest()];
	return crypto.timingSafeEqual(a, b);
}

// For uptime checks: 200 when the database answers a ping within a second, else 503. A server set up in a way it
// refuses to run with (instrumentation.js) answers 503 and why: names, never values.
export async function GET(request) {
	const headers = { "cache-control": "no-store" };
	if (isLimitedInMemory({ ...RATE_LIMIT, key: getClientIp(request.headers) })) {
		return NextResponse.json({ error: "Too many requests" }, { status: 429, headers });
	}
	const problems = getConfigProblems();
	const isDbUp = await pingDb(DB_TIMEOUT_MS);
	const ok = problems.length === 0 && isDbUp;
	const body = { ok, db: isDbUp ? "up" : "down", ...(canSeeVersion(request.headers) && { version: VERSION }), ...(problems.length > 0 && { problems }) };
	return NextResponse.json(body, { status: ok ? 200 : 503, headers });
}
