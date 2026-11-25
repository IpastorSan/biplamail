import { LOCALES } from "@/lib/i18n/config";
import { buildSearchIndex } from "@/lib/search-index";

// The help center's and the docs' search index in each language (lib/search-index.js), /search-index/es and
// /search-index/en, built with the site and loaded by the search dialog when it first opens.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
	return LOCALES.map((locale) => ({ locale }));
}

export async function GET(request, { params }) {
	const { locale } = await params;
	return Response.json(await buildSearchIndex({ locale }));
}
