// What error reports carry to Sentry or Bugsink, on the server and in the browser alike. Nothing about subscribers or
// users leaves: no email address, token, cookie, header beyond a few harmless ones, request body or console line.

const FILTERED = "[filtered]";

// Keys whose value is dropped wherever they appear: request headers, contexts, extra data, breadcrumbs.
const SENSITIVE_KEY = /authorization|cookie|password|secret|token|api[-_]?key|session|signature|e-?mail|body/i;

// Identifiers Sentry itself sets, and where code lives: left as they are.
const KEPT_KEYS = new Set([
	"event_id",
	"trace_id",
	"span_id",
	"parent_span_id",
	"debug_id",
	"release",
	"environment",
	"sdk",
	"debug_meta",
	"timestamp",
	"start_timestamp",
	"filename",
	"abs_path",
	"function",
	"module",
]);

const KEPT_HEADERS = new Set(["user-agent", "content-type", "accept-language"]);

const TEXT_RULES = [
	// Every query value: unsubscribe and confirm links, searches and callbacks carry addresses and tokens there.
	[/([?&][^=&#\s"'<>]+=)[^&#\s"'<>]*/g, `$1${FILTERED}`],
	[/(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+(?:@|%40)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gi, "[email]"],
	[/\b(Bearer|Basic)\s+\S+/gi, "$1 [token]"],
	// JSON Web Tokens, and contacts' signed links (lib/contact-token.js) in a path like /c/<token>.
	[/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)?/g, "[token]"],
	[/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g, "[token]"],
	// API keys (mc_…) and any other long run of letters and digits: secrets, hashes, session ids.
	[/(?<![A-Za-z0-9_-])(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{32,}(?![A-Za-z0-9_-])/g, "[token]"],
];

const MAX_DEPTH = 12;

export function scrubText(text) {
	return TEXT_RULES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), String(text));
}

function scrubValue(value, depth) {
	if (typeof value === "string") return scrubText(value);
	if (value === null || typeof value !== "object") return value;
	if (depth >= MAX_DEPTH) return FILTERED;
	if (Array.isArray(value)) return value.map((item) => scrubValue(item, depth + 1));
	return Object.fromEntries(
		Object.entries(value).flatMap(([key, item]) => {
			// Stack frames' local variables can hold anyone's data.
			if (key === "vars") return [];
			if (KEPT_KEYS.has(key)) return [[key, item]];
			if (SENSITIVE_KEY.test(key) && item != null) return [[key, FILTERED]];
			return [[key, scrubValue(item, depth + 1)]];
		})
	);
}

// The request an error happened in, as far as a report needs it: its method, its URL and a few headers. Never its
// body, cookies or query values.
function scrubRequest(request) {
	const headers = Object.entries(request.headers ?? {}).filter(([name]) => KEPT_HEADERS.has(name.toLowerCase()));
	return { method: request.method, url: request.url, headers: Object.fromEntries(headers) };
}

// Breadcrumbs went through scrubBreadcrumb as they were recorded.
export function scrubEvent(event) {
	const { user: _user, request, ...rest } = event;
	const scrubbed = scrubValue(rest, 0);
	if (request) scrubbed.request = scrubValue(scrubRequest(request), 0);
	return scrubbed;
}

// Console lines can carry anything a page or a route printed: they stay out.
export function scrubBreadcrumb(breadcrumb) {
	return breadcrumb.category === "console" ? null : scrubValue(breadcrumb, 0);
}

// The options both sides start the SDK with. No tracing: Bugsink only takes errors.
export function getReportingOptions(dsn) {
	return {
		dsn,
		release: process.env.NEXT_PUBLIC_SENTRY_RELEASE || undefined,
		environment: process.env.NODE_ENV,
		sendDefaultPii: false,
		tracesSampleRate: 0,
		beforeSend: scrubEvent,
		beforeBreadcrumb: scrubBreadcrumb,
	};
}
