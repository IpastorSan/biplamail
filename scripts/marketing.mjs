#!/usr/bin/env node
// Plugs Biplamail Cloud's private marketing module (landing, pricing, legal pages) into this checkout, or takes it out.
// next.config.mjs and tests/setup/hooks.mjs switch to its site extensions when its files are here; without them the
// app is the open source's. The paths are in .gitignore: never commit them.
//
// The files are copied, not symlinked: Turbopack, in next dev and next build alike, refuses a symlink whose target
// leaves the project root. So edit them in the private repo, and run `watch` while you do to copy each change over.
//
// The private repo is $BIPLAMAIL_MARKETING_DIR (or the older $MAILFAST_MARKETING_DIR), else biplamail-marketing beside the main checkout (from a worktree too).
//
// Usage: node scripts/marketing.mjs link|unlink|status|watch
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, watch } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const PATHS = ["lib/marketing", "components/marketing", "app/(site)/(marketing)"];

function git(...args) {
	return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

function findMarketingDir() {
	const dir = process.env.BIPLAMAIL_MARKETING_DIR || process.env.MAILFAST_MARKETING_DIR;
	if (dir) return resolve(dir);
	// The common .git directory is the main checkout's, whichever worktree this runs in.
	const mainRoot = dirname(git("rev-parse", "--path-format=absolute", "--git-common-dir"));
	return resolve(mainRoot, "../biplamail-marketing");
}

// Every file under path, relative to it.
function listFiles(path) {
	if (!existsSync(path)) return [];
	return readdirSync(path, { recursive: true }).filter((file) => statSync(join(path, file)).isFile()).sort();
}

function isSameCopy(source, target) {
	const files = listFiles(source);
	const copied = listFiles(target);
	return files.length === copied.length && files.every((file, index) => file === copied[index] && readFileSync(join(source, file)).equals(readFileSync(join(target, file))));
}

// A path git tracks here is the public repo's own, never the module's copy: refuse to overwrite or delete it.
function assertUntracked(path) {
	if (git("ls-files", "--", path)) throw new Error(`${path} has files git tracks in this checkout: refusing to touch it.`);
}

function copy(source, path) {
	assertUntracked(path);
	rmSync(join(ROOT, path), { recursive: true, force: true });
	cpSync(join(source, path), join(ROOT, path), { recursive: true });
}

function link(source) {
	const missing = PATHS.filter((path) => !existsSync(join(source, path)));
	if (missing.length > 0) throw new Error(`${source} lacks ${missing.join(", ")}: is BIPLAMAIL_MARKETING_DIR right?`);
	for (const path of PATHS) copy(source, path);
	console.log(`Copied the marketing module from ${source}.`);
}

function unlink() {
	for (const path of PATHS) {
		assertUntracked(path);
		rmSync(join(ROOT, path), { recursive: true, force: true });
	}
	console.log("Removed the marketing module: this checkout is the open source's.");
}

function status(source) {
	console.log(`Marketing module: ${source}${existsSync(source) ? "" : " (missing)"}`);
	for (const path of PATHS) {
		const here = existsSync(join(ROOT, path));
		const state = !here ? "absent" : isSameCopy(join(source, path), join(ROOT, path)) ? "linked" : "linked, out of date (run link)";
		console.log(`  ${path}: ${state}`);
	}
}

// Copies the module, then copies each path again whenever something under it changes in the private repo.
function watchModule(source) {
	link(source);
	const timers = new Map();
	for (const path of PATHS) {
		watch(join(source, path), { recursive: true }, () => {
			clearTimeout(timers.get(path));
			timers.set(
				path,
				setTimeout(() => {
					copy(source, path);
					console.log(`Copied ${path}.`);
				}, 100)
			);
		});
	}
	console.log("Watching for changes (Ctrl-C to stop; the copies stay).");
}

const COMMANDS = { link, unlink, status, watch: watchModule };
const command = COMMANDS[process.argv[2]];
if (!command) {
	console.error("Usage: node scripts/marketing.mjs link|unlink|status|watch");
	process.exit(1);
}
try {
	command(findMarketingDir());
} catch (error) {
	console.error(error.message);
	process.exit(1);
}
