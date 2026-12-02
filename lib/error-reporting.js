import { getReportingOptions } from "./error-reporting-rules.js";

// Server errors go to Sentry, or Bugsink, which takes the same SDK, only with SENTRY_DSN set. Without it the SDK is
// never even loaded. Its client lives on globalThis, so the routes' bundles report through the one
// instrumentation.js started.

// A background job's or a cron's route (app/api/jobs, app/api/cron), as the tag its errors carry: "jobs/send-batch".
const JOB_ROUTE = /^\/api\/((?:jobs|cron)\/[^/]+)/;

async function withSentry(run) {
	const dsn = process.env.SENTRY_DSN;
	if (!dsn) return;
	try {
		run(await import("@sentry/nextjs"), dsn);
	} catch (error) {
		console.error(`[error-reporting] ${error?.message}`);
	}
}

export function startErrorReporting() {
	return withSentry((Sentry, dsn) => Sentry.init(getReportingOptions(dsn)));
}

// Next.js's onRequestError: render, route handler, server action and proxy errors. QStash and the cron retry what
// failed, so each try is reported.
export function reportRequestError(error, request, context) {
	return withSentry((Sentry) => {
		const job = JOB_ROUTE.exec(context?.routePath ?? "")?.[1];
		Sentry.withScope((scope) => {
			if (job) scope.setTag("job", job);
			Sentry.captureRequestError(error, request, context);
		});
	});
}
