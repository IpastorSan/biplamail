import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { getReportingOptions, scrubBreadcrumb, scrubEvent, scrubText } from "../lib/error-reporting-rules.js";
import { reportRequestError, startErrorReporting } from "../lib/error-reporting.js";
import { withEnv } from "./helpers/app.mjs";
import { calls, reset } from "./stubs/sentry.mjs";

const DSN = "https://public@errors.example.com/1";
const API_KEY = `mc_${"a1".repeat(21)}b`;
const CONTACT_TOKEN = `eyJjIjoiNmEwMDAwMDAwMDAwMDAwMDAwMDAwMDAxIn0.${"Zx9".repeat(14)}Q`;
const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl";

beforeEach(reset);

// An event as the SDK builds it for a route that failed with a subscriber in hand.
function failedRequestEvent() {
	return {
		event_id: "0123456789abcdef0123456789abcdef",
		release: "4f2a9c1e8b7d6a5f4e3d2c1b0a9f8e7d6c5b4a39",
		environment: "production",
		message: "Could not send to jane@example.com",
		exception: {
			values: [
				{
					type: "MongoServerError",
					value: 'E11000 duplicate key error dup key: { email: "jane@example.com" }',
					stacktrace: {
						frames: [{ filename: "app:///lib/contacts.js", function: "createContactFromSignupFormData123456789", lineno: 12, vars: { email: "jane@example.com" } }],
					},
				},
			],
		},
		request: {
			method: "POST",
			url: `https://biplamail.example.com/unsubscribe?token=${CONTACT_TOKEN}&email=jane%40example.com`,
			query_string: `token=${CONTACT_TOKEN}`,
			cookies: { "better-auth.session_token": "s3ss10n-t0k3n" },
			data: { email: "jane@example.com", firstName: "Jane" },
			headers: {
				Authorization: `Bearer ${API_KEY}`,
				Cookie: "better-auth.session_token=s3ss10n-t0k3n",
				"User-Agent": "Mozilla/5.0",
				"X-Forwarded-For": "203.0.113.7",
			},
			env: { REMOTE_ADDR: "203.0.113.7" },
		},
		user: { id: "6a0000000000000000000001", email: "owner@example.com", ip_address: "203.0.113.7" },
		contexts: {
			trace: { trace_id: "0123456789abcdef0123456789abcdef", span_id: "0123456789abcdef" },
			nextjs: { request_path: `/c/${CONTACT_TOKEN}`, router_path: "/c/[token]" },
		},
		extra: { apiKey: API_KEY, contact: { email: "jane@example.com", note: `uses ${API_KEY}` } },
		tags: { job: "jobs/send-batch" },
		breadcrumbs: [
			{ category: "fetch", data: { url: `/api/contacts?search=jane%40example.com&page=2`, method: "GET" } },
			{ category: "http", data: { url: `https://errors.example.com/c/${CONTACT_TOKEN}` } },
		],
	};
}

describe("error report scrubbing", () => {
	test("a frame from a page's inline script keeps its path but not the page's query or tracking token", () => {
		const event = scrubEvent({
			exception: {
				values: [
					{
						stacktrace: {
							frames: [
								{ filename: `https://biplamail.example.com/unsubscribe?token=${CONTACT_TOKEN}`, abs_path: "https://biplamail.example.com/confirm?token=abc", lineno: 1 },
								{ filename: "https://biplamail.example.com/o/6a0000000000000000000001.Zx9Zx9Zx9Zx9Zx9Zx9Zx9Zx", lineno: 2 },
							],
						},
					},
				],
			},
		});
		const [inline, open] = event.exception.values[0].stacktrace.frames;
		assert.equal(inline.filename, "https://biplamail.example.com/unsubscribe?token=[filtered]");
		assert.equal(inline.abs_path, "https://biplamail.example.com/confirm?token=[filtered]");
		assert.equal(open.filename, "https://biplamail.example.com/o/[token]");
	});

	test("open and click tracking tokens are masked in text", () => {
		assert.equal(scrubText("GET /o/6a0000000000000000000001.Zx9Zx9Zx9Zx9Zx9Zx9Zx9Zx failed"), "GET /o/[token] failed");
		assert.equal(scrubText("/c/6a0000000000000000000001.Zx9Zx9Zx9Zx9Zx9Zx9Zx9Zx.aHR0cHM6Ly9leGFtcGxlLmNvbQ"), "/c/[token]");
	});

	test("no email address, token, cookie, request body or user leaves", () => {
		const event = scrubEvent(failedRequestEvent());
		const sent = JSON.stringify(event);
		for (const secret of ["jane@", "jane%40", "owner@", API_KEY, CONTACT_TOKEN, "s3ss10n", "Jane", "203.0.113.7"]) {
			assert.ok(!sent.includes(secret), `${secret} left in ${sent}`);
		}
		assert.equal(event.user, undefined);
		assert.deepEqual(event.request, {
			method: "POST",
			url: "https://biplamail.example.com/unsubscribe?token=[filtered]&email=[filtered]",
			headers: { "User-Agent": "Mozilla/5.0" },
		});
		assert.equal(event.message, "Could not send to [email]");
		assert.equal(event.exception.values[0].value, 'E11000 duplicate key error dup key: { email: "[email]" }');
		assert.equal(event.extra.apiKey, "[filtered]");
		assert.equal(event.extra.contact.email, "[filtered]");
		assert.equal(event.extra.contact.note, "uses [token]");
		assert.equal(event.contexts.nextjs.request_path, "/c/[token]");
		assert.deepEqual(
			event.breadcrumbs.map(({ category }) => category),
			["fetch", "http"]
		);
		assert.equal(event.breadcrumbs[0].data.url, "/api/contacts?search=[filtered]&page=[filtered]");
		assert.equal(event.breadcrumbs[1].data.url, "https://errors.example.com/c/[token]");
	});

	test("what finds the bug stays: release, environment, ids, tags and where the code failed", () => {
		const original = failedRequestEvent();
		const event = scrubEvent(original);
		assert.equal(event.release, original.release);
		assert.equal(event.environment, "production");
		assert.equal(event.event_id, original.event_id);
		assert.deepEqual(event.contexts.trace, original.contexts.trace);
		assert.equal(event.contexts.nextjs.router_path, "/c/[token]");
		assert.deepEqual(event.tags, { job: "jobs/send-batch" });
		const [frame] = event.exception.values[0].stacktrace.frames;
		assert.equal(frame.filename, "app:///lib/contacts.js");
		assert.equal(frame.function, "createContactFromSignupFormData123456789");
		assert.equal(frame.lineno, 12);
		assert.equal(frame.vars, undefined);
		assert.equal(event.exception.values[0].type, "MongoServerError");
	});

	test("text loses addresses, tokens and query values, and keeps the rest", () => {
		assert.equal(scrubText("Bounce for jane.doe+news@mail.example.co.uk"), "Bounce for [email]");
		assert.equal(scrubText(`Authorization: Bearer ${API_KEY}`), "Authorization: Bearer [token]");
		assert.equal(scrubText(`key ${API_KEY} refused`), "key [token] refused");
		assert.equal(scrubText(`session ${JWT}`), "session [token]");
		assert.equal(scrubText(`GET /o/${CONTACT_TOKEN} 404`), "GET /o/[token] 404");
		assert.equal(scrubText("/confirm?t=abc&next=%2Fdone#top"), "/confirm?t=[filtered]&next=[filtered]#top");
		assert.equal(scrubText("Campaign 6a0000000000000000000001 failed after 3 tries"), "Campaign 6a0000000000000000000001 failed after 3 tries");
	});

	test("breadcrumbs: console lines are dropped, the others scrubbed", () => {
		assert.equal(scrubBreadcrumb({ category: "console", message: "anything" }), null);
		assert.deepEqual(scrubBreadcrumb({ category: "navigation", data: { from: "/contacts?q=jane@example.com", to: "/contacts" } }), {
			category: "navigation",
			data: { from: "/contacts?q=[filtered]", to: "/contacts" },
		});
	});

	test("the SDK starts with the build's release, the environment, no personal data, no tracing and the scrubbers", () => {
		return withEnv({ NEXT_PUBLIC_SENTRY_RELEASE: "4f2a9c1" }, () => {
			const options = getReportingOptions(DSN);
			assert.equal(options.dsn, DSN);
			assert.equal(options.release, "4f2a9c1");
			assert.equal(options.environment, process.env.NODE_ENV);
			assert.equal(options.sendDefaultPii, false);
			assert.equal(options.tracesSampleRate, 0);
			assert.equal(options.beforeSend, scrubEvent);
			assert.equal(options.beforeBreadcrumb, scrubBreadcrumb);
		});
	});
});

const RENDER_ERROR = {
	request: { path: "/contacts", method: "GET", headers: {} },
	context: { routerKind: "App Router", routePath: "/(app)/contacts", routeType: "render" },
};
const JOB_ERROR = {
	request: { path: "/api/jobs/send-batch", method: "POST", headers: {} },
	context: { routerKind: "App Router", routePath: "/api/jobs/send-batch", routeType: "route" },
};

describe("error reporting without a DSN", () => {
	test("the SDK never starts and nothing is captured", async () => {
		assert.equal(process.env.SENTRY_DSN, undefined);
		await startErrorReporting();
		await reportRequestError(new Error("Render failed"), RENDER_ERROR.request, RENDER_ERROR.context);
		assert.deepEqual(calls, { init: [], requestErrors: [] });
	});
});

describe("error reporting with a DSN", () => {
	test("the server starts the SDK with the scrubbing options", () =>
		withEnv({ SENTRY_DSN: DSN }, async () => {
			await startErrorReporting();
			assert.equal(calls.init.length, 1);
			assert.equal(calls.init[0].dsn, DSN);
			assert.equal(calls.init[0].beforeSend, scrubEvent);
		}));

	test("request errors go to the SDK as Next.js reports them", () =>
		withEnv({ SENTRY_DSN: DSN }, async () => {
			const error = new Error("Render failed");
			await reportRequestError(error, RENDER_ERROR.request, RENDER_ERROR.context);
			assert.deepEqual(calls.requestErrors, [{ error, ...RENDER_ERROR, tags: {} }]);
		}));

	test("a background job or a cron run that fails is tagged with its name", () =>
		withEnv({ SENTRY_DSN: DSN }, async () => {
			const error = new Error("The database is down");
			await reportRequestError(error, JOB_ERROR.request, JOB_ERROR.context);
			const cron = { ...JOB_ERROR.context, routePath: "/api/cron/hourly" };
			await reportRequestError(error, JOB_ERROR.request, cron);
			assert.deepEqual(
				calls.requestErrors.map(({ tags }) => tags),
				[{ job: "jobs/send-batch" }, { job: "cron/hourly" }]
			);
		}));
});
