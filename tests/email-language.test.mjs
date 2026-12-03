import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import FooterEmail from "../components/FooterEmail.jsx";
import { CONFIRM_URL_PLACEHOLDER, getConfirmButtonText, getConfirmationContent, isDefaultConfirmation } from "../lib/confirmation-content.js";
import { KEEP_URL_PLACEHOLDER, getKeepButtonText, getLastChanceContent, isDefaultLastChance } from "../lib/last-chance-content.js";
import { fillForReader } from "../lib/merge-tags.js";
import { UNSUBSCRIBE_PLACEHOLDER, renderBlockPreview, renderEmail } from "../lib/render-email.js";
import { buildRecipientEmail } from "../lib/sending-rules.js";
import { TeamRoleContext } from "../lib/use-team-role.js";
import { prefillWelcome } from "../lib/welcome-content.js";

process.env.BETTER_AUTH_SECRET ||= "test-secret-for-email-language";
process.env.APP_URL ||= "https://biplamail.test";

// Every email a newsletter sends is in its language, whatever the dashboard's: the footer, the links around the issue
// and the built-in emails. Text its owner wrote stays as written.
const es = { _id: "74f1a2b3c4d5e6f7a8b9c0e1", name: "Notas de campo", postalAddress: "Calle Mayor 1, Madrid", language: "es" };
const en = { ...es, name: "Field notes", language: "en" };
const REASON_ES = "Recibes este email porque te suscribiste a Notas de campo.";
const webUrl = "https://notas.example.com/p/hola";

test("a Spanish newsletter's issue is in Spanish: lang, the footer, Read online and the byline", () => {
	const { html, text } = renderEmail({ markdown: "Hola.", subject: "Hola", newsletter: es, webUrl, author: { name: "Ana" } });
	assert.match(html, /<html lang="es">/);
	assert.ok(html.includes(`${REASON_ES} <a `));
	assert.match(html, />Darse de baja<\/a><br>Calle Mayor 1, Madrid/);
	assert.match(html, />Leer en la web<\/a>/);
	assert.match(html, />Por Ana<\/span>/);
	assert.doesNotMatch(html, /Unsubscribe|Read online|receiving this/);
	assert.ok(text.startsWith(`Leer en la web: ${webUrl}\n\nPor Ana\n\nHola.`));
	assert.deepEqual(text.split("\n").slice(-4), ["—", REASON_ES, `Darse de baja: ${UNSUBSCRIBE_PLACEHOLDER}`, "Calle Mayor 1, Madrid"]);

	const designed = renderEmail({ format: "html", html: "<html><body><p>Hola</p></body></html>", newsletter: es, webUrl, author: { name: "Ana" } }).html;
	assert.match(designed, />Por Ana<\/span>.*>Leer en la web<\/a>.*<p>Hola<\/p>.*Darse de baja/s, "an email designed elsewhere too");
	assert.match(renderBlockPreview("<p>Hola</p>", es), /<html lang="es">/);
});

test("an English newsletter's issue is in English, and one saved before it had a language is in Spanish", () => {
	const { html } = renderEmail({ markdown: "Hello.", newsletter: en, webUrl });
	assert.match(html, /<html lang="en">/);
	assert.ok(html.includes("You're receiving this because you subscribed to Field notes. <a "));
	assert.match(html, />Unsubscribe<\/a>/);
	assert.match(html, />Read online<\/a>/);

	const { language, ...older } = es;
	assert.match(renderEmail({ markdown: "Hola.", newsletter: older }).html, /<html lang="es">[\s\S]*Darse de baja/);
	assert.ok(renderEmail({ markdown: "Hola.", newsletter: { language: "es" } }).text.includes("te suscribiste a esta newsletter."));
});

test("a Spanish newsletter's recipient email is in Spanish and keeps the same List-Unsubscribe headers", () => {
	const campaign = { format: "markdown", subject: "Número 12", markdown: "Hola {{first_name|amiga}}, nos vemos el {{birthday|pronto}} con {{points}} puntos." };
	const contact = { _id: "64f1a2b3c4d5e6f7a8b9c0d1", email: "reader@example.com", firstName: "Ana", fields: { birthday: "1991-04-12", points: 1250.5 } };
	const contactFields = [
		{ key: "birthday", type: "date" },
		{ key: "points", type: "number" },
	];
	const sender = { ...es, fromName: "Ana", fromEmail: "ana@example.net" };
	const spanish = buildRecipientEmail({ campaign, newsletter: sender, contact, contactFields });
	const english = buildRecipientEmail({ campaign, newsletter: { ...sender, language: "en" }, contact, contactFields });
	assert.deepEqual(spanish.headers, english.headers);
	assert.equal(spanish.unsubscribeUrl, english.unsubscribeUrl);
	assert.ok(spanish.html.includes(`>Darse de baja</a>`));
	assert.ok(spanish.html.includes(`href="${spanish.unsubscribeUrl}"`));
	assert.ok(spanish.text.includes(`Darse de baja: ${spanish.unsubscribeUrl}`));
	assert.ok(spanish.text.includes("Hola Ana, nos vemos el 12 de abril de 1991 con 1250,5 puntos."), "dates and numbers in the newsletter's language");
	assert.ok(english.text.includes("Hola Ana, nos vemos el April 12, 1991 con 1,250.5 puntos."));

	const preview = fillForReader({ subject: campaign.subject, text: campaign.markdown }, contact, contactFields, "es");
	assert.equal(preview.text, "Hola Ana, nos vemos el 12 de abril de 1991 con 1250,5 puntos.", "the dashboard's preview prints them the same way");
});

test("the built-in confirmation, welcome and last-chance emails are in the newsletter's language", () => {
	const confirmation = getConfirmationContent({ ...es, description: "Una idea por semana." });
	assert.equal(confirmation.subject, "Confirma tu suscripción a Notas de campo");
	assert.equal(confirmation.previewText, "Un clic y estás dentro. Hasta entonces, no recibirás Notas de campo.");
	assert.ok(confirmation.html.startsWith("<p><strong>Un clic y estás dentro.</strong></p><p>Has pedido recibir Notas de campo. Una idea por semana.</p>"));
	assert.ok(confirmation.html.includes(`<div data-button=""><a href="${CONFIRM_URL_PLACEHOLDER}">Confirmar mi suscripción</a></div>`));
	assert.equal(getConfirmationContent({ language: "es" }).subject, "Confirma tu suscripción a la newsletter");

	const lastChance = getLastChanceContent(es);
	assert.equal(lastChance.subject, "¿Sigues queriendo recibir Notas de campo?");
	assert.ok(lastChance.html.includes(`<a href="${KEEP_URL_PLACEHOLDER}">Sí, quiero seguir recibiéndola</a>`));
	assert.ok(lastChance.html.endsWith("<p>Si no sé nada de ti, este será el último email de Notas de campo que recibas.</p>"));

	const welcome = prefillWelcome({ subject: "", previewText: "", format: "rich", content: "" }, es);
	assert.equal(welcome.subject, "Te damos la bienvenida a Notas de campo");
	assert.ok(welcome.content.startsWith("<p>Gracias por unirte a Notas de campo.</p>"));

	assert.equal(getConfirmButtonText("es"), "Confirmar mi suscripción");
	assert.equal(getKeepButtonText("en"), "Yes, keep sending it");
});

test("an email its owner wrote stays as written in any language; the built-in one follows a change of language", () => {
	const own = { subject: "Confirm", previewText: "", format: "rich", html: `<p>Hi</p><div data-button=""><a href="${CONFIRM_URL_PLACEHOLDER}">Confirm</a></div>` };
	assert.deepEqual(getConfirmationContent({ ...es, confirmation: own }), getConfirmationContent({ ...en, confirmation: own }));

	const builtInEn = getConfirmationContent({ ...es, language: "en" });
	assert.equal(isDefaultConfirmation(builtInEn, es), false);
	assert.equal(isDefaultConfirmation(builtInEn, es, { ...es, language: "en" }), true, "filled in before the language changed");
	assert.equal(isDefaultLastChance(getLastChanceContent(es), es), true);
});

test("the editor's footer shows the email's lines in the newsletter's language", () => {
	const html = renderToStaticMarkup(createElement(TeamRoleContext, { value: "owner" }, createElement(FooterEmail, { newsletter: es })));
	assert.ok(html.includes(`${REASON_ES} <span class="underline underline-offset-2">Darse de baja</span>`));
	assert.ok(html.includes("Added to every email"), "its own labels in the dashboard's language");
});
