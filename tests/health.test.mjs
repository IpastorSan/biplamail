import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { withEnv } from "./helpers/app.mjs";
import { startMongo } from "./helpers/mongo.mjs";

const STRONG = { BETTER_AUTH_SECRET: "s".repeat(32), SUPPRESSION_HASH_KEY: "k".repeat(32) };
const CLOUD = { ...STRONG, BIPLAMAIL_CLOUD: "true", STRIPE_SECRET_KEY: "sk_live_x", STRIPE_WEBHOOK_SECRET: "whsec_x", RESEND_API_KEY: "re_x" };

let mongo;
let GET;
let proxy;
let address = 0;

before(async () => {
	mongo = await startMongo();
	process.env.MONGODB_URI = mongo.uri;
	({ GET } = await import("../app/api/health/route.js"));
	({ proxy } = await import("../proxy.js"));
});

after(async () => {
	await mongoose.disconnect();
	await mongo?.stop();
});

// Each check from its own address, so the rate limit only counts where a test means it to.
function check({ ip = `198.51.100.${++address}`, host = "localhost:3000", token } = {}) {
	return GET(new Request(`http://${host}/api/health`, { headers: { host, "x-forwarded-for": ip, ...(token && { "x-health-token": token }) } }));
}

test("healthy: 200 with the database up, never cached, and no version", () =>
	withEnv({ ...STRONG, BIPLAMAIL_CLOUD: "", HEALTH_TOKEN: "h".repeat(32) }, async () => {
		const response = await check();
		assert.equal(response.status, 200);
		assert.equal(response.headers.get("cache-control"), "no-store");
		const body = await response.json();
		assert.deepEqual(Object.keys(body), ["ok", "db"]);
		assert.equal(body.ok, true);
		assert.equal(body.db, "up");
		assert.deepEqual(Object.keys(await (await check({ token: "wrong" })).json()), ["ok", "db"]);
	}));

test("the version only with HEALTH_TOKEN in x-health-token", async () => {
	await withEnv({ ...STRONG, BIPLAMAIL_CLOUD: "", HEALTH_TOKEN: "h".repeat(32) }, async () => {
		const body = await (await check({ token: "h".repeat(32) })).json();
		assert.match(body.version, /^\d+\.\d+\.\d+$/);
	});
	await withEnv({ ...STRONG, BIPLAMAIL_CLOUD: "", HEALTH_TOKEN: "" }, async () => {
		assert.equal((await (await check({ token: "anything" })).json()).version, undefined);
	});
});

test("a setting the server refuses to run with answers 503 with its name, never a value", () =>
	withEnv(CLOUD, async () => {
		delete process.env.STRIPE_SECRET_KEY;
		const response = await check();
		assert.equal(response.status, 503);
		const body = await response.json();
		assert.equal(body.ok, false);
		assert.equal(body.db, "up");
		assert.match(body.problems[0], /STRIPE_SECRET_KEY has to be set/);
		assert.equal(JSON.stringify(body).includes("whsec_x") || JSON.stringify(body).includes("re_x"), false);
	}));

test("one address checking too often is refused", () =>
	withEnv(STRONG, async () => {
		const ip = "203.0.113.50";
		for (let i = 0; i < 60; i++) assert.equal((await check({ ip })).status, 200);
		assert.equal((await check({ ip })).status, 429);
		assert.equal((await check()).status, 200, "other addresses still get through");
	}));

test("the proxy lets it through without a session on any host, even one it would look up in the database", async () => {
	for (const host of ["localhost:3000", "biplamail:3000", "news.example.com"]) {
		const response = await proxy(new NextRequest(`http://${host}/api/health`, { headers: { host } }));
		assert.equal(response.headers.get("x-middleware-next"), "1", host);
	}
});

// Last: it stops the database.
test("with the database down it answers 503 within about a second", () =>
	withEnv(STRONG, async () => {
		await mongo.stop();
		const started = Date.now();
		const response = await check();
		assert.ok(Date.now() - started < 2500, `took ${Date.now() - started} ms`);
		assert.equal(response.status, 503);
		const body = await response.json();
		assert.equal(body.ok, false);
		assert.equal(body.db, "down");
		mongo = null;
	}));
