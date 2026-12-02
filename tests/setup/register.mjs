import { register } from "node:module";

// Lets tests import server actions, route handlers and pages as they are: the @/ alias resolves, JSX compiles, and
// Next.js request APIs, links, images and fonts, QStash, SES, DNS lookups (domain checks and imports' mail domains),
// the DNS helper, Vercel Blob, S3, CloudFront, image downloads, website checks, client metadata documents, the Sentry
// SDK and the messages components read without a provider are replaced by the stubs in tests/stubs.
register("./hooks.mjs", import.meta.url);

// The UI defaults to Spanish; the tests read the English copy unless they set the locale.
process.env.DEFAULT_LOCALE = "en";

// Server logs (lib/log.js) print errors only; a test that reads the others sets LOG_LEVEL itself.
process.env.LOG_LEVEL ??= "error";

// Mongoose warns on stderr each time a query uses an option it deprecated, which Vercel logs as an error: a test that
// sets one off fails.
process.on("warning", (warning) => {
	if (warning.code !== "MONGOOSE") return;
	console.error(`Mongoose warned, and production would log it as an error: ${warning.message}`);
	process.exitCode = 1;
});

// use-intl logs a missing message or a namespace used as one with console.error and shows its key, so a raw key would
// ship with every test green: here it fails the test that rendered it, and the file if something caught the error.
const INTL_ERRORS = /\b(MISSING_MESSAGE|INSUFFICIENT_PATH)\b/;
const consoleError = console.error;
console.error = (...args) => {
	const intlError = args.find((arg) => INTL_ERRORS.test(String(arg?.code ?? "")) || INTL_ERRORS.test(String(arg?.message ?? arg)));
	if (!intlError) return consoleError(...args);
	process.exitCode = 1;
	consoleError(...args);
	throw intlError instanceof Error ? intlError : new Error(String(intlError));
};
