import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { verifyConfirmToken } from "@/lib/confirmation";
import { getLinkLanguage } from "@/lib/reader-language";

export const metadata = ROOT_METADATA;
export const viewport = ROOT_VIEWPORT;

export default async function ConfirmLayout({ children }) {
	return <RootDocument lang={await getLinkLanguage(verifyConfirmToken)}>{children}</RootDocument>;
}
