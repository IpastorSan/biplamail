import * as Sentry from "@sentry/nextjs";
import { getReportingOptions } from "./error-reporting-rules.js";

// Errors only: no page-load traces, and no session pings on every visit, which Bugsink doesn't take.
const LEFT_OUT = new Set(["BrowserTracing", "BrowserSession"]);

Sentry.init({
	...getReportingOptions(process.env.NEXT_PUBLIC_SENTRY_DSN),
	integrations: (integrations) => integrations.filter(({ name }) => !LEFT_OUT.has(name)),
});
