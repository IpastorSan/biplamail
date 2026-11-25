import Link from "next/link";
import { signOut } from "@/app/signin/actions";
import ButtonSignout from "@/components/ButtonSignout";
import LogoWordmark from "@/components/LogoWordmark";
import RootDocument, { ROOT_METADATA, ROOT_VIEWPORT } from "@/components/RootDocument";
import { Button } from "@/components/ui/button";
import { SiteAnalytics } from "@/components/SiteExtensions";
import { requireAdmin } from "@/lib/auth";
import { APP_NAME, isCloud } from "@/lib/config";
import { CATALOG_NAMESPACES, DASHBOARD_NAMESPACES } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { siteExtensions } from "@/lib/site-extensions";

// No title template: the admin pages' titles are their own.
export const metadata = { ...ROOT_METADATA, title: `Admin · ${APP_NAME}` };
export const viewport = ROOT_VIEWPORT;

// Only ADMIN_EMAILS get here; everyone else gets a 404. The page and the actions check again.
export default async function AdminLayout({ children }) {
	const admin = await requireAdmin();

	return (
		<RootDocument lang={await getLocale()} namespaces={DASHBOARD_NAMESPACES} catalog={CATALOG_NAMESPACES}>
			<div className="flex min-h-dvh flex-col">
				<header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
					<div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 md:px-10">
						<LogoWordmark href="/admin">
							<span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Admin</span>
						</LogoWordmark>
						<div className="flex min-w-0 items-center gap-1">
							<span className="mr-2 hidden truncate text-xs text-muted-foreground sm:block">{admin.email}</span>
							{isCloud() &&
								siteExtensions.adminLinks.map(({ href, label }) => (
									<Button key={href} asChild variant="ghost" size="sm">
										<Link href={href}>{label}</Link>
									</Button>
								))}
							<Button asChild variant="ghost" size="sm">
								<Link href="/">Dashboard</Link>
							</Button>
							<form action={signOut}>
								<ButtonSignout />
							</form>
						</div>
					</div>
				</header>
				<main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-10 md:py-10">{children}</main>
				{SiteAnalytics && <SiteAnalytics />}
			</div>
		</RootDocument>
	);
}
