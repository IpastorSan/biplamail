import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { translateOwnerText } from "../lib/owner-i18n.js";
import { ownerText } from "../lib/owner-text.js";
import { as, catchRedirect, form, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";

// What Biplamail emails an account's owner from jobs and webhooks (alerts, summaries) is in the language they keep on
// their user: the one they signed up in, then the one they pick in the user menu. Users from before have none, and get
// the default.
describe("owner texts", () => {
	test("say their values in each language, nested texts and dates included, and plain strings as they are", () => {
		const text = [
			ownerText("alerts.accountUnblocked.detail"),
			ownerText("alerts.accountUnblocked.paused", { count: 2 }),
			false,
			ownerText("alerts.accountUnblocked.renews", { date: new Date("2026-12-01T12:00:00Z") }),
		];
		assert.equal(
			translateOwnerText(text, "en"),
			"Your account can send again. The 2 campaigns the block paused wait for you to resume them from their pages. Your plan is billed again from its renewal on Dec 1, 2026."
		);
		assert.equal(
			translateOwnerText(text, "es"),
			"Tu cuenta puede volver a enviar. Las 2 campañas que pausó el bloqueo esperan a que las reanudes desde sus páginas. Tu plan vuelve a cobrarse a partir de su renovación el 1 dic 2026."
		);
		assert.equal(translateOwnerText("A reason someone typed.", "es"), "A reason someone typed.");
		assert.equal(translateOwnerText(ownerText("alerts.campaignPaused.title"), "fr"), "Campaign paused", "an unknown language is the default");
	});
});

describe("an owner's language", () => {
	let app;
	let m;

	before(async () => {
		app = await startTestApp();
		m = {
			alerts: await import("../lib/alerts.js"),
			accounts: await import("../lib/accounts.js"),
			locale: await import("../app/actions/locale.js"),
			Alert: (await import("../models/Alert.js")).default,
			Notification: (await import("../models/Notification.js")).default,
		};
	});

	after(() => app?.stop());

	function readUser(user) {
		return mongoose.connection.db.collection("users").findOne({ _id: user.userId });
	}

	test("is the one they signed up in, then the one they pick in the user menu", async () => {
		const english = await signIn("owner-en@example.com");
		assert.equal((await readUser(english)).locale, "en", "the request's: the default here");

		const spanish = { jar: new Map([["biplamail-locale", "es"]]) };
		const { sendSigninCode, verifySigninCode } = await import("../app/signin/actions.js");
		const email = "owner-es@example.com";
		const ip = "198.51.100.240";
		await as({ ...spanish, ip }, () => sendSigninCode(null, form({ email })));
		const code = platformEmails.findLast(({ to }) => to.includes(email)).subject.slice(0, 6);
		await as({ ...spanish, ip }, () => catchRedirect(verifySigninCode(null, form({ email, code, next: "/" }))));
		const stored = await mongoose.connection.db.collection("users").findOne({ email });
		assert.equal(stored.locale, "es");

		await as(english, () => m.locale.setLocale("es"));
		assert.equal((await readUser(english)).locale, "es");
		await as(english, () => m.locale.setLocale("de"));
		assert.equal((await readUser(english)).locale, "es", "only a language Biplamail has");
		await as(english, () => m.locale.setLocale("en"));
		assert.equal((await readUser(english)).locale, "en");
	});

	test("is the default for a user from before it was kept", async () => {
		const user = await signIn("owner-before@example.com");
		await mongoose.connection.db.collection("users").updateOne({ _id: user.userId }, { $unset: { locale: 1 } });
		assert.deepEqual(await m.accounts.findOwner(user.accountId), { email: "owner-before@example.com", locale: "en" });
	});

	test("says an account's alerts, their email and notification, in it, and the admin page's record in English", async () => {
		const user = await signIn("owner-alerts@example.com");
		await as(user, () => m.locale.setLocale("es"));
		const before = platformEmails.length;
		await m.alerts.sendAlert({
			accountId: user.accountId,
			key: "complaints",
			title: ownerText("alerts.complaint.title"),
			detail: ownerText("alerts.complaint.detail", { emails: "reader@example.org" }),
			path: "/",
		});
		const [email] = platformEmails.slice(before).filter(({ to }) => to.includes("owner-alerts@example.com"));
		assert.equal(email.subject, "[Biplamail] Queja de spam");
		assert.match(email.text, /^Queja de spam\nreader@example\.org marcó un email como spam\. Los contactos quedan bloqueados\.\n/);
		const notification = await m.Notification.findOne({ accountId: user.accountId, key: "complaints" }).lean();
		assert.equal(notification.title, "Spam complaint", "kept in English: the dashboard says it in its own language");
		const alert = await m.Alert.findOne({ accountId: user.accountId, key: "complaints" }).lean();
		assert.equal(alert.title, "Spam complaint");
		assert.equal(alert.occurrences.at(-1).detail, "r…@example.org marked an email as spam. Contacts are suppressed.");
	});
});
