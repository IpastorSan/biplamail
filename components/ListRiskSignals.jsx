import TextEmpty from "@/components/TextEmpty";
import { getImportShares, getRiskFlags, readRiskSignals } from "@/lib/account-risk-rules";
import { formatNumber, formatPercent } from "@/lib/format";

const FLAG_LABELS = {
	signupThrowaway: "Throwaway sign-up",
	signupTypo: "Misspelled sign-up",
	signupNewDomain: "New sign-up domain",
	leadFileName: "Lead file",
	trapAddresses: "Spam traps",
	roleAddresses: "Role addresses",
	throwawayAddresses: "Throwaway addresses",
	misspelledAddresses: "Misspelled addresses",
	noMailAddresses: "Domains without mail",
	spamDomainAddresses: "Spam domains",
	invalidRows: "Invalid rows",
	mostlyCompanies: "Mostly companies",
	oneDomain: "One domain",
	bigFirstDay: "Big first day",
	noLinks: "No links",
	linkDown: "Link down",
	randomSlug: "Random slug",
	firstSendPaused: "First send paused",
	firstSendBlocked: "First send blocked",
};

const DOMAIN_KINDS = { mailbox: "mailbox provider", company: "company domain", disposable: "throwaway domain", spam: "spam domain" };

function describeSignup(signup) {
	const age = signup.domainAgeDays === null || signup.domainAgeDays === undefined ? "" : `, ${formatNumber(signup.domainAgeDays)} days old`;
	return `${DOMAIN_KINDS[signup.emailDomain] ?? signup.emailDomain}${age}`;
}

function describeImports(imports) {
	const shares = getImportShares(imports);
	const parts = [
		`${formatNumber(imports.count ?? 0)} ${imports.count === 1 ? "import" : "imports"} · ${formatNumber(imports.addresses ?? 0)} addresses`,
		`companies ${formatPercent(shares.company)}`,
		`role ${formatPercent(shares.role)}`,
		`throwaway ${formatPercent(shares.disposable)}`,
		`no mail ${formatPercent(shares.noMail)}`,
		...(imports.spamDomain ? [`spam domains ${formatPercent(shares.spamDomain)}`] : []),
		...(imports.trap ? [`traps ${formatNumber(imports.trap)}`] : []),
		...(imports.maxDomainShare ? [`one domain ${formatPercent(imports.maxDomainShare)}`] : []),
		...(imports.rowsFirstDay ? [`first day ${formatNumber(imports.rowsFirstDay)} rows`] : []),
	];
	return parts.join(" · ");
}

function describeLinks(links) {
	if (!links?.count) return "none";
	const check = links.check ? ` · ${links.check}${links.status ? ` (${links.status})` : ""}` : "";
	return `${links.platforms.join(", ")}${check}`;
}

function describeFirstSend({ sent, bounced, complained, refused, outcome }) {
	const rate = (count) => formatPercent(sent > 0 ? count / sent : 0);
	return `${formatNumber(sent)} sent · bounces ${rate(bounced)} · complaints ${rate(complained)} · refusals ${rate(refused)} · ${outcome}`;
}

// What the account review collected about an account (lib/account-risk-rules.js), for the review queue: the signals past
// their thresholds first, then what each step found.
export default function ListRiskSignals({ account }) {
	const signals = readRiskSignals(account);
	if (!signals) return <TextEmpty />;
	const { signup, profile, imports, firstSend } = signals;
	const flags = getRiskFlags(signals);
	const rows = [
		signup && ["Sign-up", describeSignup(signup)],
		profile && ["Links", describeLinks(profile.links)],
		imports?.fileLabels?.length > 0 && ["Files", imports.fileLabels.join(", ")],
		imports && ["Imports", describeImports(imports)],
		firstSend && ["First send", describeFirstSend(firstSend)],
	].filter(Boolean);

	return (
		<div className="flex flex-col gap-1.5 text-xs">
			{flags.length > 0 && (
				<ul className="flex flex-wrap gap-1" aria-label="Risks">
					{flags.map((flag) => (
						<li key={flag} className="rounded-full bg-destructive/10 px-2 py-0.5 font-medium whitespace-nowrap text-destructive">
							{FLAG_LABELS[flag] ?? flag}
						</li>
					))}
				</ul>
			)}
			<dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-muted-foreground">
				{rows.map(([label, value]) => (
					<div key={label} className="contents">
						<dt className="font-medium text-foreground/80">{label}</dt>
						<dd className="min-w-0 break-words">{value}</dd>
					</div>
				))}
			</dl>
		</div>
	);
}
