import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

// Server logs: one JSON object per line, for the host's log store to read. Each line goes through the console method
// of its level (error and warn to stderr, the rest to stdout), so tests that swap console methods still see or silence
// it. Below LOG_LEVEL (debug, info, warn, error, silent; info by default) nothing is written.
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };
const context = new AsyncLocalStorage();

// The code is public and logs leave the server: no email address or credential reaches a line.
const REDACTIONS = [
	[/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, "[email]"],
	[/\bBearer\s+[^\s"',]+/gi, "Bearer [redacted]"],
	[/([?&#](?:token|key|code|secret|signature|state|access_token|refresh_token|id_token|api_key)=)[^&\s"']+/gi, "$1[redacted]"],
	[/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, "[redacted]"],
	[/\b(?:mc|re|whsec|(?:sk|pk|rk)_(?:live|test))_[A-Za-z0-9_-]{6,}/g, "[redacted]"],
	[/\b\d{6,}:[A-Za-z0-9_-]{30,}/g, "[redacted]"],
	// Open and click tracking links (lib/tracking.js): /o/<message id>.<signature>, /c/<message id>.<signature>.<url>.
	[/(\/[oc]\/)[0-9a-f]{24}\.[A-Za-z0-9_.-]+/g, "$1[redacted]"],
	// Anything else long and random: ObjectIds (24 characters) and UUIDs (dashes every few) stay.
	[/[A-Za-z0-9_-]{40,}/g, "[redacted]"],
];
const SECRET_KEY = /token|secret|password|passwd|authorization|cookie|api_?key|^code$|^otp$/i;

export function redact(text) {
	return REDACTIONS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), String(text));
}

function serializeError(error) {
	const fields = { name: error.name, message: error.message };
	if (error.code !== undefined) fields.code = error.code;
	if (error.stack) fields.stack = error.stack;
	if (error.cause instanceof Error) fields.cause = serializeError(error.cause);
	return fields;
}

function replacer(key, value) {
	if (key && SECRET_KEY.test(key) && value !== undefined && typeof value !== "object") return "[redacted]";
	if (value instanceof Error) return serializeError(value);
	if (typeof value === "bigint") return String(value);
	// The shortest thing redacted is an address like a@b.co.
	if (typeof value === "string") return value.length < 6 ? value : redact(value);
	return value;
}

function isEnabled(level) {
	const threshold = LEVELS[process.env.LOG_LEVEL?.toLowerCase()] ?? LEVELS.info;
	return LEVELS[level] >= threshold;
}

// extra is an Error, or fields that go on the line as they are (an error under `error`).
function write(level, scope, msg, extra) {
	if (!isEnabled(level)) return;
	const fields = extra instanceof Error ? { error: extra } : extra;
	const base = { time: new Date().toISOString(), level, scope, msg };
	// base first for the order of the keys, and last so no field replaces it.
	const entry = { ...base, ...context.getStore(), ...fields, ...base };
	let line;
	try {
		line = JSON.stringify(entry, replacer);
	} catch {
		line = JSON.stringify({ ...base, msg: redact(msg), unserializable: true });
	}
	console[level](line);
}

export const log = {
	debug: (scope, msg, extra) => write("debug", scope, msg, extra),
	info: (scope, msg, extra) => write("info", scope, msg, extra),
	warn: (scope, msg, extra) => write("warn", scope, msg, extra),
	error: (scope, msg, extra) => write("error", scope, msg, extra),
};

// Fields every line logged inside run carries, like the route, the request's id or the account.
export function withLogContext(fields, run) {
	return context.run({ ...context.getStore(), ...fields }, run);
}

// Runs a route's handler with its path and an id for the request on every line: QStash's message id for a job, else
// Vercel's, or a new one.
export function withRequestLog(request, run) {
	const { headers } = request;
	const requestId = headers.get("x-request-id") ?? headers.get("upstash-message-id") ?? headers.get("x-vercel-id") ?? randomUUID();
	return withLogContext({ route: new URL(request.url).pathname, requestId }, run);
}
