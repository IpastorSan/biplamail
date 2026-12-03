#!/usr/bin/env node
// The help center's screenshots (components/FigureHelp.jsx): each figure, where it's taken and what it shows, and the step
// that turns a capture into the 1600×1000 WebP the article loads, <name>.webp in Spanish and <name>.en.webp in English.
//
// 1. A demo server: a database seeded with scripts/seed-demo.mjs (which says how), scripts/demo-images served for its
//    pictures, and the app on it (next start), self-hosted, with SENDING_ENABLED=true, SHARED_DOMAIN=biplamail.net and
//    ARCHIVE_CNAME_TARGET set, so sends, websites and their custom code show as they do for people. Set
//    ALLOWED_EMAILS=@example.com too, or the self-hosted server sends the seed's sessions back to sign-in.
// 2. In a browser signed in with the seed's session cookie for the language, with biplamail-locale set to it (es or en) and
//    the newsletter cookie to its newsletter, open each figure's page below and bring it to what the figure shows.
//    Zooming the page (html { zoom: 1.25 }) keeps the text sharp in a 16:10 capture of the part that matters.
// 3. node scripts/help-screenshots.mjs <capture.png> <figure> <es|en>, like contacts/tags: it crops the capture to 16:10
//    from its center and scales it to 1600×1000.
//
//   node scripts/help-screenshots.mjs --list             the figures and how to set each one up
//   node scripts/help-screenshots.mjs --summary <folder>   the summary email of newsletters/summary-email, made-up numbers
//                                                          and each language's newsletter, as summary-<es|en>.html
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const WIDTH = 1600;
const HEIGHT = 1000;
const LOCALES = ["es", "en"];

// Paths use the seed's ids: {campaigns.tools} is the sent issue, {campaigns.<draft>} its drafts, {contacts.ana} and
// {contacts.lena} two contacts, {segment} the engaged segment.
export const FIGURES = {
	"contacts/contacts-page": { path: "/contacts", shows: "The list under its search and filters, the import banner closed." },
	"contacts/select-contacts": { path: "/contacts", shows: "Four contacts ticked, the selection bar at the bottom." },
	"contacts/contact-page": { path: "/contacts/{contacts.ana}", shows: "Ana: the globe, 3 emails, 67% opened, 33% clicked, then her activity." },
	"contacts/tags": { path: "/contacts", shows: "A contact's ⋯ menu, Edit tags open." },
	"contacts/fields": { path: "/contacts", shows: "Fields open: the six fields and a new one's name and type." },
	"contacts/segment": { path: "/contacts/segments/{segment}", shows: "The engaged segment's cards and contacts." },
	"contacts/add-contacts": { path: "/contacts", shows: "Add contacts open." },
	"design/themes": { path: "/newsletters/design", shows: "The themes, Biplamail in use." },
	"importing-contacts/check": { path: "/contacts", shows: "Add contacts › Import a CSV with a beehiiv export picked: its preview and columns." },
	"importing-contacts/left-out": { path: "/contacts", shows: "The import banner with Left out open." },
	"newsletters/settings": { path: "/newsletters", shows: "The settings overview." },
	"newsletters/welcome-email": { path: "/newsletters/welcome", shows: "Its switch turned on, the double opt-in note, the email." },
	"newsletters/signup-form": { path: "/newsletters/form", shows: "Its switch on and the card preview." },
	"newsletters/summary-email": { path: "--summary", shows: "The summary email, opened with its dark-mode styles removed." },
	"notifications/bell": { path: "/", shows: "The notifications open beside the sidebar: three new above a paused campaign." },
	"sending/review": { path: "/campaigns/{campaigns.picture}", shows: "The review step's checklist, test email and preview." },
	"sending/where": { path: "/campaigns/{campaigns.picture}", shows: "The send step's Where it goes card." },
	"sending/who": { path: "/campaigns/{campaigns.picture}", shows: "The send step's To menu open." },
	"sending/schedule": { path: "/campaigns/{campaigns.picture}", shows: "The send step with Schedule picked: calendar and times." },
	"sending/report": { path: "/campaigns/{campaigns.tools}", shows: "The report's cards and its hour-by-hour chart." },
	"sending/click-map": { path: "/campaigns/{campaigns.tools}", shows: "Links tab: the issue with its click counts." },
	"sending/website-tab": { path: "/campaigns/{campaigns.tools}", shows: "Website tab: its card and page views." },
	"sending/recipients": { path: "/campaigns/{campaigns.tools}", shows: "Recipients tab: its filters and recipients." },
	"website-analytics/analytics-card": { path: "/newsletters/website", shows: "The Analytics card." },
	"website/web-page": { path: "/campaigns/{campaigns.tools}/web", shows: "The issue's web page in the editor and its card." },
	"website/code-to-paste": { path: "/newsletters/form", shows: "Code to paste, AI agent tab." },
	"writing/slash-menu": { path: "/campaigns/{campaigns.writing}", shows: "/ typed in an empty paragraph." },
	"writing/picture-toolbar": { path: "/campaigns/{campaigns.picture}", shows: "The picture clicked, its toolbar." },
	"writing/button": { path: "/campaigns/{campaigns.writing}", shows: "The button clicked, the bar above it." },
	"writing/html-block": { path: "/campaigns/{campaigns.html}", shows: "The second HTML block open." },
	"writing/moving-blocks": { path: "/campaigns/{campaigns.moving}", shows: "The third heading dragged by its grip, mid-drag." },
	"writing/problems": { path: "/campaigns/{campaigns.problems}", shows: "The dots, the link's one hovered." },
	"writing/fields": { path: "/campaigns/{campaigns.fields}", shows: "{{ typed after the greeting: the fields suggested." },
	"writing/section": { path: "/campaigns/{campaigns.writing}", shows: "The section's settings open." },
	"writing/preview": { path: "/campaigns/{campaigns.preview}", shows: "Preview as Lena." },
	"writing/test-email": { path: "/campaigns/{campaigns.picture}", shows: "Send a test: two addresses, saved as default, as Lena." },
};

export function getFigureFile(figure, locale) {
	return join(ROOT, "public/help", `${figure}${locale === "en" ? ".en" : ""}.webp`);
}

// The capture's largest 16:10 middle, scaled to the figure's size.
export async function convertCapture(capture, figure, locale) {
	if (!FIGURES[figure]) throw new Error(`Unknown figure ${figure}: see --list`);
	if (!LOCALES.includes(locale)) throw new Error(`The language is es or en, not ${locale}`);
	const file = getFigureFile(figure, locale);
	await mkdir(dirname(file), { recursive: true });
	await sharp(capture).resize(WIDTH, HEIGHT, { fit: "cover", kernel: "lanczos3" }).webp({ quality: 88 }).toFile(file);
	return file;
}

// The summary email as Biplamail sends it, for a week with 46 new subscribers and eight weeks of bars. Its links lead
// to appUrl, whose icon it shows.
async function writeSummaryEmails(folder, appUrl = "http://localhost:3000") {
	registerHooks({
		resolve(specifier, context, nextResolve) {
			if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
			const path = ["", ".js"].map((extension) => `${ROOT}${specifier.slice(2)}${extension}`).find(existsSync);
			return path ? { url: pathToFileURL(path).href, shortCircuit: true } : nextResolve(specifier, context);
		},
	});
	const { renderSummaryEmail } = await import("../lib/summary-email.js");
	const { getSummaryPeriod } = await import("../lib/summary.js");
	const period = getSummaryPeriod({ frequency: "weekly", todayKey: "2026-11-23", timeZone: "Europe/Madrid" });
	const week = (index) => new Date(Date.UTC(2026, 8, 28 + index * 7)).toISOString().slice(0, 10);
	const bars = [21, 26, 19, 28, 33, 30, 38, 46].map((joined, index) => ({ startKey: week(index), endKey: week(index), joined, left: 1 }));
	const links = { appUrl, logoUrl: `${appUrl}/icon-192.png`, dashboardUrl: appUrl, campaignUrl: appUrl, settingsUrl: appUrl, oneClickUrl: appUrl, shareUrl: `${appUrl}/share` };
	await mkdir(folder, { recursive: true });
	for (const [locale, name] of [["es", "La Despensa"], ["en", "Field Notes"]]) {
		const newsletter = {
			id: locale,
			name,
			url: appUrl,
			subscribers: { joined: 46, left: 3, total: 1272, previousTotal: 1229, previousJoined: 38, bars },
			unsubscribed: 3,
			previousUnsubscribed: 0,
			issue: null,
			line: "More people joined this week than in any week of the last two months.",
		};
		const { html } = renderSummaryEmail({ frequency: "weekly", period, newsletter, links, postalAddress: "" });
		await writeFile(join(folder, `summary-${locale}.html`), html);
	}
}

async function main() {
	const args = process.argv.slice(2);
	if (args[0] === "--list") {
		for (const [figure, { path, shows }] of Object.entries(FIGURES)) console.log(`${figure.padEnd(34)} ${path.padEnd(32)} ${shows}`);
		return;
	}
	if (args[0] === "--summary" && args[1]) return writeSummaryEmails(args[1], args[2]);
	if (args.length !== 3) throw new Error("Usage: node scripts/help-screenshots.mjs <capture.png> <figure> <es|en>, --list or --summary <folder>");
	console.log(await convertCapture(...args));
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((error) => {
		console.error(error.message);
		process.exit(1);
	});
}
