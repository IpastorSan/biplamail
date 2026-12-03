import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
	RISK_FLAGS,
	RISK_SIGNALS_KEY,
	getFileNameLabels,
	getImportChunkSignals,
	getImportShares,
	getProfileSignals,
	getRiskFlags,
	getSignupSignals,
	looksRandom,
	pickLinkToCheck,
	readRiskSignals,
} from "../lib/account-risk-rules.js";
import { checkWebsite } from "../lib/website-check.js";
import { activate, addAuthor, as, catchRedirect, form, mockRdap, signIn, startTestApp } from "./helpers/app.mjs";
import { domainsWithoutMail } from "./stubs/mail-domains.mjs";
import { flushAfter } from "./stubs/next-server.mjs";
import { checkedWebsites, websiteAnswers } from "./stubs/website-check.mjs";

// The signals Biplamail Cloud's account review reads (lib/account-risk-rules.js, lib/account-risk.js), with made-up data.

const DAY_MS = 86_400_000;
const NOW = new Date("2026-12-02T10:00:00Z");

describe("risk signals", () => {
	test("the sign-up email's domain: its kind, a typo, and a company domain's age", () => {
		const mailbox = getSignupSignals({ email: "owner@gmail.com", now: NOW });
		assert.deepEqual(mailbox, { at: NOW, emailDomain: "mailbox", emailTypo: false, domainAgeDays: null, isNewDomain: null });
		assert.equal(getSignupSignals({ email: "owner@mailinator.com" }).emailDomain, "disposable");
		assert.equal(getSignupSignals({ email: "owner@listed.example", lists: { spam: new Set(["listed.example"]) } }).emailDomain, "spam");
		assert.equal(getSignupSignals({ email: "owner@gmial.com" }).emailTypo, true);

		const young = getSignupSignals({ email: "owner@shop.example", registeredAt: new Date(NOW - 5 * DAY_MS), now: NOW });
		assert.deepEqual([young.emailDomain, young.domainAgeDays, young.isNewDomain], ["company", 5, true]);
		const old = getSignupSignals({ email: "owner@shop.example", registeredAt: new Date(NOW - 400 * DAY_MS), now: NOW });
		assert.deepEqual([old.domainAgeDays, old.isNewDomain], [400, false]);
		assert.equal(getSignupSignals({ email: "owner@shop.example", now: NOW }).isNewDomain, true, "no registry to say counts as new");
	});

	test("words lead lists and scrapers put in file names, and only those", () => {
		assert.deepEqual(getFileNameLabels("Apollo export - B2B leads (2).csv"), ["leads", "b2b", "apollo"]);
		assert.deepEqual(getFileNameLabels("scraped_linkedin.csv"), ["scraped", "linkedin"]);
		assert.deepEqual(getFileNameLabels("purchased-list.csv"), ["purchased"]);
		assert.deepEqual(getFileNameLabels("subscribers.csv"), []);
		assert.deepEqual(getFileNameLabels("leadership-team.csv"), [], "a word that only starts like one");
		assert.deepEqual(getFileNameLabels(undefined), []);
	});

	test("an import chunk splits its addresses between mailbox providers, companies and one domain", () => {
		const emails = [
			...Array.from({ length: 30 }, (_, index) => `reader${index}@gmail.com`),
			...Array.from({ length: 15 }, (_, index) => `staff${index}@acme.example`),
			...Array.from({ length: 5 }, (_, index) => `person${index}@other${index}.example`),
		];
		const counts = getImportChunkSignals({ rows: 60, emails, dropped: { role: 3, duplicate: 2 } });
		assert.equal(counts.rows, 60);
		assert.equal(counts.addresses, 50);
		assert.equal(counts.mailbox, 30);
		assert.equal(counts.company, 20);
		assert.equal(counts.maxDomainShare, 0.3);
		assert.equal(counts.role, 3);
		assert.equal(counts.duplicate, 2);
		assert.equal(counts.noMail, 0);
		assert.equal(getImportChunkSignals({ rows: 5, emails: emails.slice(30, 35) }).maxDomainShare, 0, "too few to tell");
		assert.equal(getImportChunkSignals({ rows: 1, emails: ["a@mailinator.com"] }).company, 0, "throwaway isn't a company");
	});

	test("the profile keeps the newsletters' text short, and checks links again only when they change", () => {
		const newsletters = [
			{ name: "Field notes", slug: "field-notes", description: "x".repeat(500), socialLinks: ["https://x.com/fieldnotes", "https://fieldnotes.example"] },
			{ name: "Deals", slug: "deals-83920", websiteDomain: { host: "news.deals.example" } },
		];
		assert.equal(pickLinkToCheck(newsletters[0].socialLinks), "https://fieldnotes.example", "the website before a social profile");
		assert.equal(pickLinkToCheck(["https://x.com/fieldnotes"]), "https://x.com/fieldnotes");
		const checked = getProfileSignals({ newsletters, check: { check: "ok", status: 200 }, now: NOW });
		assert.equal(checked.newsletters[0].description.length, 200);
		assert.deepEqual(
			checked.newsletters.map(({ slugLooksRandom, hasCustomDomain }) => [slugLooksRandom, hasCustomDomain]),
			[
				[false, false],
				[true, true],
			]
		);
		assert.deepEqual(
			{ ...checked.links, key: undefined },
			{ count: 2, websites: 1, social: 1, platforms: ["x", "website"], check: "ok", status: 200, checkedAt: NOW, key: undefined }
		);
		assert.doesNotMatch(checked.links.key, /fieldnotes/);

		const same = getProfileSignals({ newsletters, previous: checked });
		assert.deepEqual([same.links.check, same.links.checkedAt], ["ok", NOW], "kept while the links stay");
		const changed = getProfileSignals({ newsletters: [{ ...newsletters[0], socialLinks: ["https://other.example"] }], previous: checked });
		assert.deepEqual([changed.links.check, changed.links.checkedAt], [null, null]);
		assert.equal(looksRandom("my-newsletter"), false);
		assert.equal(looksRandom("xkqwzrt"), true);
	});

	test("flags: the signals past their thresholds, in order", () => {
		assert.deepEqual(getRiskFlags(null), []);
		assert.deepEqual(getRiskFlags({ signup: { emailDomain: "mailbox", emailTypo: false, isNewDomain: null } }), []);
		const imports = {
			count: 1,
			fileLabels: ["leads"],
			rows: 1000,
			rowsFirstDay: 6000,
			addresses: 900,
			mailbox: 100,
			company: 800,
			maxDomainShare: 0.4,
			invalid: 200,
			trap: 1,
			role: 90,
			disposable: 30,
			typo: 0,
			noMail: 40,
			spamDomain: 0,
		};
		const signals = {
			signup: { emailDomain: "disposable", emailTypo: true, isNewDomain: null },
			profile: { newsletters: [{ slugLooksRandom: true }], links: { count: 0, check: null } },
			imports,
			firstSend: { outcome: "pause" },
		};
		assert.deepEqual(getRiskFlags(signals), [
			"signupThrowaway",
			"signupTypo",
			"leadFileName",
			"trapAddresses",
			"roleAddresses",
			"throwawayAddresses",
			"noMailAddresses",
			"invalidRows",
			"mostlyCompanies",
			"oneDomain",
			"bigFirstDay",
			"noLinks",
			"randomSlug",
			"firstSendPaused",
		]);
		assert.ok(getRiskFlags(signals).every((flag) => RISK_FLAGS.includes(flag)));
		assert.equal(getImportShares(imports).role, 0.1);
		assert.equal(getImportShares(imports).invalid, 0.2);
		assert.deepEqual(getRiskFlags({ profile: { links: { count: 1, check: "unreachable" } } }), ["linkDown"]);
		assert.deepEqual(getRiskFlags({ imports: { ...imports, fileLabels: [], addresses: 50, company: 45, maxDomainShare: 0, rowsFirstDay: 0, trap: 0, role: 0, disposable: 0, noMail: 0, invalid: 0 } }), [], "too few addresses to call it companies");
	});

	test("the website check never reaches a private address or another kind of link", async () => {
		for (const link of ["http://example.com", "https://127.0.0.1/", "https://[::1]/", "https://user:secret@example.com/", "https://example.com:8443/", "not a link"]) {
			assert.deepEqual(await checkWebsite(link), { check: "unreachable", status: null }, link);
		}
		// localhost resolves to a loopback address, refused when the connection opens.
		assert.deepEqual(await checkWebsite("https://localhost/"), { check: "unreachable", status: null });
		const lookup = (hostname, options, callback) => callback(Object.assign(new Error("Not a public address"), { code: "not_public" }));
		assert.deepEqual(await checkWebsite("https://internal.example/", { lookup }), { check: "unreachable", status: null });
	});
});

describe("collecting risk signals on Biplamail Cloud", () => {
	let app;
	let m;

	before(async () => {
		app = await startTestApp();
		m = {
			newsletters: await import("../app/(app)/newsletters/actions.js"),
			contacts: await import("../app/(app)/contacts/actions.js"),
			review: await import("../lib/account-review.js"),
			risk: await import("../lib/account-risk.js"),
			ListRiskSignals: (await import("../components/ListRiskSignals.jsx")).default,
			Account: (await import("../models/Account.js")).default,
			Contact: (await import("../models/Contact.js")).default,
		};
	});

	after(() => app?.stop());

	const signalsOf = async (user) => readRiskSignals(await m.Account.findById(user.accountId).lean());

	test("sign-up, the newsletter, an import and the first send, stored as aggregates and shown in the review queue", async () => {
		mockRdap((domain) => (domain === "fresh-shop.example" ? new Date(Date.now() - 3 * DAY_MS) : null));
		const user = await signIn("owner@fresh-shop.example", { isReviewed: false });
		await flushAfter();
		const { signup } = await signalsOf(user);
		assert.deepEqual([signup.emailDomain, signup.domainAgeDays, signup.isNewDomain, signup.emailTypo], ["company", 3, true, false]);

		await activate(user);
		websiteAnswers.set("https://fresh-shop.example", { check: "error", status: 503 });
		const url = await as(user, () =>
			catchRedirect(
				m.newsletters.saveNewsletter(
					null,
					form({ name: "Fresh deals", slug: "fresh-deals", postalAddress: "1 Main St, Paris", socialLinks: "https://fresh-shop.example https://x.com/freshshop" })
				)
			)
		);
		user.newsletterId = url.split("/").at(-1);
		await addAuthor(user);
		await flushAfter();
		const { profile } = await signalsOf(user);
		assert.deepEqual(profile.newsletters.map(({ name, slug }) => [name, slug]), [["Fresh deals", "fresh-deals"]]);
		assert.deepEqual([profile.links.count, profile.links.check, profile.links.status], [2, "error", 503]);
		assert.ok(checkedWebsites.includes("https://fresh-shop.example"));

		domainsWithoutMail.add("dead-domain.example");
		const rows = [
			...Array.from({ length: 40 }, (_, index) => ({ email: `reader${index}@gmail.com` })),
			...Array.from({ length: 30 }, (_, index) => ({ email: `employee${index}@bigcorp.example` })),
			...["info", "sales", "support"].map((local) => ({ email: `${local}@bigcorp.example` })),
			{ email: "someone@mailinator.com" },
			{ email: "spamtrap@bigcorp.example" },
			{ email: "ghost@dead-domain.example" },
			{ email: "not an email" },
			{ email: "reader0@gmail.com" },
			{ email: "gone@gmail.com", status: "unsubscribed" },
		];
		const imported = await as(user, () => m.contacts.importContacts({ newsletterId: user.newsletterId, consent: true, rows, fileName: "apollo-leads.csv" }));
		assert.equal(imported.status, "done", JSON.stringify(imported));
		const { imports } = await signalsOf(user);
		assert.deepEqual(
			{ ...imports, firstAt: undefined, lastAt: undefined },
			{
				count: 1,
				fileLabels: ["leads", "apollo"],
				rows: rows.length,
				rowsFirstDay: rows.length,
				addresses: 76,
				mailbox: 40,
				company: 35,
				maxDomainShare: 34 / 76,
				invalid: 1,
				duplicate: 1,
				typo: 0,
				trap: 1,
				role: 3,
				disposable: 1,
				spamDomain: 0,
				suppressed: 0,
				undeliverable: 0,
				noMail: 1,
				firstAt: undefined,
				lastAt: undefined,
			}
		);

		const firstCampaign = { _id: "6a0000000000000000000001", accountId: user.accountId };
		await m.risk.collectFirstSend({ campaign: firstCampaign, sent: { sent: 200, bounced: 7 }, problem: { level: "pause" } });
		await m.risk.collectFirstSend({ campaign: { ...firstCampaign, _id: "6a0000000000000000000002" }, sent: { sent: 500 }, problem: null });
		const { firstSend } = await signalsOf(user);
		assert.deepEqual([firstSend.campaignId, firstSend.sent, firstSend.bounced, firstSend.outcome], [firstCampaign._id, 200, 7, "pause"], "a later campaign changes nothing");
		await m.risk.collectFirstSend({ campaign: firstCampaign, sent: { sent: 450, bounced: 7 }, problem: null });
		assert.deepEqual([(await signalsOf(user)).firstSend.sent, (await signalsOf(user)).firstSend.outcome], [450, "ok"], "the first campaign's later checks do");

		const account = await m.Account.findById(user.accountId).lean();
		const stored = JSON.stringify(account.review.signals);
		assert.doesNotMatch(stored, /@|gmail|bigcorp|mailinator|dead-domain|fresh-shop|employee|reader/, "no address, domain or link of the list or the owner");

		const [queued] = (await m.review.listReviewQueue()).filter(({ _id }) => _id.equals(user.accountId));
		assert.deepEqual(Object.keys(readRiskSignals(queued)).sort(), ["firstSend", "imports", "profile", "signup"]);
		const html = renderToStaticMarkup(createElement(m.ListRiskSignals, { account: JSON.parse(JSON.stringify(queued)) }));
		for (const text of ["New sign-up domain", "Lead file", "Spam traps", "Link down", "One domain", "leads, apollo", "1 import · 76 addresses", "error (503)"]) {
			assert.ok(html.includes(text), `${text} in ${html}`);
		}
		assert.equal(RISK_SIGNALS_KEY, "v1");
	});

	test("a signal that can't be collected never stops the import", async () => {
		const user = await signIn("sturdy@example.com");
		await activate(user);
		const url = await as(user, () => catchRedirect(m.newsletters.saveNewsletter(null, form({ name: "Sturdy", slug: "sturdy", postalAddress: "1 Main St, Paris" }))));
		user.newsletterId = url.split("/").at(-1);
		await flushAfter();
		const updateOne = m.Account.updateOne;
		m.Account.updateOne = function (filter, update, ...rest) {
			if (JSON.stringify(update ?? {}).includes("review.signals")) throw new Error("Signals unavailable");
			return updateOne.call(this, filter, update, ...rest);
		};
		const errors = [];
		const consoleError = console.error;
		console.error = (line) => errors.push(String(line));
		try {
			const rows = [{ email: "reader@example.org" }];
			const imported = await as(user, () => m.contacts.importContacts({ newsletterId: user.newsletterId, consent: true, rows, fileName: "leads.csv" }));
			assert.equal(imported.status, "done", JSON.stringify(imported));
		} finally {
			m.Account.updateOne = updateOne;
			console.error = consoleError;
		}
		assert.equal(await m.Contact.countDocuments({ accountId: user.accountId, email: "reader@example.org", status: "active" }), 1);
		assert.ok(errors.some((line) => line.includes("Could not collect the import signals")), errors.join("\n"));
		assert.equal(await signalsOf(user).then((signals) => signals?.imports), undefined);
	});

	test("links are checked a few times a day at most, however often they change", async () => {
		const user = await signIn("restless@example.com");
		await activate(user);
		const url = await as(user, () => catchRedirect(m.newsletters.saveNewsletter(null, form({ name: "Restless", slug: "restless", postalAddress: "1 Main St, Paris" }))));
		const id = url.split("/").at(-1);
		const before = checkedWebsites.length;
		for (let index = 0; index < 8; index++) {
			const saved = await as(user, () => m.newsletters.saveNewsletter(null, form({ id, section: "website", socialLinks: `https://site${index}.example` })));
			assert.equal(saved.ok, true, JSON.stringify(saved));
			await flushAfter();
		}
		assert.equal(checkedWebsites.length - before, 5);
		const { profile } = await signalsOf(user);
		assert.deepEqual([profile.links.count, profile.links.check], [1, null], "the last links wait for a check");
	});

	test("a self-hosted server collects nothing", async () => {
		const user = await signIn("later-self-hosted@example.com");
		await flushAfter();
		await m.Account.updateOne({ _id: user.accountId }, { $unset: { "review.signals": 1 } });
		const saved = process.env.BIPLAMAIL_CLOUD;
		process.env.BIPLAMAIL_CLOUD = "";
		try {
			await m.risk.collectSignupSignals({ id: user.userId, email: user.email });
			await m.risk.collectImportStart({ account: { _id: user.accountId }, fileName: "leads.csv" });
			await m.risk.collectFirstSend({ campaign: { _id: user.accountId, accountId: user.accountId }, sent: { sent: 1 }, problem: null });
		} finally {
			process.env.BIPLAMAIL_CLOUD = saved;
		}
		assert.equal(await signalsOf(user), null);
	});
});
