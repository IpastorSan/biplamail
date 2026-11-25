import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import BlockHtml from "../components/BlockHtml.jsx";
import MenuSlash, { getSlashItems } from "../components/MenuSlash.jsx";
import NavLinks from "../components/NavLinks.jsx";
import TableCampaignLinksBody from "../components/TableCampaignLinksBody.jsx";
import TableDnsRecords from "../components/TableDnsRecords.jsx";
import { ContentMergeTag } from "../components/TooltipMergeTag.jsx";
import { TooltipProvider } from "../components/ui/tooltip.jsx";
import { ButtonBlock } from "../lib/editor-button.js";
import { findDocProblems } from "../lib/editor-problems.js";
import { getSlashMenu, listSlashOptions } from "../lib/editor-slash-menu.js";
import { ProviderI18n } from "../lib/i18n/client.js";
import { createT } from "../lib/i18n/locale.js";
import { getMessages } from "../lib/i18n/messages.js";

// The editor in Spanish: its slash menu, which still finds blocks by their English names, its tooltips, blocks and
// toasts. English stays what the other tests expect.
const FIELDS = [{ key: "plan", label: "Plan", type: "text" }];
const slashT = createT("es", "editor.slash");

// What the translations got wrong, like a missing key, which use-intl only reports.
let errors;
let original;
beforeEach(() => {
	errors = [];
	original = console.error;
	console.error = (...args) => {
		const text = args.map(String).join(" ");
		if (/MISSING_MESSAGE|INSUFFICIENT_PATH|FORMATTING_ERROR|INVALID_KEY/.test(text)) errors.push(text);
		else original(...args);
	};
});
afterEach(() => {
	console.error = original;
	assert.deepEqual(errors, []);
});

function renderEs(element) {
	const html = renderToStaticMarkup(createElement(ProviderI18n, { locale: "es", messages: getMessages("es") }, element));
	assert.doesNotMatch(html, /\beditor\.[a-z]/, "no raw keys");
	return html;
}

function titles(query) {
	const menu = getSlashMenu(getSlashItems(FIELDS, slashT), { query, t: slashT });
	return listSlashOptions(menu).map((option) => option.title);
}

test("the slash menu in Spanish, found by Spanish and English words", () => {
	const html = renderEs(createElement(MenuSlash, { items: getSlashItems(FIELDS, slashT), query: "", command() {} }));
	assert.match(html, /aria-label="Lista con viñetas"[^>]*>.*?>Viñetas<\/span>/);
	assert.match(html, />Personalizar</);
	assert.match(html, />Sección<\/span><span[^>]*>Solo lo ven algunos lectores</);
	assert.match(html, />Añadir un campo</);

	assert.deepEqual(titles("imagen"), ["Imagen"]);
	assert.deepEqual(titles("image"), ["Imagen"], "by its English name");
	assert.deepEqual(titles("cta"), ["Botón"], "by its English keywords");
	assert.deepEqual(titles("nombre"), ["Nombre"]);
	const found = renderEs(createElement(MenuSlash, { items: getSlashItems(FIELDS, slashT), query: "pl", command() {} }));
	assert.match(found, />Bloques</);
});

test("a merge tag's tooltip in Spanish", () => {
	const html = renderEs(createElement(ContentMergeTag, { field: { key: "first_name", label: "Nombre", type: "text" }, fallback: "" }));
	assert.match(html, /El campo «nombre» de cada lector/);
	assert.match(html, /Rellena el hueco: añade <code[^>]*>\|<\/code> y una palabra dentro de las llaves\./);
	assert.match(html, /Elige un lector en Vista previa/);
});

test("an HTML block, the navigation and the DNS records in Spanish", () => {
	const props = {
		node: { attrs: { html: "", isNew: true }, nodeSize: 1 },
		updateAttributes: () => {},
		selected: false,
		editor: {},
		getPos: () => 0,
		extension: { options: { newsletter: null } },
	};
	const block = renderEs(createElement(BlockHtml, props));
	assert.match(block, /aria-label="Eliminar bloque HTML"/);
	assert.match(block, />Hecho<\/button>/);
	assert.match(block, /placeholder="Pega o escribe HTML"/);

	const nav = renderEs(createElement(NavLinks, { isAdmin: false }));
	for (const label of ["Resumen", "Campañas", "Contactos", "Ajustes", "Dominios", "Claves de API"]) assert.match(nav, new RegExp(`>${label}<`));

	const records = renderEs(
		createElement(TooltipProvider, null, createElement(TableDnsRecords, { records: [{ type: "TXT", host: "@", value: "v=spf1" }], locale: "es" }))
	);
	assert.match(records, />Tipo<\/th><th[^>]*>Host<\/th><th[^>]*>Valor</);

	const link = { key: "post", url: "https://example.com/post", shownUrl: "example.com/post", host: "example.com", label: null, clickers: 1200, clicks: 1500 };
	const clicks = renderEs(createElement(TableCampaignLinksBody, { links: [link], total: 2400, countedSince: new Date("2026-10-01T12:00:00Z") }));
	assert.match(clicks, />Enlace<\/th>.*>Clics<\/th>/);
	assert.match(clicks, />1\.200</);
	assert.match(clicks, /Contados desde el 1 oct 2026\./);
});

test("the editor's toasts and problems in Spanish", () => {
	const t = createT("es", "editor.undoDelete");
	assert.equal(t("deleted", { count: 1, kind: "image" }), "Imagen eliminada");
	assert.equal(t("deleted", { count: 2, kind: "button" }), "2 botones eliminados");
	assert.equal(t("deleted", { count: 3, kind: "blocks" }), "3 bloques eliminados");

	const editor = new Editor({
		element: null,
		extensions: [StarterKit, ButtonBlock],
		content: { type: "doc", content: [{ type: "button", attrs: { href: "" }, content: [{ type: "text", text: "Read" }] }] },
	});
	const [problem] = findDocProblems(editor.state.doc).flatMap((block) => block.problems);
	assert.equal(problem.message, "This button needs a link", "English, as the review step matches it");
	assert.equal(createT("es", "editor.problems")(problem.code), "A este botón le falta el enlace");
	editor.destroy();
});
