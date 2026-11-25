import "server-only";
import { buildHelpPageMetadata } from "@/lib/help";
import { getT } from "@/lib/i18n/server";

// A help article's title and description in the request's language: each page's generateMetadata.
export async function getHelpPageMetadata(slug) {
	return buildHelpPageMetadata(slug, await getT("help"));
}
