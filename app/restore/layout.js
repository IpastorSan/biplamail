import { LayoutRoot, ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { AUTH_NAMESPACES } from "@/lib/i18n/messages";

export const metadata = ROOT_METADATA;
export const viewport = ROOT_VIEWPORT;

export default function RestoreLayout({ children }) {
	return <LayoutRoot namespaces={AUTH_NAMESPACES}>{children}</LayoutRoot>;
}
