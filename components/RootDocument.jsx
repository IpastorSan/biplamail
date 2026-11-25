import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import ProviderTheme from "@/components/ProviderTheme";
import Toaster from "@/components/Toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProviderI18n } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";
import { getMessages, pickMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { APP_NAME } from "@/lib/config";
import "@/app/globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["700", "800"] });

// Every top-level folder of app/ has a root layout of its own, built on this document: the dashboard's and the public
// pages' follow the visitor's language (getLocale), and readers' pages their newsletter's, without reading cookies, so
// the website's pages stay cached (ISR).

// The icon files in app/ apply wherever a page sets no icons; archive pages set the newsletter's logo.
// favicon.ico sits in public/ because Next links app/favicon.ico on every page, archive pages included.
export const ROOT_METADATA = {
	title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
	robots: { index: false, follow: false },
};

// Where browsers support it (Chrome on Android), the on-screen keyboard shrinks the page instead of covering it, so a
// dialog's actions stay above the keyboard.
export const ROOT_VIEWPORT = { interactiveWidget: "resizes-content" };

// The page sends the browser the messages its client components read: `namespaces` lists them (lib/i18n/messages.js),
// and without it every namespace goes. `catalog` lists those its code outside React reads, sent in every language.
export default function RootDocument({ lang, namespaces, catalog = [], children }) {
	const messages = namespaces ? pickMessages(lang, [...namespaces, ...catalog]) : getMessages(lang);
	const otherLanguages = LOCALES.filter((locale) => locale !== lang);
	const catalogMessages = catalog.length ? Object.fromEntries(otherLanguages.map((locale) => [locale, pickMessages(locale, catalog)])) : null;

	return (
		<html lang={lang} suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable}`}>
			<body className="min-h-dvh bg-background text-foreground">
				<ProviderTheme>
					<ProviderI18n locale={lang} messages={messages} catalog={catalogMessages}>
						<TooltipProvider delayDuration={200}>{children}</TooltipProvider>
						<Toaster />
					</ProviderI18n>
				</ProviderTheme>
			</body>
		</html>
	);
}

// The root layout of a folder in the visitor's language.
export async function LayoutRoot({ namespaces, children }) {
	return (
		<RootDocument lang={await getLocale()} namespaces={namespaces}>
			{children}
		</RootDocument>
	);
}
