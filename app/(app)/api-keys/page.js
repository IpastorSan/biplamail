import Link from "next/link";
import { ArrowUpRight, KeyRound } from "lucide-react";
import { revokeApiKey } from "@/app/(app)/api-keys/actions";
import BadgeStatus from "@/components/BadgeStatus";
import ButtonRevoke from "@/components/ButtonRevoke";
import DialogCreateApiKey from "@/components/DialogCreateApiKey";
import GatePlan from "@/components/GatePlan";
import HeaderPage from "@/components/HeaderPage";
import IconBrand, { AGENTS } from "@/components/IconBrand";
import StateEmpty from "@/components/StateEmpty";
import TableConnectedApps from "@/components/TableConnectedApps";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { getKeyLevel, listApiKeys } from "@/lib/api-keys";
import { getAppUrl } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { getMcpClients, getMcpConnectors, getMcpUrl } from "@/lib/docs/mcp-clients";
import { createLocaleFormat, createT } from "@/lib/i18n/locale";
import { getLocale, getT } from "@/lib/i18n/server";
import { listConnectedApps } from "@/lib/oauth";
import { requireRole } from "@/lib/selected-newsletter";
import { OWNER_ROLE } from "@/lib/team-rules";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
	const t = await getT("settings.apiKeys");
	return { title: t("title") };
}

export default async function ApiKeysPage() {
	const { account } = await requireRole(OWNER_ROLE);
	await connectDb();
	const [apiKeys, connectedApps] = await Promise.all([listApiKeys(account), listConnectedApps(account)]);
	const appUrl = getAppUrl();
	const locale = await getLocale();
	const t = createT(locale, "settings.apiKeys");
	const { formatDate, formatRelative } = createLocaleFormat(locale);

	return (
		<>
			<HeaderPage title={t("title")}>
				<Button asChild variant="outline">
					<Link href="/docs">
						{t("docs")}
						<ArrowUpRight data-icon="inline-end" className="opacity-60" />
					</Link>
				</Button>
				<GatePlan reason="apiKey">
					<DialogCreateApiKey />
				</GatePlan>
			</HeaderPage>

			<div className="flex flex-col gap-8">
				{apiKeys.length === 0 ? (
					<StateEmpty icon={KeyRound} title={t("empty")} />
				) : (
					<div className="overflow-hidden rounded-xl shadow-border animate-enter">
						<Table>
							<TableHeader>
								<TableRow className="hover:bg-transparent">
									<TableHead className="pl-4">{t("name")}</TableHead>
									<TableHead>{t("key")}</TableHead>
									<TableHead className="hidden md:table-cell">{t("access")}</TableHead>
									<TableHead className="hidden sm:table-cell">{t("created")}</TableHead>
									<TableHead className="hidden sm:table-cell">{t("lastUsed")}</TableHead>
									<TableHead className="w-24 pr-2" />
								</TableRow>
							</TableHeader>
							<TableBody>
								{apiKeys.map((apiKey) => (
									<TableRow key={apiKey._id.toString()}>
										<TableCell className="py-2.5 pl-4 font-medium">{apiKey.name}</TableCell>
										<TableCell className="font-mono text-xs text-muted-foreground">{apiKey.prefix}</TableCell>
										<TableCell className="hidden text-muted-foreground md:table-cell">
											{t(`levels.${getKeyLevel(apiKey)}`)}
										</TableCell>
										<TableCell className="hidden text-muted-foreground sm:table-cell">
											{formatDate(apiKey.createdAt)}
										</TableCell>
										<TableCell className="hidden text-muted-foreground sm:table-cell">
											{apiKey.lastUsedAt ? formatRelative(apiKey.lastUsedAt) : t("never")}
										</TableCell>
										<TableCell className="pr-2 text-right">
											{apiKey.revokedAt ? (
												<BadgeStatus status="revoked" />
											) : (
												<ButtonRevoke
													id={apiKey._id.toString()}
													revoke={revokeApiKey}
													confirmMessage={t("revokeConfirm", { name: apiKey.name })}
													successMessage={t("revoked")}
												/>
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				)}

				<section style={{ "--stagger": 1 }} className="flex flex-col gap-3 animate-enter">
					<h2 className="text-sm font-medium text-muted-foreground">{t("connectedApps")}</h2>
					<TableConnectedApps apps={connectedApps} mcpUrl={getMcpUrl(appUrl)} locale={locale} />
				</section>

				<CardAgents agents={getAgentLinks(appUrl)} t={t} />
			</div>
		</>
	);
}

function CardAgents({ agents, t }) {
	return (
		<section style={{ "--stagger": 2 }} className="@container rounded-xl bg-card p-4 shadow-border animate-enter sm:p-5">
			<div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
				<div className="max-w-lg">
					<h2 className="font-semibold tracking-tight">{t("agents.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">{t("agents.text")}</p>
				</div>
				<Link
					href="/docs/api"
					target="_blank"
					rel="noopener noreferrer"
					className="relative -my-1 inline-flex items-center gap-1 py-1 text-sm text-muted-foreground transition-colors duration-150 after:absolute after:-inset-x-2 after:-inset-y-2 hover:text-foreground"
				>
					{t("agents.reference")}
					<ArrowUpRight className="size-3.5" />
				</Link>
			</div>
			<ul className={cn("mt-5 grid grid-cols-2 gap-2", agents.length > 4 ? "@lg:grid-cols-3" : "@lg:grid-cols-4")}>
				{agents.map(({ id, name, href }) => (
					<li key={id}>
						<Link
							href={href}
							target="_blank"
							rel="noopener noreferrer"
							className="group flex flex-col gap-3 rounded-2xl p-2.5 shadow-border transition-[box-shadow,background-color,scale] duration-150 ease-out hover:bg-muted/40 hover:shadow-border-hover active:scale-[0.96]"
						>
							<span className="flex items-start justify-between">
								<IconBrand brand={id} className="size-8" />
								<ArrowUpRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100" />
							</span>
							<span className="px-0.5 text-sm font-medium">{name}</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

// Each agent's section of the MCP page, or the page itself for an agent it doesn't cover yet.
function getAgentLinks(appUrl) {
	const documented = new Set([...getMcpConnectors(appUrl), ...getMcpClients(appUrl)].map(({ id }) => id));
	return AGENTS.map(({ id, name }) => ({ id, name, href: documented.has(id) ? `/docs/mcp#${id}` : "/docs/mcp" }));
}
