import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addCatalogMessages, createCatalogT, getCatalogMessages } from "../lib/i18n/catalog.browser.js";
import { getMessages, pickMessages } from "../lib/i18n/messages.js";

// The browser's catalog (lib/i18n/catalog.browser.js) holds what pages sent, which arrives after the modules that read it
// made their translators.
describe("the browser's catalog", () => {
	test("a translator made before its messages arrive reads them when called", () => {
		const t = createCatalogT("en", "emails.footer");
		addCatalogMessages("en", pickMessages("en", ["emails"]));
		assert.equal(t("unsubscribe"), getMessages("en").emails.footer.unsubscribe);
		assert.equal(t.has("unsubscribe"), true);
	});

	test("parts of a namespace from different pages add up", () => {
		addCatalogMessages("es", pickMessages("es", ["editor.slash"]));
		addCatalogMessages("es", pickMessages("es", ["editor.undoDelete"]));
		const editor = getCatalogMessages("es").editor;
		assert.deepEqual(Object.keys(editor).sort(), ["slash", "undoDelete"]);
		assert.deepEqual(editor.slash, getMessages("es").editor.slash);
		assert.equal(Object.keys(getMessages("es").editor).length > 2, true);
	});

	test("rich messages read the catalog too", () => {
		addCatalogMessages("es", pickMessages("es", ["reader"]));
		const t = createCatalogT("es", "reader");
		const parts = t.rich("byline", { name: "Ada", author: (chunks) => `[${chunks}]` });
		assert.match([parts].flat().join(""), /\[Ada\]/);
	});
});
