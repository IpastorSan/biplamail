// Browser errors go to Sentry or Bugsink only when NEXT_PUBLIC_SENTRY_DSN was set for the build: without it the SDK's
// chunk is never loaded. Loading it after hydration starts misses only errors from the page's first moments.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) import("./lib/error-reporting-client.js");
