import assert from "node:assert/strict";
import { test } from "node:test";
import { log, withLogContext, withRequestLog } from "../lib/log.js";
import { withEnv } from "./helpers/app.mjs";

// What each console method got while run ran, with LOG_LEVEL at level.
async function capture(run, level = "debug") {
	const lines = [];
	const saved = { debug: console.debug, info: console.info, warn: console.warn, error: console.error };
	for (const method of Object.keys(saved)) console[method] = (...args) => lines.push({ method, args });
	try {
		await withEnv({ LOG_LEVEL: level }, run);
	} finally {
		Object.assign(console, saved);
	}
	return lines;
}

test("each line is one JSON object: time, level, scope and message first, then the fields", async () => {
	const lines = await capture(() => {
		log.info("hourly", "Done", { imports: 2 });
		log.warn("domains", "example.org not read again: timeout");
		log.error("actions", "sendCampaign failed", new TypeError("boom"));
	});
	assert.deepEqual(
		lines.map(({ method, args }) => [method, args.length]),
		[["info", 1], ["warn", 1], ["error", 1]]
	);
	const [info, warn, error] = lines.map(({ args: [line] }) => JSON.parse(line));
	assert.deepEqual(Object.keys(info), ["time", "level", "scope", "msg", "imports"]);
	assert.ok(!Number.isNaN(Date.parse(info.time)));
	assert.deepEqual({ ...info, time: null }, { time: null, level: "info", scope: "hourly", msg: "Done", imports: 2 });
	assert.equal(warn.level, "warn");
	assert.equal(error.error.name, "TypeError");
	assert.equal(error.error.message, "boom");
	assert.match(error.error.stack, /log\.test\.mjs/);
	for (const { args } of lines) assert.ok(!args[0].includes("\n"), "one line each");
});

test("no email address or credential reaches a line", async () => {
	const secrets = {
		email: "jane.doe+news@example.co.uk",
		apiKey: `mc_${"a".repeat(43)}`,
		stripe: "sk_live_51Habcdefghij",
		webhook: "whsec_abcdefghijkl",
		resend: "re_123456789_abcdef",
		telegram: `123456789:${"A".repeat(35)}`,
		jwt: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.c2lnbmF0dXJl",
		random: "Zx9".repeat(20),
		open: "6a0000000000000000000001.Zx9Zx9Zx9Zx9Zx9Zx9Zx9Zx",
	};
	const lines = await capture(() => {
		log.info("activity", `New sign-in | ${secrets.email} | IP 198.51.100.1`);
		log.error("signin", `Code for ${secrets.email} failed`, new Error(`Rejected ${secrets.email} with ${secrets.apiKey}`));
		log.warn("billing", "Keys", { stripe: secrets.stripe, note: `${secrets.webhook} ${secrets.resend} ${secrets.telegram} ${secrets.jwt} ${secrets.random} /o/${secrets.open}` });
		log.info("oauth", "Callback", { url: "https://biplamail.example.com/cb?code=abc123&state=xyz&next=%2F", authorization: "Bearer abc.def", token: "short", nested: { password: "hunter2" } });
	});
	const text = lines.map(({ args }) => args.join(" ")).join("\n");
	for (const [name, secret] of Object.entries(secrets)) assert.ok(!text.includes(secret), name);
	for (const leak of ["abc123", "xyz", "abc.def", "short", "hunter2", "@example"]) assert.ok(!text.includes(leak), leak);
	assert.match(text, /New sign-in \| \[email\] \| IP 198\.51\.100\.1/);
	assert.match(text, /next=%2F/, "other parameters stay");
});

test("ids stay readable: ObjectIds, UUIDs and hostnames are not secrets", async () => {
	const [{ args }] = await capture(() => log.info("tenants", "Account 6b1015ae3da31f7eba47f91b on news.example.com", { requestId: "0b7d3c1e-5f0a-4d55-9a8e-3f1c2b4a6d7e" }));
	const line = JSON.parse(args[0]);
	assert.equal(line.msg, "Account 6b1015ae3da31f7eba47f91b on news.example.com");
	assert.equal(line.requestId, "0b7d3c1e-5f0a-4d55-9a8e-3f1c2b4a6d7e");
});

test("lines inside a context carry its route, request id and account, nested contexts add to it", async () => {
	const request = new Request("https://biplamail.example.com/api/jobs/send-batch?x=1", { headers: { "upstash-message-id": "msg_1" } });
	const lines = await capture(() =>
		withRequestLog(request, () =>
			withLogContext({ accountId: "6b1015ae3da31f7eba47f91b" }, async () => {
				await Promise.resolve();
				log.error("send-batch", "Could not republish the batch");
			})
		)
	);
	const line = JSON.parse(lines[0].args[0]);
	assert.equal(line.route, "/api/jobs/send-batch");
	assert.equal(line.requestId, "msg_1");
	assert.equal(line.accountId, "6b1015ae3da31f7eba47f91b");
	assert.equal(line.msg, "Could not republish the batch", "fields never replace the message");
	const [generated] = await capture(() => withRequestLog(new Request("https://biplamail.example.com/api/health"), () => log.error("x", "y")));
	assert.match(JSON.parse(generated.args[0]).requestId, /^[0-9a-f-]{36}$/);
});

test("LOG_LEVEL hides what's below it; the tests run with errors only", async () => {
	assert.equal(process.env.LOG_LEVEL, "error");
	const lines = await capture(() => {
		log.info("x", "hidden");
		log.error("x", "shown");
	}, "warn");
	assert.equal(lines.length, 1);
	assert.equal(JSON.parse(lines[0].args[0]).msg, "shown");
});

test("a value JSON can't write still logs the message", async () => {
	const circular = {};
	circular.self = circular;
	const [{ args }] = await capture(() => log.error("x", "Could not handle it", { circular }));
	assert.deepEqual({ ...JSON.parse(args[0]), time: null }, { time: null, level: "error", scope: "x", msg: "Could not handle it", unserializable: true });
});
