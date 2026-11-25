import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { getLinkLanguage } from "@/lib/reader-language";

export const metadata = ROOT_METADATA;
export const viewport = ROOT_VIEWPORT;

export default async function UnsubscribeLayout({ children }) {
	return <RootDocument lang={await getLinkLanguage(verifyUnsubscribeToken)}>{children}</RootDocument>;
}
