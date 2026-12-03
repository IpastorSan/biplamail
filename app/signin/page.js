import { redirect } from "next/navigation";
import AsideInvitation from "@/components/AsideInvitation";
import ButtonSigninGoogle from "@/components/ButtonSigninGoogle";
import FormSignin from "@/components/FormSignin";
import LayoutSplit from "@/components/LayoutSplit";
import LogoWordmark from "@/components/LogoWordmark";
import ScriptBotId from "@/components/ScriptBotId";
import { SigninAside, SiteAnalytics } from "@/components/SiteExtensions";
import { DELETION_GRACE_DAYS } from "@/lib/account-deletion";
import { getSession, getSignupError, isGoogleEnabled } from "@/lib/auth";
import { BOTID_SIGNIN, isBotIdEnabled } from "@/lib/bot-check";
import { getAppUrl, isCloud } from "@/lib/config";
import { gravatarHash } from "@/lib/gravatar";
import { getT } from "@/lib/i18n/server";
import { readOAuthRequest } from "@/lib/oauth";
import { findInvitation } from "@/lib/team";
import { JOIN_PATH, readJoinToken } from "@/lib/team-rules";
import { toSafeNextPath } from "@/lib/validation";

// People search for Biplamail Cloud's sign-in by name, so search engines may list it there, as one address whatever
// the query its links carry. A self-hosted server's stays out of search like the rest of its dashboard.
export async function generateMetadata() {
	const title = (await getT("auth.signin"))("metaTitle");
	if (!isCloud()) return { title };
	return { title, robots: { index: true, follow: true }, alternates: { canonical: `${getAppUrl()}/signin` } };
}

// Also where an app connecting with OAuth (ChatGPT, Claude) sends people who aren't signed in: Better Auth
// adds the signed authorization request to the query, and signing in carries on to the consent page. From a team
// invitation's link (next: /join/<token>), only the address it went to signs in, with a code, and joins as it does.
export default async function SigninPage({ searchParams }) {
	const params = await searchParams;
	const { next, error, deleted } = params;
	const nextPath = toSafeNextPath(next);
	const oauthRequest = await readOAuthRequest(params);
	if (!oauthRequest && (await getSession())) redirect(nextPath);
	const oauthQuery = oauthRequest && !oauthRequest.isExpired ? oauthRequest.query : null;
	const token = oauthRequest ? null : readJoinToken(nextPath);
	const found = token ? await findInvitation(token) : null;
	const invitation = found && !found.isExpired ? found : null;
	const inviter = invitation && {
		name: invitation.ownerName,
		email: invitation.ownerEmail,
		image: invitation.ownerImage,
		gravatarHash: invitation.ownerEmail ? gravatarHash(invitation.ownerEmail) : null,
	};
	const t = await getT("auth.signin");
	const refusals = await getT("errors.signin");
	const intro = invitation
		? t("introInvitation", { inviter: inviter.name ?? inviter.email, role: invitation.member.role })
		: getIntro(t, oauthRequest, deleted !== undefined, nextPath.startsWith(`${JOIN_PATH}/`));
	const aside = invitation ? <AsideInvitation newsletter={invitation.newsletter} inviter={inviter} role={invitation.member.role} /> : SigninAside && <SigninAside />;

	return (
		<LayoutSplit aside={aside}>
			<header className="flex h-9 items-center">
				<LogoWordmark href="/" className="rounded-md" />
			</header>
			<div className="flex flex-1 items-center justify-center py-12">
				<div className="w-full max-w-[22rem] animate-enter">
					<h1 className="font-display text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance">
						{invitation ? t("titleInvitation", { newsletter: invitation.newsletter.name }) : t("title")}
					</h1>
					{intro && <p className="mt-3 text-[15px] leading-6 text-pretty text-muted-foreground">{intro}</p>}
					{oauthRequest?.isExpired ? null : (
						<div className="mt-8">
							{isGoogleEnabled() && !invitation && (
								<>
									<ButtonSigninGoogle next={nextPath} oauthQuery={oauthQuery} />
									<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
										<span className="h-px flex-1 bg-border" />
										{t("or")}
										<span className="h-px flex-1 bg-border" />
									</div>
								</>
							)}
							{typeof error === "string" && (
								<p role="alert" className="mb-3 text-sm text-pretty text-destructive">
									{getSignupError(error) ? refusals(error) : t("googleFailed")}
								</p>
							)}
							<FormSignin next={nextPath} oauthQuery={oauthQuery} invitation={invitation && { token, email: invitation.member.email }} />
						</div>
					)}
				</div>
			</div>
			{SiteAnalytics && <SiteAnalytics />}
			{isBotIdEnabled() && <ScriptBotId protect={BOTID_SIGNIN} />}
		</LayoutSplit>
	);
}

// Only what changes what to do: an app connecting, an expired link, an account just deleted, an invitation to a team
// that can't be read anymore, or a server that lets few emails in.
function getIntro(t, oauthRequest, isDeleted, isInvitation) {
	if (oauthRequest?.isExpired) return t("introExpired");
	if (oauthRequest) return t("introOAuth", { client: oauthRequest.client.name });
	if (isDeleted) return t("introDeleted", { days: DELETION_GRACE_DAYS });
	if (isInvitation) return t("introInvited");
	if (!isCloud()) return t("introAllowlist");
	return null;
}
