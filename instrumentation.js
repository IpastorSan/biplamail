import { getConfigProblems } from "./lib/config.js";
import { reportRequestError, startErrorReporting } from "./lib/error-reporting.js";

// Runs once when a server starts, before it takes requests. Builds skip it, so they need no secrets.
export function register() {
	const problems = getConfigProblems();
	if (problems.length > 0) throw new Error(`Biplamail can't start. ${problems.join(" ")}`);
	if (process.env.NEXT_RUNTIME === "nodejs") return startErrorReporting();
}

export async function onRequestError(error, request, context) {
	if (process.env.NEXT_RUNTIME === "nodejs") await reportRequestError(error, request, context);
}
