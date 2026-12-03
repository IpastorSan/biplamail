#!/usr/bin/env node
// Fills a demo database with made-up data: one account per dashboard language, each signed in, with a newsletter that
// has contacts, segments, issues in every state with their emails, opens, clicks and page views, an import with what
// it left out, and notifications. The help center's screenshots are taken on it (scripts/help-screenshots.mjs), and it
// serves demos and the landing page the same way.
//
//   node --env-file=.env.local scripts/seed-demo.mjs [--out sessions.json]
//
// It empties the database first, so it only runs on one whose name ends in "demo", like mongodb://…/biplamail-demo.
// es: "La Despensa" (Spanish), demo@example.com. en: "Field Notes" (English), demo.en@example.com. Every address is
// @example.com and every name made up. Pictures load from DEMO_IMAGES_HOST below. --out writes each language's
// session cookie, for a browser.
import { createHmac, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import mongoose from "mongoose";

// The app's own modules import each other as @/lib/…, which Next.js resolves: so does this script.
const ROOT = fileURLToPath(new URL("../", import.meta.url));
registerHooks({
	resolve(specifier, context, nextResolve) {
		if (!specifier.startsWith("@/")) return nextResolve(specifier, context);
		const path = ["", ".js", ".jsx"].map((extension) => `${ROOT}${specifier.slice(2)}${extension}`).find(existsSync);
		return path ? { url: pathToFileURL(path).href, shortCircuit: true } : nextResolve(specifier, context);
	},
});

const { getLinkKey, normalizeLink } = await import("../lib/link-stats.js");
const models = Object.fromEntries(
	await Promise.all(
		["Account", "Author", "Campaign", "Domain", "CampaignLink", "Contact", "ContactImport", "LeftOutContact", "Message", "Newsletter", "Notification", "PageView", "Segment"].map(
			async (name) => [name, (await import(`../models/${name}.js`)).default]
		)
	)
);
const { Account, Author, Campaign, Domain, CampaignLink, Contact, ContactImport, LeftOutContact, Message, Newsletter, Notification, PageView, Segment } = models;

// Where the pictures in issues load from: scripts/demo-images served as they are, like python3 -m http.server 3122 -d
// scripts/demo-images.
export const DEMO_IMAGES_HOST = process.env.DEMO_IMAGES_URL ?? "http://localhost:3122";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const SESSION_DAYS = 30;
// How often each link of the main issue gets clicked, in the order the email has them.
const LINK_WEIGHTS = [0.42, 0.16, 0.25, 0.08, 0.05, 0.04];

// The same newsletter in each language: what differs is only its words.
export const DEMOS = {
	es: {
		email: "demo@example.com",
		userName: "Marta Ortega",
		newsletter: {
			name: "La Despensa",
			slug: "la-despensa",
			description: "Una huerta, una receta y lo que hay de temporada, cada domingo.",
			fromName: "La Despensa",
			fromEmail: "hola@ladespensa.example.com",
			postalAddress: "Calle del Huerto 12, 28004 Madrid",
		},
		author: "Marta",
		readMore: "Sigue leyendo",
		country: "ES",
		tags: { member: "socio", volunteer: "voluntario", wholesale: "mayorista" },
		fields: [
			["empresa", "Empresa", "text"],
			["plan", "Plan", "text"],
			["puntos", "Puntos", "number"],
			["cumpleanos", "Cumpleaños", "date"],
			["ciudad", "Ciudad", "text"],
			["alta", "Alta", "date"],
		],
		people: [
			["Ana", "Ruiz"], ["Bruno", "Sanz"], ["Carmen", "Vidal"], ["Diego", "Molina"], ["Elena", "Castro"], ["Félix", "Ortiz"],
			["Gloria", "Rubio"], ["Hugo", "Marín"], ["Inés", "Gil"], ["Jorge", "Serrano"], ["Lena", "Fischer"], ["Lucía", "Blanco"],
			["Mario", "Suárez"], ["Nuria", "Iglesias"], ["Óscar", "Medina"], ["Paula", "Garrido"], ["Raúl", "Cortés"], ["Sara", "Lozano"],
			["Tomás", "Guerrero"], ["Úrsula", "Cano"], ["Víctor", "Prieto"], ["Yolanda", "Méndez"], ["Álvaro", "Calvo"], ["Beatriz", "Gallego"],
		],
		surnames: ["García", "López", "Martín", "Pérez", "Gómez", "Díaz", "Romero", "Navarro", "Torres", "Ramos", "Moreno", "Muñoz", "Álvarez", "Jiménez", "Hernández", "Delgado", "Vega", "Ferrer", "Pastor", "Santos"],
		issues: {
			garlic: "Los ajos se plantan este mes",
			summer: "Lo que salvamos de los bancales de verano",
			bulbs: "Bulbos, compost y la primera helada",
			tools: "Cinco herramientas que usamos cada día",
			paused: "Mermeladas para el invierno",
		},
		toolsPage: {
			description: "Las que siguen en el cobertizo después de un año, y la que dejamos de usar",
			body: `<h2>Lo que se quedó después de un año</h2><p>Empezamos con una lista larga. Esto es lo que sigue colgado en el cobertizo cuando llega noviembre, y por qué.</p><p><img src="${DEMO_IMAGES_HOST}/tools.jpg" alt="Herramientas de huerta colgadas en una pared de madera"></p><h3>1. Una azada estrecha</h3><p>Para escardar entre las líneas sin pisar nada. Si solo compras una herramienta este año, que sea esta.</p><p>Lee también <a href="https://ladespensa.example.com/guias/azada">nuestra guía de azadas</a> o escucha <a href="https://ladespensa.example.com/podcast/12">el episodio del podcast</a>, lo que prefieras.</p><div data-button=""><a href="https://ladespensa.example.com/taller">Apúntate al taller</a></div><h3>2. Un cuaderno de siembras</h3><p>Una página por bancal y una línea por día. Al cabo de un mes te dice qué funcionó.</p><p>Síguenos: <a href="https://instagram.example.com/ladespensa">Instagram</a> · <a href="https://youtube.example.com/ladespensa">YouTube</a></p><p>Un abrazo,<br>Marta</p>`,
		},
		imports: { file: "talleres-otoño.csv", created: 112, existing: 4 },
		notifications: (counts) => [
			["import-done", `Se importaron ${counts.imported} contactos nuevos`, `suscriptores.csv en La Despensa · 37 ya estaban · 12 excluidos`, 6 * 60 * 1000, false],
			["campaign-sent", "Campaña enviada", `«${counts.subject}» llegó a ${counts.sent} contactos.`, 52 * 60 * 1000, false],
			["issue-review", "Número en revisión", "Una persona revisa «Mermeladas para el invierno» antes de enviarlo, normalmente en unas horas.", 3 * HOUR, false],
			["campaign-paused", "Campaña en pausa", "Se han gastado los emails de este mes.", 26 * HOUR, true],
		],
		drafts: {
			review: { subject: "Número 17: castañas y calabazas", previewText: "Lo que se recoge en noviembre" },
			fields: { subject: "Número 16: una nota para los socios", previewText: "Tus puntos de este mes" },
			problems: { subject: "Número 15: vuelve el taller", previewText: "Diez plazas, el mes que viene" },
		},
		copy: {
			intro: "Vuelve el intercambio de semillas este sábado en la huerta. Trae lo que guardaste el otoño pasado y llévate algo nuevo para plantar.",
			early: "Ven temprano.",
			coffee: "Habrá café desde las nueve y el invernadero abierto para quien quiera echar un vistazo.",
			button: "Reserva tu plaza",
			buttonPath: "intercambio",
			seedsPath: "semillas",
			spring: "La primavera volvió al bancal norte esta semana. Esto es lo primero que floreció y lo que plantamos para el año que viene.",
			sponsorIntro: "Esto es lo primero que floreció esta semana, y unas palabras de nuestro patrocinador.",
			sponsor: "Semillas tradicionales, 20 % de descuento",
			sponsorButton: "Ver semillas",
			signOff: "Gracias por leer, {{first_name|amiga}} &mdash; ",
			signOffLink: "ven a ver la huerta",
			headings: ["1. Una azada estrecha", "2. Un cuaderno para cada bancal", "3. Un temporizador para el trabajo largo"],
			headingText: [
				"Para escardar entre las líneas sin pisar nada. Si solo compras una herramienta este año, que sea esta.",
				"Una página por bancal y una línea por día. Al cabo de un mes te dice adónde se fue el tiempo.",
				"Cincuenta minutos de trabajo, diez de descanso. Nada sofisticado, y funciona.",
			],
			hi: "Hola {{first_name}},",
			workshop: "El taller vuelve el mes que viene. Lo tienes todo en ",
			workshopLink: "nuestra nueva página",
			workshopEnd: ", con las fechas y el programa.",
			lorem: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.",
			seeYou: "Nos vemos allí,<br>Marta",
			fieldsText: "Gracias por seguir con nosotros este año. Aquí tienes cómo va tu cuenta.",
			fieldsSign: "Un abrazo,<br>Marta",
			member: "Los socios recogen su caja desde las ocho, con una tabla de lo que trae cada una.",
			memberButton: "Reserva tu mesa",
			previewTitle: "Tu mes en la huerta",
			preview: [
				"Hola {{first_name}},",
				"Desde el {{alta}} has plantado {{puntos}} árboles con nosotros. Gracias.",
				"Como socia del plan {{plan}}, tu próximo plantón corre de nuestra cuenta: responde con el que quieras y te lo apartamos.",
				"Nos vemos en el bancal norte.",
			],
			previewSubject: "{{first_name}}, tu plan {{plan}} este mes",
		},
	},
	en: {
		email: "demo.en@example.com",
		userName: "Jane Cole",
		newsletter: {
			name: "Field Notes",
			slug: "field-notes",
			description: "A kitchen garden, a recipe and what's in season, every Sunday.",
			fromName: "Field Notes",
			fromEmail: "hello@fieldnotes.example.com",
			postalAddress: "12 Orchard Lane, Portland, OR 97201",
		},
		author: "Jane",
		readMore: "Read on",
		country: "FR",
		tags: { member: "member", volunteer: "volunteer", wholesale: "wholesale" },
		fields: [
			["company", "Company", "text"],
			["plan", "Plan", "text"],
			["points", "Points", "number"],
			["birthday", "Birthday", "date"],
			["city", "City", "text"],
			["joined", "Joined", "date"],
		],
		people: [
			["Ana", "Reyes"], ["Ben", "Carter"], ["Chloé", "Martin"], ["David", "Okafor"], ["Ema", "Novak"], ["Felix", "Braun"],
			["Grace", "Kim"], ["Hugo", "Laurent"], ["Ines", "Costa"], ["Jonas", "Berg"], ["Lena", "Fischer"], ["Kenji", "Sato"],
			["Maya", "Reed"], ["Noah", "Park"], ["Olivia", "Hart"], ["Priya", "Shah"], ["Quinn", "Doyle"], ["Rosa", "Silva"],
			["Sam", "Lee"], ["Theo", "Wright"], ["Uma", "Rao"], ["Victor", "Hale"], ["Wren", "Ellis"], ["Zoe", "Ford"],
		],
		surnames: ["Smith", "Brown", "Wilson", "Taylor", "Clark", "Lewis", "Walker", "Young", "Allen", "King", "Scott", "Green", "Baker", "Adams", "Nelson", "Hill", "Campbell", "Mitchell", "Roberts", "Turner"],
		issues: {
			garlic: "Garlic goes in this month",
			summer: "What we saved from the summer beds",
			bulbs: "Bulbs, compost and the first frost",
			tools: "Five tools we use every day",
			paused: "Jams for the winter",
		},
		toolsPage: {
			description: "The ones still in the shed after a year, and the one we stopped using",
			body: `<h2>What stuck after a year</h2><p>We started with a long list. This is what still hangs in the shed when November comes, and why.</p><p><img src="${DEMO_IMAGES_HOST}/tools.jpg" alt="Garden tools hanging on a wooden wall"></p><h3>1. A narrow hoe</h3><p>For weeding between the rows without stepping on anything. If you buy one tool this year, make it this one.</p><p>Read <a href="https://fieldnotes.example.com/guides/hoe">our guide to hoes</a> or listen to <a href="https://fieldnotes.example.com/podcast/12">the podcast episode</a>, whichever you like.</p><div data-button=""><a href="https://fieldnotes.example.com/workshop">Join the workshop</a></div><h3>2. A planting notebook</h3><p>One page per bed, one line per day. After a month it tells you what worked.</p><p>Follow along: <a href="https://instagram.example.com/fieldnotes">Instagram</a> · <a href="https://youtube.example.com/fieldnotes">YouTube</a></p><p>Warmly,<br>Jane</p>`,
		},
		imports: { file: "workshop-signups.csv", created: 112, existing: 4 },
		notifications: (counts) => [
			["import-done", `Imported ${counts.imported} new contacts`, "subscribers.csv into Field Notes · 37 already there · 12 left out", 6 * 60 * 1000, false],
			["campaign-sent", "Campaign sent", `“${counts.subject}” went out to ${counts.sent} contacts.`, 52 * 60 * 1000, false],
			["issue-review", "Issue under review", "A person checks “Jams for the winter” before it goes out, usually within a few hours.", 3 * HOUR, false],
			["campaign-paused", "Campaign paused", "This month's emails are used up.", 26 * HOUR, true],
		],
		drafts: {
			review: { subject: "Issue 17: chestnuts and squash", previewText: "What November brings in" },
			fields: { subject: "Issue 16: a note for members", previewText: "Your points this month" },
			problems: { subject: "Issue 15: the workshop is back", previewText: "Ten seats, next month" },
		},
		copy: {
			intro: "The seed swap is back this Saturday at the farm. Bring what you saved last fall, and leave with something new to plant.",
			early: "Come early.",
			coffee: "We'll have coffee on from nine, and the greenhouse open for anyone who wants a look.",
			button: "Save your spot",
			buttonPath: "seed-swap",
			seedsPath: "seeds",
			spring: "Spring came back to the north field this week. Here's what bloomed first, and what we planted for next year.",
			sponsorIntro: "Here's what bloomed first this week, and a word from our sponsor.",
			sponsor: "Heirloom seeds, 20% off",
			sponsorButton: "Shop seeds",
			signOff: "Thanks for reading, {{first_name|friend}} &mdash; ",
			signOffLink: "come visit the farm",
			headings: ["1. A narrow hoe", "2. A notebook for every bed", "3. A timer for long jobs"],
			headingText: [
				"For weeding between the rows without stepping on anything. If you buy one tool this year, make it this one.",
				"One page per bed, one line per day. After a month, it tells you where the time went.",
				"Fifty minutes on, ten off. Nothing fancy, and it works.",
			],
			hi: "Hi {{first_name}},",
			workshop: "The workshop is back next month. Everything is on ",
			workshopLink: "our new page",
			workshopEnd: ", with the dates and the program.",
			lorem: "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.",
			seeYou: "See you there,<br>Jane",
			fieldsText: "Thanks for sticking with us this year. Here's where your account stands.",
			fieldsSign: "Warmly,<br>Jane",
			member: "Members pick up their box from eight, with a table of what everyone brings.",
			memberButton: "Book your table",
			previewTitle: "Your month in the garden",
			preview: [
				"Hi {{first_name}},",
				"Since {{joined}}, you've planted {{points}} trees with us. Thank you.",
				"As a {{plan}} member, your next seedling is on us: reply with the one you'd like, and we'll set it aside.",
				"See you in the north field.",
			],
			previewSubject: "{{first_name}}, your {{plan}} plan this month",
		},
	},
};

// A fixed sequence, so every run draws the same list.
function createRandom(seed) {
	let state = seed;
	return () => {
		state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
		return state / 2_147_483_648;
	};
}

// Without accents, as addresses are written.
function plain(text) {
	return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function toAddress(first, last) {
	return `${plain(first)}.${plain(last)}@example.com`;
}

function signCookie(token, secret) {
	const signature = createHmac("sha256", secret).update(token).digest("base64");
	return encodeURIComponent(`${token}.${signature}`);
}

function paragraph(text) {
	return `<p>${text}</p>`;
}

// The drafts the editor's screenshots open, each holding what its figure shows.
function buildDrafts({ copy, tags, drafts, newsletter }) {
	const site = newsletter.fromEmail.split("@")[1];
	const image = `<img src="${DEMO_IMAGES_HOST}/hills.jpg" alt="">`;
	const htmlBlock = (code) => `<div data-html-block="">${code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")}</div>`;
	const sponsor = `<div style="padding:28px;border-radius:12px;background:#eef3e2;text-align:center"><p style="margin:0 0 14px;font-size:18px;font-weight:600;color:#1f2a22">${copy.sponsor}</p><a href="https://${site}/${copy.seedsPath}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#4a6b1f;color:#ffffff;text-decoration:none">${copy.sponsorButton}</a></div>`;
	const signOff = `<!-- Sign-off -->\n<p style="margin:0;text-align:center;color:#52525b">\n  ${copy.signOff}<a href="https://${site}/${copy.buttonPath}" style="color:#3f6212">${copy.signOffLink}</a>\n</p>`;
	return {
		writing: {
			subject: drafts.review.subject,
			previewText: drafts.review.previewText,
			html: [paragraph(copy.intro), paragraph(copy.early), `<div data-button=""><a href="https://${site}/${copy.buttonPath}">${copy.button}</a></div>`, paragraph(copy.coffee), "<p></p>", `<section data-section="" data-show="tag:${tags.member}" data-where="email">${paragraph(copy.member)}<div data-button=""><a href="https://${site}/${copy.buttonPath}">${copy.memberButton}</a></div></section>`, paragraph(copy.coffee)].join(""),
		},
		// No links, and its test already sent: the review step's checklist passes.
		picture: { testSentAt: new Date(), subject: drafts.review.subject, previewText: drafts.review.previewText, html: [paragraph(copy.spring), image, paragraph(copy.coffee)].join("") },
		html: { subject: drafts.review.subject, previewText: drafts.review.previewText, html: [paragraph(copy.sponsorIntro), htmlBlock(sponsor), htmlBlock(signOff)].join("") },
		moving: {
			subject: drafts.review.subject,
			previewText: drafts.review.previewText,
			html: copy.headings.map((heading, index) => `<h3>${heading}</h3>${paragraph(copy.headingText[index])}`).join(""),
		},
		problems: {
			subject: drafts.problems.subject,
			previewText: drafts.problems.previewText,
			html: [paragraph(copy.hi), paragraph(`${copy.workshop}<a href="https://example.com/">${copy.workshopLink}</a>${copy.workshopEnd}`), paragraph(copy.lorem), `<div data-button=""><a>${copy.button}</a></div>`, paragraph(copy.seeYou)].join(""),
		},
		fields: { subject: drafts.fields.subject, previewText: drafts.fields.previewText, html: [paragraph(copy.hi), paragraph(copy.fieldsText), paragraph(copy.fieldsSign)].join("") },
		preview: {
			subject: copy.previewSubject,
			previewText: drafts.fields.previewText,
			html: [`<h2>${copy.previewTitle}</h2>`, ...copy.preview.map(paragraph)].join(""),
		},
	};
}

async function seedDemo(locale, demo, { secret, now }) {
	const random = createRandom(locale === "es" ? 17 : 29);
	const pick = (list) => list[Math.floor(random() * list.length)];
	const pickWeighted = (list, weights) => {
		let roll = random() * weights.reduce((sum, weight) => sum + weight, 0);
		return list.find((_, index) => (roll -= weights[index] ?? 0) < 0) ?? list[0];
	};
	const { db } = mongoose.connection;
	const ago = (ms) => new Date(now.getTime() - ms);

	const userId = new mongoose.Types.ObjectId();
	await db.collection("users").insertOne({ _id: userId, name: demo.userName, email: demo.email, emailVerified: true, createdAt: ago(200 * DAY), updatedAt: now });
	const fields = demo.fields.map(([key, label, type]) => ({ key, label, type, createdAt: ago(120 * DAY) }));
	const account = await Account.create({
		ownerId: userId,
		onboarding: { listSize: "starter", listSource: "beehiiv", completedAt: ago(200 * DAY) },
		contactFields: fields,
		summary: { timeZone: "Europe/Madrid" },
	});
	const accountId = account._id;

	const newsletter = await Newsletter.create({
		accountId,
		...demo.newsletter,
		language: locale,
		archiveEnabled: true,
		// Its website on its own domain, live, as the analytics card's custom code needs.
		archiveHost: demo.newsletter.fromEmail.split("@")[1],
		websiteDomain: { host: demo.newsletter.fromEmail.split("@")[1], cnameFound: true, txtFound: true, attachedAt: ago(150 * DAY), checkedAt: ago(DAY), liveAt: ago(150 * DAY) },
		requireConfirmation: true,
		cleanup: { enabled: false },
		welcome: {
			enabled: false,
			subject: locale === "es" ? "Te damos la bienvenida a La Despensa" : "Welcome to Field Notes",
			format: "rich",
			html: locale === "es"
				? "<p>Gracias por apuntarte a La Despensa. Una huerta, una receta y lo que hay de temporada, cada domingo.</p><p>El próximo número llega a tu bandeja de entrada. Responde a este email para saludar.</p>"
				: "<p>Thanks for joining Field Notes. A kitchen garden, a recipe and what's in season, every Sunday.</p><p>The next issue lands in your inbox. Hit reply to say hi.</p>",
		},
		signupForm: { enabled: true, layout: "card" },
		analytics: { googleAnalytics: "G-7KM2Q9X4LP", googleTagManager: "GTM-W3N8R6T", metaPixel: "1094728361540286" },
		customCode: '<script async src="https://static.getclicky.com/101234567.js"></script>',
		theme: { preset: "biplamail", lightColors: { accent: "#3f6b4f" } },
		getStarted: { dismissedAt: ago(150 * DAY), themeChosenAt: ago(150 * DAY) },
		notifications: { summary: "weekly" },
		dismissedNudges: { inboxCheck: ago(100 * DAY) },
		createdAt: ago(200 * DAY),
	});
	const newsletterId = newsletter._id;
	// Its own domain, verified, which its address sends from.
	const site = demo.newsletter.fromEmail.split("@")[1];
	await Domain.create({
		accountId,
		domain: site,
		mailFromDomain: `mail.${site}`,
		archiveHost: `www.${site}`,
		provider: "ses",
		verified: true,
		dkimStatus: "SUCCESS",
		mailFromStatus: "SUCCESS",
		dmarc: { status: "pass", host: `_dmarc.${site}` },
		checkedAt: ago(DAY),
		verifiedAt: ago(150 * DAY),
	});
	const author = await Author.create({ accountId, newsletterId, name: demo.author, email: demo.email, showOnWeb: true, showInEmails: false });
	await Newsletter.updateOne({ accountId, _id: newsletterId }, { $set: { defaultAuthorId: author._id } });

	// Contacts: the named ones newest, then a list built up over the year.
	const [company, plan, points, birthday, city, joined] = demo.fields.map(([key]) => key);
	const tagOf = (index) => [demo.tags.member, demo.tags.volunteer, demo.tags.wholesale, null, null, null][index % 6];
	const named = demo.people.map(([first, last], index) => {
		const tag = tagOf(index);
		const isLena = first === "Lena";
		return {
			accountId,
			newsletterId,
			email: index < 11 ? `${plain(first)}${index}@example.com` : toAddress(first, last),
			firstName: first,
			status: "active",
			source: index % 4 === 0 ? "website" : index % 4 === 1 ? "embed" : index % 4 === 2 ? "import" : "dashboard",
			country: index === 0 ? demo.country : pick(["ES", "FR", "DE", "PT", "IT", "GB", "US", "NL"]),
			tags: isLena ? [demo.tags.member] : tag ? [tag] : undefined,
			fields: isLena
				? { [company]: "Huerta Norte", [plan]: "Pro", [points]: 1250, [birthday]: "1990-04-12", [city]: locale === "es" ? "Valencia" : "Portland", [joined]: "2024-03-03" }
				: index % 3 === 0
					? { [company]: pick(["Verde Vivo", "Raíz", "North Farm", "Sowfield"]), [plan]: pick(["Basic", "Pro"]), [points]: 100 + Math.floor(random() * 900) }
					: undefined,
			// Ana joined before the last three issues, the others one a day this month.
			subscribedAt: ago((index === 0 ? 42 : index < 9 ? 25 - index : 120 + index * 5) * DAY + index * HOUR),
			createdAt: ago((index === 0 ? 42 : index < 9 ? 25 - index : 120 + index * 5) * DAY + index * HOUR),
		};
	});
	named.find(({ firstName }) => firstName === "Lena").email = "lena.fischer@example.com";
	const firstNames = demo.people.map(([first]) => first);
	const crowd = [];
	for (let index = 0; crowd.length < 1210; index++) {
		const first = firstNames[index % firstNames.length];
		const last = demo.surnames[Math.floor(index / firstNames.length) % demo.surnames.length];
		const age = 30 + Math.floor((index / 1210) * 330);
		const roll = random();
		crowd.push({
			accountId,
			newsletterId,
			email: toAddress(first, `${last}${index >= firstNames.length * demo.surnames.length ? index : ""}`),
			firstName: random() < 0.85 ? first : undefined,
			status: roll < 0.012 ? "unsubscribed" : roll < 0.018 ? "bounced" : "active",
			source: pick(["import", "website", "website", "embed"]),
			country: pick(["ES", "FR", "DE", "PT", "IT", "GB", "US", "NL", "MX", "AR"]),
			tags: random() < 0.25 ? [pick(Object.values(demo.tags))] : undefined,
			subscribedAt: ago(age * DAY + Math.floor(random() * DAY)),
			createdAt: ago(age * DAY),
		});
	}
	// 12 active members in all, as the section figure counts; the rest become volunteers.
	const contacts = await Contact.insertMany([...named, ...crowd]);
	const active = contacts.filter(({ status }) => status === "active");
	const members = active.filter(({ tags }) => tags?.includes(demo.tags.member));
	for (const extra of members.slice(12)) await Contact.updateOne({ accountId, _id: extra._id }, { $set: { tags: [demo.tags.volunteer] } });

	const segments = await Segment.insertMany([
		{ accountId, newsletterId, name: locale === "es" ? "Activos" : "Engaged", conditions: [{ field: "opened", op: "within", value: 30 }], createdAt: ago(90 * DAY) },
		{ accountId, newsletterId, name: locale === "es" ? "Nuevos" : "New", conditions: [{ field: "signed_up", op: "within", value: 30 }], createdAt: ago(89 * DAY) },
	]);

	// Sent issues, oldest first, each to the list as it was, with opens and clicks through the following days.
	const sentIssues = [
		{ subject: demo.issues.garlic, days: 47, openRate: 0.44, clickRate: 0.07 },
		{ subject: demo.issues.summer, days: 40, openRate: 0.46, clickRate: 0.09 },
		{ subject: demo.issues.bulbs, days: 33, openRate: 0.45, clickRate: 0.08 },
		{ subject: demo.issues.tools, days: 19, openRate: 0.48, clickRate: 0.1, isMain: true },
	];
	let main = null;
	for (const issue of sentIssues) {
		const startedAt = ago(issue.days * DAY - 9 * HOUR);
		const slug = issue.isMain ? (locale === "es" ? "cinco-herramientas" : "five-tools") : `${demo.newsletter.slug}-${issue.days}`;
		const html = issue.isMain ? demo.toolsPage.body : `<p>${issue.subject}. <a href="https://${demo.newsletter.fromEmail.split("@")[1]}/${demo.newsletter.slug}-${issue.days}">${demo.readMore}</a></p>`;
		const campaign = await Campaign.create({
			accountId,
			newsletterId,
			authorId: author._id,
			subject: issue.subject,
			previewText: issue.isMain ? demo.toolsPage.description : "",
			format: "rich",
			html,
			status: "sent",
			publishTo: "both",
			startedAt,
			sentAt: startedAt,
			finishedAt: new Date(startedAt.getTime() + 20 * 60 * 1000),
			archiveSlug: slug,
			thumbnailUrl: issue.isMain ? `${DEMO_IMAGES_HOST}/tools.jpg` : undefined,
			web: issue.isMain ? { description: demo.toolsPage.description } : undefined,
			links: { clickers: 0, countedAt: startedAt },
			createdAt: new Date(startedAt.getTime() - 2 * DAY),
		});
		const recipients = active.filter(({ subscribedAt }) => subscribedAt < startedAt);
		const linkStats = new Map([...html.matchAll(/href="([^"]+)"/g)].map(([, url]) => url).map((url) => [getLinkKey(normalizeLink(url)), { url: normalizeLink(url), clicks: 0, clickers: 0 }]));
		const linkKeys = [...linkStats.keys()];
		const messages = [];
		const stats = { recipients: 0, sent: 0, delivered: 0, bounced: 0, opened: 0, clicked: 0, unsubscribed: 0, complained: 0 };
		for (const contact of recipients) {
			const sentAt = new Date(startedAt.getTime() + Math.floor(random() * 15 * 60 * 1000));
			const isAna = contact.email === named[0].email;
			const bounced = !isAna && random() < 0.003;
			// Ana got three issues, opened two and clicked one, as her page's figure shows.
			const opened = !bounced && (isAna ? issue.subject !== demo.issues.bulbs : random() < issue.openRate);
			const anaClicked = isAna && issue.subject === demo.issues.summer;
			const clicked = opened && (isAna ? anaClicked : random() < issue.clickRate / issue.openRate);
			// Most opens come in the first hours, then fewer each day.
			const delay = HOUR * (random() < 0.5 ? random() * 3 : random() < 0.7 ? random() * 24 : random() * 96);
			const openedAt = opened ? new Date(sentAt.getTime() + delay) : undefined;
			const clickedLinks = clicked ? [pickWeighted(linkKeys, LINK_WEIGHTS)] : undefined;
			if (clickedLinks && linkKeys[1] && random() < 0.2) clickedLinks.push(linkKeys[1]);
			const unsubscribed = !isAna && opened && random() < 0.003;
			messages.push({
				accountId,
				newsletterId,
				campaignId: campaign._id,
				contactId: contact._id,
				email: contact.email,
				kind: "campaign",
				provider: pick(["gmail", "gmail", "outlook", "icloud", "yahoo", "other"]),
				status: bounced ? "bounced" : "delivered",
				sentAt,
				deliveredAt: bounced ? undefined : new Date(sentAt.getTime() + 4000),
				bouncedAt: bounced ? new Date(sentAt.getTime() + 4000) : undefined,
				openedAt,
				clickedAt: clicked ? new Date(openedAt.getTime() + 2 * 60 * 1000) : undefined,
				clickedLinks: clicked ? [...new Set(clickedLinks)] : undefined,
				unsubscribedAt: unsubscribed ? new Date(openedAt.getTime() + 60 * 1000) : undefined,
			});
			stats.recipients++;
			stats.sent++;
			if (bounced) stats.bounced++;
			else stats.delivered++;
			if (opened) stats.opened++;
			if (clicked) {
				stats.clicked++;
				for (const key of new Set(clickedLinks)) {
					const link = linkStats.get(key);
					link.clickers++;
					link.clicks += 1 + (random() < 0.2 ? 1 : 0);
				}
			}
			if (unsubscribed) stats.unsubscribed++;
		}
		await Message.insertMany(messages);
		await Campaign.updateOne({ accountId, _id: campaign._id }, { $set: { stats, "links.clickers": stats.clicked } });
		await CampaignLink.insertMany(
			[...linkStats].filter(([, { clickers }]) => clickers > 0).map(([key, link]) => ({ accountId, campaignId: campaign._id, key, ...link }))
		);
		if (issue.isMain) {
			// Page views, hour by hour: a peak the day it went out, then a long tail.
			const views = [];
			let total = 0;
			for (let hour = 0; hour < issue.days * 24 - 9; hour++) {
				const day = Math.floor(hour / 24);
				const count = Math.round((day === 0 ? 14 : 30 / (day + 1)) * (0.4 + random()) * (hour % 24 > 6 ? 1 : 0.3));
				if (count <= 0) continue;
				total += count;
				views.push({ accountId, campaignId: campaign._id, hour: new Date(startedAt.getTime() + hour * HOUR - (startedAt.getTime() % HOUR)), views: count });
			}
			await PageView.insertMany(views);
			await Campaign.updateOne({ accountId, _id: campaign._id }, { $set: { webViews: total } });
			main = { ...campaign.toObject(), stats };
		}
		for (const contact of recipients) {
			await Contact.updateOne({ accountId, _id: contact._id }, { $inc: { "stats.sent": 1 }, $set: { lastSentAt: startedAt } });
		}
	}
	// What each contact did, as the list's columns and segments read it.
	const activity = await Message.aggregate([
		{ $match: { accountId, kind: "campaign" } },
		{ $group: { _id: "$contactId", opens: { $sum: { $cond: [{ $ifNull: ["$openedAt", false] }, 1, 0] } }, clicks: { $sum: { $cond: [{ $ifNull: ["$clickedAt", false] }, 1, 0] } }, lastOpenAt: { $max: "$openedAt" }, lastClickAt: { $max: "$clickedAt" } } },
	]);
	await Contact.bulkWrite(
		activity.map(({ _id, opens, clicks, lastOpenAt, lastClickAt }) => ({
			updateOne: { filter: { accountId, _id }, update: { $set: { "stats.opens": opens, "stats.clicks": clicks, ...(lastOpenAt && { lastOpenAt, lastEngagedAt: lastOpenAt }), ...(lastClickAt && { lastClickAt }) } } },
		}))
	);

	// An issue the plan's limit paused, one scheduled, and the drafts the editor's figures open.
	await Campaign.create({ accountId, newsletterId, authorId: author._id, subject: demo.issues.paused, html: "<p></p>", status: "paused", pauseCode: "plan-emails", createdAt: ago(2 * DAY) });
	const drafts = {};
	for (const [name, draft] of Object.entries(buildDrafts(demo))) {
		const campaign = await Campaign.create({ accountId, newsletterId, authorId: author._id, format: "rich", status: "draft", ...draft, createdAt: ago(DAY) });
		drafts[name] = String(campaign._id);
	}

	// An import of a workshop's list, and what it left out.
	const { file, created, existing } = demo.imports;
	const contactImport = await ContactImport.create({
		accountId,
		newsletterId,
		userId,
		source: "dashboard",
		consent: true,
		consentText: "These people agreed to get this newsletter.",
		consentAt: ago(HOUR),
		status: "done",
		fileName: file,
		total: created + existing + 12,
		rows: created + existing + 12,
		created,
		existing,
		startedAt: ago(HOUR),
		finishedAt: ago(HOUR - 60 * 1000),
		dropped: { invalid: 2, typo: 2, role: 4, disposable: 2, duplicate: 2 },
	});
	const leftOut = [
		["hello@example.org", "role", true],
		["info@example.com", "role", true],
		["kit.moon@tempmail.example", "disposable", true],
		["press@example.net", "role", true],
		["rae@throwaway.example", "disposable", true],
		["team@example.com", "role", true],
		["maria@gmial.com", "typo", false],
		["jon@hotmial.com", "typo", false],
		["not-an-address", "invalid", false],
		["sam@@example.com", "invalid", false],
		["ana0@example.com", "duplicate", false],
		["ben1@example.com", "duplicate", false],
	];
	await LeftOutContact.insertMany(
		leftOut.map(([email, reason, canBringBack]) => ({ accountId, newsletterId, importId: contactImport._id, email, reason, canBringBack, contact: { email } }))
	);

	const sentCount = main.stats.sent;
	const notifications = demo.notifications({ imported: "2,418".replace(",", locale === "es" ? "." : ","), subject: demo.issues.tools, sent: sentCount.toLocaleString(locale === "es" ? "es-ES" : "en-US", { useGrouping: "always" }) });
	await Notification.insertMany(
		notifications.map(([kind, title, body, age, isRead], index) => ({ accountId, key: `demo:${index}`, kind, title, body, path: "/", at: ago(age), readAt: isRead ? ago(age - 1000) : undefined }))
	);

	const token = randomBytes(24).toString("base64url");
	await db.collection("sessions").insertOne({
		token,
		userId,
		expiresAt: new Date(now.getTime() + SESSION_DAYS * DAY),
		ipAddress: "",
		userAgent: "",
		createdAt: now,
		updatedAt: now,
	});

	return {
		cookie: signCookie(token, secret),
		newsletterId: String(newsletterId),
		campaigns: { tools: String(main._id), ...drafts },
		contacts: { ana: String(contacts[0]._id), lena: String(contacts.find(({ firstName, email }) => firstName === "Lena" && email.startsWith("lena"))._id) },
		segment: String(segments[0]._id),
		importId: String(contactImport._id),
	};
}

async function main() {
	const { values } = parseArgs({ options: { out: { type: "string" }, "allow-remote": { type: "boolean" } } });
	const uri = process.env.MONGODB_URI;
	const secret = process.env.BETTER_AUTH_SECRET;
	if (!uri || !secret) throw new Error("MONGODB_URI and BETTER_AUTH_SECRET are needed: run with --env-file=.env.local");
	// It empties the database and signs sessions with the secret it's given: a local database only, unless asked.
	const hosts = uri.replace(/^mongodb(\+srv)?:\/\/([^@/]*@)?/, "").split(/[/?]/)[0].split(",");
	const local = hosts.every((host) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host));
	if ((!local || process.env.NODE_ENV === "production") && !values["allow-remote"]) {
		throw new Error("Refusing to seed a database that isn't local (or with NODE_ENV=production): pass --allow-remote if you mean it");
	}
	await mongoose.connect(uri);
	const { db } = mongoose.connection;
	if (!db.databaseName.endsWith("demo")) throw new Error(`Refusing to empty ${db.databaseName}: the demo database's name ends in "demo"`);
	await db.dropDatabase();
	await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).createIndexes()));

	const now = new Date();
	const sessions = {};
	for (const [locale, demo] of Object.entries(DEMOS)) sessions[locale] = await seedDemo(locale, demo, { secret, now });
	if (values.out) await writeFile(values.out, `${JSON.stringify(sessions, null, "\t")}\n`);
	console.log(`Seeded ${Object.keys(sessions).join(" and ")} on ${db.databaseName}.`);
	await mongoose.disconnect();
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((error) => {
		console.error(error);
		process.exit(1);
	});
}
