import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { AUTH_NAMESPACES, getMessages, pickMessages, READER_NAMESPACES } from "../lib/i18n/messages.js";
import { LOCALES } from "../lib/i18n/config.js";

// A root layout sends the browser only the messages its folder's client components read (components/RootDocument.jsx):
// a useT outside its list shows the key instead of the copy. These read the imports from each folder's pages and
// layouts across the "use client" boundary, as the bundler does, and collect every namespace useT is given there.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const EXTENSIONS = ["", ".js", ".jsx", ".mjs", "/index.js", "/index.jsx"];
const ROUTE_FILE = /\/(page|layout|not-found|error|loading|template)\.jsx?$/;
const IMPORT = /(?:import|export)\s[^;]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|^import\s+["']([^"']+)["']/gm;

const LAYOUTS = {
	"app/archive": READER_NAMESPACES,
	"app/unsubscribe": READER_NAMESPACES,
	"app/confirm": READER_NAMESPACES,
	"app/keep": READER_NAMESPACES,
	"app/signin": AUTH_NAMESPACES,
	"app/welcome": AUTH_NAMESPACES,
	"app/oauth": AUTH_NAMESPACES,
	"app/restore": AUTH_NAMESPACES,
	"app/join": AUTH_NAMESPACES,
	"app/summary": AUTH_NAMESPACES,
};

function resolveImport(from, specifier) {
	let base;
	if (specifier.startsWith("@/")) base = join(ROOT, specifier.slice(2));
	else if (specifier.startsWith(".")) base = resolve(dirname(from), specifier);
	else return null;
	return EXTENSIONS.map((extension) => base + extension).find((path) => existsSync(path) && statSync(path).isFile()) ?? null;
}

function walk(folder) {
	return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)]
	);
}

// The modules that reach the browser from these files: client modules and what they import, short of server actions.
function clientModules(entries) {
	const client = new Set();
	const visited = new Set();
	const stack = entries.map((file) => [file, false]);
	while (stack.length) {
		const [file, underClient] = stack.pop();
		const source = readFileSync(file, "utf8");
		if (/^\s*["']use server["']/.test(source)) continue;
		const isClient = underClient || /^\s*["']use client["']/.test(source);
		const key = `${file}:${isClient}`;
		if (visited.has(key) || (!isClient && visited.has(`${file}:true`))) continue;
		visited.add(key);
		if (isClient) client.add(file);
		for (const match of source.matchAll(IMPORT)) {
			const path = resolveImport(file, match[1] ?? match[2] ?? match[3]);
			if (path && /\.m?jsx?$/.test(path)) stack.push([path, isClient]);
		}
	}
	return client;
}

// "namespace.part" for each useT in the files, with the file it's in.
function translatorNamespaces(files) {
	return [...files].flatMap((file) =>
		[...readFileSync(file, "utf8").matchAll(/\buseT\(([^)]*)\)/g)].flatMap((match) =>
			[...match[1].matchAll(/"([^"]+)"/g)].map(([, namespace]) => ({ namespace, file: relative(ROOT, file) }))
		)
	);
}

const covers = (list, namespace) => list.some((name) => namespace === name || namespace.startsWith(`${name}.`));

describe("root layouts' messages", () => {
	for (const [folder, namespaces] of Object.entries(LAYOUTS)) {
		test(`${folder} sends every namespace its client components read`, () => {
			const entries = walk(join(ROOT, folder)).filter((file) => ROUTE_FILE.test(file));
			assert.ok(entries.length > 0, folder);
			const missing = translatorNamespaces(clientModules(entries)).filter(({ namespace }) => !covers(namespaces, namespace));
			assert.deepEqual(missing, []);
		});

		test(`${folder}'s pages send no whole catalog of their own`, () => {
			const whole = walk(join(ROOT, folder)).filter((file) => /getMessages\(/.test(readFileSync(file, "utf8")));
			assert.deepEqual(whole.map((file) => relative(ROOT, file)), []);
		});
	}

	test("the browser's i18n module carries no messages", () => {
		const reached = clientModules([join(ROOT, "lib/i18n/client.js")]);
		assert.ok(reached.has(join(ROOT, "lib/i18n/fallback.js")));
		assert.ok(!reached.has(join(ROOT, "lib/i18n/messages.js")));
		assert.ok(![...reached].some((file) => file.startsWith(join(ROOT, "messages"))));
	});

	test("each listed namespace is in every locale", () => {
		for (const locale of LOCALES) {
			for (const name of [...READER_NAMESPACES, ...AUTH_NAMESPACES]) {
				const value = name.split(".").reduce((messages, key) => messages?.[key], getMessages(locale));
				assert.equal(typeof value, "object", `${locale}: ${name}`);
			}
		}
	});

	test("pickMessages keeps the listed namespaces and parts of namespaces", () => {
		const messages = getMessages("es");
		assert.deepEqual(pickMessages("es", ["reader", "campaigns.frameIssue"]), {
			reader: messages.reader,
			campaigns: { frameIssue: messages.campaigns.frameIssue },
		});
	});
});
