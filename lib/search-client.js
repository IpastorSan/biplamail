import { prepareIndex } from "@/lib/search";

const indexPromises = new Map();

// The search index in the page's language (app/search-index/[locale]), fetched once per page load. A failed fetch is
// forgotten, so opening search again retries it.
export function loadSearchIndex(locale) {
	if (!indexPromises.has(locale)) {
		const promise = fetch(`/search-index/${locale}`)
			.then((response) => {
				if (!response.ok) throw new Error(`Search index: ${response.status}`);
				return response.json();
			})
			.then(prepareIndex)
			.catch((error) => {
				indexPromises.delete(locale);
				throw error;
			});
		indexPromises.set(locale, promise);
	}
	return indexPromises.get(locale);
}
