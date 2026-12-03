#!/usr/bin/env node
// Renames MailCheap to Biplamail in every tracked file, the same way each time, so an upstream checkout run through
// it lines up with ours line for line and merges only conflict where the code really differs. See UPSTREAM.md.
// Usage: node scripts/rebrand.mjs [--check]   (--check lists what would change and exits 1 if anything would)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";

// Files that credit upstream or describe the fork, edited by hand.
const SKIP = new Set([
	"LICENSE",
	"NOTICE",
	"README.md",
	"SECURITY.md",
	"UPSTREAM.md",
	"CLAUDE.md",
	"package-lock.json",
	"scripts/rebrand.mjs",
]);

// Order matters: the protected upstream references first, then the longest forms.
const PROTECT = [/github\.com\/marclou\/mailcheap/g, /marclou\/mailcheap/g];
const RULES = [
	// Upstream's domain is mailcheap.ai, ours biplamail.com: written plain or escaped in a regular expression.
	[/(mailcheap)(\\?\.)ai\b/gi, "$1$2com"],
	// Upstream's shared sending domain is mailcheapmail.com, ours biplamail.net.
	[/mailcheapmail(\\?\.)com\b/gi, "biplamail$1net"],
	[/MailCheap/g, "Biplamail"],
	[/Mailcheap/g, "Biplamail"],
	[/MAILCHEAP/g, "BIPLAMAIL"],
	[/mailcheap/g, "biplamail"],
];
const RENAMES = [["components/LogoMailcheap.jsx", "components/LogoBiplamail.jsx"]];

const check = process.argv.includes("--check");
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const changed = [];

for (const file of files) {
	if (SKIP.has(file) || !existsSync(file)) continue;
	let text;
	try {
		const buffer = readFileSync(file);
		if (buffer.includes(0)) continue; // binary
		text = buffer.toString("utf8");
	} catch {
		continue;
	}
	if (!/mailcheap/i.test(text)) continue;
	const kept = [];
	let next = text;
	for (const pattern of PROTECT) next = next.replace(pattern, (match) => `\u0000${kept.push(match) - 1}\u0000`);
	for (const [pattern, replacement] of RULES) next = next.replace(pattern, replacement);
	next = next.replace(/\u0000(\d+)\u0000/g, (_, index) => kept[Number(index)]);
	if (next !== text) {
		changed.push(file);
		if (!check) writeFileSync(file, next);
	}
}

for (const [from, to] of RENAMES) {
	if (!existsSync(from)) continue;
	changed.push(`${from} -> ${to}`);
	if (!check) renameSync(from, to);
}

console.log(`${check ? "Would change" : "Changed"} ${changed.length} file(s)`);
if (check && changed.length > 0) {
	console.log(changed.join("\n"));
	process.exit(1);
}
