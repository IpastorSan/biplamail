import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AsideInvitation from "../components/AsideInvitation.jsx";
import FormOnboarding from "../components/FormOnboarding.jsx";
import FormSignin from "../components/FormSignin.jsx";
import { ProviderI18n } from "../lib/i18n/client.js";
import { LOCALE_COOKIE } from "../lib/i18n/config.js";
import { getMessages } from "../lib/i18n/messages.js";
import { LIST_SIZES, LIST_SOURCES, OTHER_LIST_SOURCE } from "../lib/onboarding.js";
import { as, form, platformEmails, startTestApp } from "./helpers/app.mjs";

// Sign-in, the setup and an invitation in Spanish. The tests run in English (tests/setup/register.mjs), where the same
// components say what they always said.
function render(element, locale = "en") {
	return renderToStaticMarkup(createElement(ProviderI18n, { locale, messages: getMessages(locale) }, element));
}

const NO_KEYS = /\b(auth|common)\.[a-z]/;

describe("sign-in and onboarding in Spanish", () => {
	test("the sign-in form, the setup's first step and an invitation speak it, with no key showing", () => {
		const signin = render(createElement(FormSignin, { next: "/" }), "es");
		assert.match(signin, /placeholder="Email"/);
		assert.match(signin, /Envíame un código/);

		const onboarding = render(
			createElement(FormOnboarding, { defaultFromName: "", image: null, listSizes: LIST_SIZES, listSources: LIST_SOURCES, otherListSource: OTHER_LIST_SOURCE }),
			"es"
		);
		assert.match(onboarding, /¿Cómo se llama tu newsletter\?/);
		assert.match(onboarding, /aria-label="Paso 1 de 4"/);
		assert.match(onboarding, />Continuar</);
		assert.match(onboarding, /Tu primer número, tal como lo reciben tus lectores/);

		const inviter = { name: "Jane", email: "jane@example.com", image: null, gravatarHash: null };
		const aside = render(createElement(AsideInvitation, { newsletter: { name: "Field notes" }, inviter, role: "member" }), "es");
		assert.match(aside, /Te han invitado a trabajar en Field notes/);
		assert.match(aside, /Te unes como miembro/);
		assert.match(aside, /te ha invitado, desde jane@example.com/);

		for (const html of [signin, onboarding, aside]) assert.doesNotMatch(html, NO_KEYS);
	});

	test("in English they say what they always said", () => {
		const onboarding = render(
			createElement(FormOnboarding, { defaultFromName: "", image: null, listSizes: LIST_SIZES, listSources: LIST_SOURCES, otherListSource: OTHER_LIST_SOURCE })
		);
		assert.match(onboarding, /What&#x27;s your newsletter called\?/);
		assert.match(onboarding, /aria-label="Step 1 of 4"/);
		assert.match(render(createElement(FormSignin, { next: "/" })), /Email me a code/);
	});
});

describe("the sign-in code email", () => {
	let app;
	let signin;

	before(async () => {
		app = await startTestApp();
		signin = await import("../app/signin/actions.js");
	});

	after(() => app?.stop());

	test("follows the language of the page that asked for it, and so do the form's errors", async () => {
		const visitor = { jar: new Map([[LOCALE_COOKIE, "es"]]), ip: "198.51.100.231" };
		assert.deepEqual(await as(visitor, () => signin.sendSigninCode(null, form({ email: "nope" }))), { error: "Escribe un email válido" });

		await as(visitor, () => signin.sendSigninCode(null, form({ email: "codigo@example.com" })));
		const spanish = platformEmails.at(-1);
		assert.match(spanish.subject, /^\d{6} es tu código de Biplamail$/);
		assert.match(spanish.text, /^Tu código para iniciar sesión es \d{6}\. Caduca en 5 minutos\./);

		const english = { jar: new Map([[LOCALE_COOKIE, "en"]]), ip: "198.51.100.232" };
		await as(english, () => signin.sendSigninCode(null, form({ email: "code@example.com" })));
		assert.match(platformEmails.at(-1).subject, /^\d{6} is your Biplamail code$/);
		assert.match(platformEmails.at(-1).text, /^Your sign-in code is \d{6}\. It expires in 5 minutes\.\n\nIf you didn't ask for it, you can ignore this email\.$/);
	});
});
