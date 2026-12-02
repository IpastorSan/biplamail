import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

// The database reached without a Mongoose model skips the account plugin (lib/account-scope.js), so nothing refuses a
// query that forgot its account. That only happens in the files below, each reviewed for which documents its filters can
// reach, and only as many times as was reviewed: a new raw access, here or anywhere else, gets the same review first.
const REVIEWED = {
	"lib/accounts.js": {
		lines: 7,
		reason:
			"Better Auth's users and sign-in methods, by a user's own ID (a session's, a token's or an account's ownerId), by an address the sign-in form normalized, or for the admins' account search",
	},
	"lib/admin-stats.js": { lines: 2, reason: "The owners' emails of accounts the admin pages and admin alerts list, and the admins' own users" },
	"lib/auth.js": {
		lines: 4,
		reason: "Hands Better Auth the database for its own collections, and asks the server whether it has a replica set; no customer model goes through it",
	},
	"lib/db.js": { lines: 2, reason: "Hands the driver's pool to Vercel to close idle connections, and pings the server for /api/health; no queries" },
	"lib/oauth.js": {
		lines: 1,
		reason: "Through its collection() helper: Better Auth's OAuth consents and tokens, always by the account owner's user ID or a verified token's, and its registered apps by client ID",
	},
	"lib/team.js": {
		lines: 2,
		reason: "The users who joined a team the owner's own scoped query listed, and an invitation's owner, found from its token's account",
	},
	"scripts/seed-demo.mjs": { lines: 5, reason: "Writes the demo user and its sessions, then empties only a database named *demo; never runs on a server" },
};

const SCANNED = ["app", "components", "lib", "models", "scripts"];
const SOURCE = /\.(?:js|jsx|mjs|cjs)$/;

const RAW_ACCESS = [
	// mongoose.connection.db, .collection(), .getClient(), .useDb() …: the native driver behind Mongoose.
	/\bconnections?\s*\.\s*(?:db|collections?|client|getClient|useDb)\b/,
	/\bconnections\s*\[/,
	// const { db } = mongoose.connection
	/\{[^{}]*\b(?:db|client|collections?)\b[^{}]*\}\s*=\s*(?:[\w$]+\s*\.\s*)*connection\b/,
	// A Model's own collection: Contact.collection.find() bypasses its hooks. Its name is harmless.
	/\.collection\s*\.\s*(?!collectionName\b)[\w$]+/,
	// A handle on the database: db.collection(), Model.db.collection(), db.dropDatabase() …
	/\bdb\s*\.\s*(?:collection|collections|admin|command|aggregate|dropDatabase|listCollections)\b/,
	/\bmongoose\s*\.\s*mongo\b/,
	/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)["'](?:mongodb|better-auth\/adapters\/mongodb)["']/,
];

const root = fileURLToPath(new URL("..", import.meta.url));

function listSources(dir) {
	if (!existsSync(join(root, dir))) return [];
	return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return entry.name === "node_modules" ? [] : listSources(path);
		return SOURCE.test(entry.name) ? [path] : [];
	});
}

function listRootSources() {
	return readdirSync(root, { withFileTypes: true })
		.filter((entry) => entry.isFile() && SOURCE.test(entry.name))
		.map((entry) => entry.name);
}

function isComment(line) {
	return /^\s*(?:\/\/|\/?\*)/.test(line);
}

// The lines of code that reach the database without a model.
function findRawAccess(source) {
	return source
		.split("\n")
		.map((line, index) => ({ line: index + 1, text: line.trim() }))
		.filter(({ text }) => !isComment(text) && RAW_ACCESS.some((pattern) => pattern.test(text)));
}

function scan() {
	const files = [...SCANNED.flatMap(listSources), ...listRootSources()].map((path) => relative(root, join(root, path)).split(sep).join("/"));
	return new Map(
		files.map((file) => [file, findRawAccess(readFileSync(join(root, file), "utf8"))]).filter(([, found]) => found.length > 0)
	);
}

test("the scanner finds each way past the models and leaves the models alone", () => {
	const raw = [
		"const users = await mongoose.connection.db.collection(\"users\").find({}).toArray();",
		"\treturn mongoose.connection.db",
		"const { db } = mongoose.connection;",
		"await db.collection(\"sessions\").insertOne(session);",
		"await Contact.collection.updateMany({}, { $set: { status: \"unsubscribed\" } });",
		"await Contact.db.collection(\"contacts\").deleteMany({});",
		"const client = mongoose.connection.getClient();",
		"const other = mongoose.connection.useDb(\"other\");",
		"mongoose.connections[0].db",
		"await mongoose.connection.collection(\"campaigns\").findOne({ _id });",
		"import { MongoClient } from \"mongodb\";",
		"const { MongoClient } = require(\"mongodb\");",
		"import { mongodbAdapter } from \"better-auth/adapters/mongodb\";",
		"const id = new mongoose.mongo.ObjectId();",
	];
	for (const line of raw) assert.equal(findRawAccess(line).length, 1, line);

	const modeled = [
		"await Contact.find(scoped(account, { newsletterId })).lean();",
		"const name = Contact.collection.collectionName;",
		"await connectDb();",
		"// mongoose.connection.db reaches the driver",
		"const { connection } = await authenticateRequest(request);",
		"connectedApps: (await listConnectedApps(account)).map((app) => toConnectedApp(app, connection)),",
		"import { connectDb } from \"@/lib/db\";",
		"const { lastRun, problem } = connection;",
	];
	for (const line of modeled) assert.deepEqual(findRawAccess(line), [], line);
});

test("the database is reached without a model only where it was reviewed, as many times as was reviewed", () => {
	const found = scan();
	const unreviewed = [...found]
		.filter(([file]) => !REVIEWED[file])
		.flatMap(([file, lines]) => lines.map(({ line, text }) => `${file}:${line} ${text}`));
	assert.deepEqual(
		unreviewed,
		[],
		"Raw database access skips the account plugin. Query through a model with scoped(), or review it and add the file to REVIEWED"
	);
	for (const [file, { lines }] of Object.entries(REVIEWED)) {
		const inFile = found.get(file) ?? [];
		assert.equal(
			inFile.length,
			lines,
			`${file} reaches the database without a model on ${inFile.length} lines, reviewed for ${lines}: review what changed, then update REVIEWED\n${inFile.map(({ line, text }) => `  ${line}: ${text}`).join("\n")}`
		);
	}
});
