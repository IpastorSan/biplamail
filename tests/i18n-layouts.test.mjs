import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
	AUTH_NAMESPACES,
	CATALOG_NAMESPACES,
	DASHBOARD_NAMESPACES,
	getMessages,
	pickMessages,
	READER_NAMESPACES,
} from "../lib/i18n/messages.js";
import { LOCALES } from "../lib/i18n/config.js";
import { BROWSER_ALIASES } from "../next.config.mjs";

// A root layout sends the browser only the messages its folder's client components read (components/RootDocument.jsx):
// a useT outside its list shows the key instead of the copy, and so does a translator made outside React
// (lib/i18n/catalog.js) for a namespace not in its catalog list. These read the imports from each folder's pages and
// layouts across the "use client" boundary, as the bundler does, and collect every namespace useT and those
// translators are given there.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const EXTENSIONS = ["", ".js", ".jsx", ".mjs", "/index.js", "/index.jsx"];
const ROUTE_FILE = /\/(page|layout|not-found|error|loading|template)\.jsx?$/;
const IMPORT = /(?:import|export)\s[^;]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|^import\s+["']([^"']+)["']/gm;

// Each root folder: the namespaces its layout sends, and those it sends in every language for code outside React.
const READER = { namespaces: READER_NAMESPACES, catalog: [] };
const AUTH = { namespaces: AUTH_NAMESPACES, catalog: [] };
const DASHBOARD = { namespaces: DASHBOARD_NAMESPACES, catalog: CATALOG_NAMESPACES };
const LAYOUTS = {
	"app/archive": READER,
	"app/unsubscribe": READER,
	"app/confirm": READER,
	"app/keep": READER,
	"app/signin": AUTH,
	"app/welcome": AUTH,
	"app/oauth": AUTH,
	"app/restore": AUTH,
	"app/join": AUTH,
	"app/summary": AUTH,
	"app/(app)": DASHBOARD,
	"app/(account)": DASHBOARD,
	"app/admin": DASHBOARD,
};

// The translators made outside React, with the namespace each takes by default.
const CATALOG_TRANSLATORS = { createT: null, getLanguageT: "emails", getNewsletterT: "emails" };
// Where they're defined, from a namespace they're given.
const CATALOG_MODULES = ["lib/i18n/locale.js", "lib/newsletter-i18n.js"];

function resolveImport(from, specifier, isClient) {
	if (isClient && BROWSER_ALIASES[specifier]) return join(ROOT, BROWSER_ALIASES[specifier]);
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
// isClient: the files are imported from client modules already.
function clientModules(entries, isClient = false) {
	const client = new Set();
	const visited = new Set();
	const stack = entries.map((file) => [file, isClient]);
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
			const path = resolveImport(file, match[1] ?? match[2] ?? match[3], isClient);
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

// "namespace.part" for each translator made outside React in the files, with the file it's in: a namespace that isn't
// written out reads as null, which no list covers.
function catalogNamespaces(files) {
	const call = new RegExp(`\\b(${Object.keys(CATALOG_TRANSLATORS).join("|")})\\(((?:[^()]|\\([^()]*\\))*)\\)`, "g");
	return [...files]
		.filter((file) => !CATALOG_MODULES.includes(relative(ROOT, file)))
		.flatMap((file) =>
			[...readFileSync(file, "utf8").matchAll(call)].map(([, name, args]) => {
				const [, namespace] = args.split(/,(?![^(]*\))/).map((arg) => arg.trim());
				const literal = namespace?.match(/^"([^"]+)"$/)?.[1];
				return { namespace: namespace === undefined ? CATALOG_TRANSLATORS[name] : (literal ?? null), file: relative(ROOT, file) };
			})
		);
}

const covers = (list, namespace) => namespace !== null && list.some((name) => namespace === name || namespace.startsWith(`${name}.`));

function folderModules(folder) {
	const entries = walk(join(ROOT, folder)).filter((file) => ROUTE_FILE.test(file));
	assert.ok(entries.length > 0, folder);
	return clientModules(entries);
}

describe("root layouts' messages", () => {
	for (const [folder, { namespaces, catalog }] of Object.entries(LAYOUTS)) {
		test(`${folder} sends every namespace its client components read`, () => {
			const sent = [...namespaces, ...catalog];
			const missing = translatorNamespaces(folderModules(folder)).filter(({ namespace }) => !covers(sent, namespace));
			assert.deepEqual(missing, []);
		});

		test(`${folder} sends in every language what its code outside React reads`, () => {
			const missing = catalogNamespaces(folderModules(folder)).filter(({ namespace }) => !covers(catalog, namespace));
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

	test("no page's browser code carries the whole catalog", () => {
		const entries = walk(join(ROOT, "app")).filter((file) => ROUTE_FILE.test(file));
		const reached = [...clientModules(entries)].map((file) => relative(ROOT, file));
		assert.deepEqual(reached.filter((file) => file === "lib/i18n/messages.js" || file.startsWith("messages/")), []);
	});

	test("the web page preview reads only what dashboard pages send in every language", () => {
		const modules = clientModules([join(ROOT, "components/PreviewIssuePage.jsx")], true);
		const missing = translatorNamespaces(modules).filter(({ namespace }) => !covers(CATALOG_NAMESPACES, namespace));
		assert.deepEqual(missing, []);
	});

	test("each listed namespace is in every locale", () => {
		for (const locale of LOCALES) {
			for (const name of [...READER_NAMESPACES, ...AUTH_NAMESPACES, ...DASHBOARD_NAMESPACES, ...CATALOG_NAMESPACES]) {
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

	test("pickMessages leaves the catalog as it is when a namespace is listed whole and in part", () => {
		const keys = Object.keys(getMessages("es").editor);
		const picked = pickMessages("es", ["editor", "editor.slash", "emails.footer", "emails"]);
		assert.equal(picked.editor, getMessages("es").editor);
		assert.equal(picked.emails, getMessages("es").emails);
		assert.deepEqual(Object.keys(getMessages("es").editor), keys);
	});
});
