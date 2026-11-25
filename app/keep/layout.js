import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { verifyKeepToken } from "@/lib/last-chance";
import { READER_NAMESPACES } from "@/lib/i18n/messages";
import { getLinkLanguage } from "@/lib/reader-language";

export const metadata = ROOT_METADATA;
export const viewport = ROOT_VIEWPORT;

export default async function KeepLayout({ children }) {
	return <RootDocument lang={await getLinkLanguage(verifyKeepToken)} namespaces={READER_NAMESPACES}>{children}</RootDocument>;
}
