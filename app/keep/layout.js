import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { verifyKeepToken } from "@/lib/last-chance";
import { getLinkLanguage } from "@/lib/reader-language";

export const metadata = ROOT_METADATA;
export const viewport = ROOT_VIEWPORT;

export default async function KeepLayout({ children }) {
	return <RootDocument lang={await getLinkLanguage(verifyKeepToken)}>{children}</RootDocument>;
}
