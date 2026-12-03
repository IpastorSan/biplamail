import { getSessionCookie } from "better-auth/cookies";
import { NextResponse } from "next/server";
import { getArchiveHostUrl } from "@/lib/archive-hosts";
import { isCloud } from "@/lib/config";
import { resolveArchiveHost } from "@/lib/host-routing";
import { LOCALE_HEADER, PATH_HEADER, READER_TOKEN_HEADER, UNPREFIXED_LOCALE, splitLocalePath } from "@/lib/i18n/links";
import { siteExtensions } from "@/lib/site-extensions";

// No route can live under an underscore folder, so this always renders the not-found page with a 404.
const NOT_FOUND_PATH = "/_not-on-this-server";
// Vercel BotID's script and its calls (lib/bot-check.js), which next.config rewrites to Vercel. They pass on every host and
// without a session, or every form it checks would look sent by a bot.
const BOTID_PATH_PREFIX = "/149e9513-01fa-4fb0-aad4-566afd725d1b/2d206a39-8ed7-437e-a3be-862e0f06eea3/";

const HEALTH_PATH = "/api/health";

// The docs and the help center, which open without a session in every language (SITE_PATHS).
const SITE_PATHS = [/^\/docs(\/.*)?$/, /^\/help(\/.*)?$/];

// Reachable without a session: recipients, mail providers, AWS, Stripe, QStash, Vercel Cron, API-key
// and OAuth clients (REST and MCP, OAuth discovery) and the docs' and the help center's search index. The consent
// page checks the session itself, so a signed-out visitor goes to sign-in with the app's request.
const PUBLIC_PATHS = [
	/^\/favicon\.ico$/,
	/^\/(robots\.txt|sitemap\.xml|site\.webmanifest)$/,
	/^\/opengraph-image(-\w+)?$/,
	/^\/signin$/,
	/^\/oauth\/consent$/,
	/^\/\.well-known\/(oauth-protected-resource(\/mcp)?|oauth-authorization-server|openid-configuration)$/,
	/^\/search-index\/[a-z]+$/,
	/^\/llms(-full)?\.txt$/,
	/^\/mcp$/,
	/^\/api\/mcp$/,
	/^\/api\/auth\//,
	/^\/unsubscribe$/,
	/^\/confirm$/,
	/^\/keep$/,
	/^\/o\//,
	/^\/c\//,
	/^\/p\//,
	/^\/archive\//,
	/^\/api\/unsubscribe$/,
	/^\/api\/views$/,
	/^\/summary\/[A-Za-z0-9_.-]+$/,
	/^\/api\/summary\/unsubscribe$/,
	/^\/embed\.js$/,
	/^\/embed\/[^/]+(\/done)?$/,
	/^\/api\/embed\/[^/]+$/,
	/^\/api\/v1\//,
	/^\/api\/webhooks\//,
	/^\/api\/jobs\//,
	/^\/api\/cron\//,
];

// A newsletter's host carries its archive and the links in its emails, never the dashboard, not even its login page.
const ARCHIVE_HOST_PATHS = [
	/^\/unsubscribe$/,
	/^\/api\/unsubscribe$/,
	/^\/api\/views$/,
	/^\/api\/website-code$/,
	/^\/confirm$/,
	/^\/keep$/,
	/^\/o\//,
	/^\/c\//,
];
// Pages readers open from their emails, on every host and without a session.
const READER_PAGE_PATHS = ["/unsubscribe", "/confirm", "/keep"];
const ISSUE_PATH_PATTERN = /^\/p\/([a-z0-9][a-z0-9-]{0,119})\/?$/;
const AUTHOR_PATH_PATTERN = /^\/authors\/([a-z0-9][a-z0-9-]{0,59})\/?$/;
// Generated share images stay on the app domain, where social cards point: they're only PNGs.
const ARCHIVE_IMAGE_PATH_PATTERN = /^\/archive\/[^/]+\/og$/;

function rewriteTo(request, pathname) {
	const url = request.nextUrl.clone();
	url.pathname = pathname;
	return NextResponse.rewrite(url);
}

// A public page in a locale, rendered from renderAt: the plain path for /en/<path>, landingPath for /.
function renderSitePage(request, { locale, path, renderAt = path }) {
	const headers = new Headers(request.headers);
	headers.set(LOCALE_HEADER, locale);
	headers.set(PATH_HEADER, path);
	if (renderAt === request.nextUrl.pathname) return NextResponse.next({ request: { headers } });
	const url = request.nextUrl.clone();
	url.pathname = renderAt;
	return NextResponse.rewrite(url, { request: { headers } });
}

// The token always comes from the address, never from a header the visitor sent.
function renderReaderPage(request) {
	const headers = new Headers(request.headers);
	headers.set(READER_TOKEN_HEADER, request.nextUrl.searchParams.get("token") ?? "");
	return NextResponse.next({ request: { headers } });
}

export async function proxy(request) {
	const { pathname } = request.nextUrl;
	if (pathname.startsWith(BOTID_PATH_PREFIX)) return NextResponse.next();
	// Uptime checks and container probes, on any host and before the host lookup, which needs the database.
	if (pathname === HEALTH_PATH) return NextResponse.next();
	if (READER_PAGE_PATHS.includes(pathname)) return renderReaderPage(request);

	const { isArchiveHost, slug: archiveSlug } = await resolveArchiveHost(request.headers.get("host"));
	if (isArchiveHost) {
		if (ARCHIVE_HOST_PATHS.some((pattern) => pattern.test(pathname))) return NextResponse.next();
		if (!archiveSlug) return new NextResponse("Not found", { status: 404 });
		if (pathname === "/") return rewriteTo(request, `/archive/${archiveSlug}`);
		if (pathname === "/sitemap.xml") return rewriteTo(request, `/archive/${archiveSlug}/sitemap`);
		if (pathname === "/robots.txt") return rewriteTo(request, `/archive/${archiveSlug}/robots`);
		const issueSlug = ISSUE_PATH_PATTERN.exec(pathname)?.[1];
		if (issueSlug) return rewriteTo(request, `/archive/${archiveSlug}/p/${issueSlug}`);
		const authorSlug = AUTHOR_PATH_PATTERN.exec(pathname)?.[1];
		if (authorSlug) return rewriteTo(request, `/archive/${archiveSlug}/authors/${authorSlug}`);
		return new NextResponse("Not found", { status: 404 });
	}

	// Issues carry HTML from the API and the editor. They're read on the newsletter's host, so that HTML never
	// shares the dashboard's origin. Without SHARED_DOMAIN (local dev) every archive stays under /archive, where
	// the sanitizer, the frame's sandbox and the CSP guard it.
	if (pathname.startsWith("/archive/") && process.env.NODE_ENV === "production" && !ARCHIVE_IMAGE_PATH_PATTERN.test(pathname)) {
		const archiveUrl = getArchiveHostUrl(pathname, request.nextUrl.search);
		if (archiveUrl) return NextResponse.redirect(archiveUrl, 308);
	}

	// Only whether a session cookie is there: pages, actions and routes check the session itself.
	const hasSession = Boolean(getSessionCookie(request));
	// Biplamail Cloud's marketing site (site extensions): its landing page shows at / to signed-out visitors, rendered
	// at landingPath, which never shows in the address bar. A self-hosted server has none of its pages.
	// Public pages are Spanish at their path and English under /en/; the rest of the app has no prefix, so /en/<path>
	// goes back to <path>.
	const { landingPath, publicPages, isPublicPath } = siteExtensions;
	const { locale, path } = splitLocalePath(pathname);
	const isPrefixed = locale !== UNPREFIXED_LOCALE;
	if (isCloud()) {
		if (path === "/" && landingPath && !hasSession) return renderSitePage(request, { locale, path, renderAt: landingPath });
		if (pathname === landingPath) return NextResponse.redirect(new URL("/", request.url), 308);
		if (path !== "/" && (publicPages.includes(path) || isPublicPath(path))) return renderSitePage(request, { locale, path });
		if (pathname === "/" && landingPath) return NextResponse.next();
	} else if (path === landingPath || (path !== "/" && publicPages.includes(path))) {
		return rewriteTo(request, NOT_FOUND_PATH);
	}
	if (SITE_PATHS.some((pattern) => pattern.test(path))) return renderSitePage(request, { locale, path });
	if (isPrefixed) {
		// Set as the pathname, never parsed as a URL: /en//evil.com would otherwise leave for evil.com.
		const target = request.nextUrl.clone();
		target.pathname = path;
		return NextResponse.redirect(target);
	}
	if (PUBLIC_PATHS.some((pattern) => pattern.test(pathname))) return NextResponse.next();
	if (hasSession) return NextResponse.next();
	if (pathname === "/") return NextResponse.redirect(new URL("/signin", request.url));

	if (pathname.startsWith("/api/")) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	const signin = new URL("/signin", request.url);
	signin.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
	return NextResponse.redirect(signin);
}

// favicon.ico goes through the proxy so archive domains answer 404 and browsers keep the newsletter's logo. Theme fonts
// (public/fonts) load on every host, archives included.
export const config = {
	matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|svg|jpg|webp|woff2)$).*)"],
};
