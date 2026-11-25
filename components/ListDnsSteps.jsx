import TableDnsRecords from "@/components/TableDnsRecords";
import TextStatus from "@/components/TextStatus";
import { createT } from "@/lib/i18n/locale";

// DNS setup steps (lib/domain-records.js, lib/website-domain-rules.js), each with its status and records, then the full
// name of one for DNS providers that ask for it, and Cloudflare's proxy, which hides where a CNAME points. Steps come
// in words already; locale: the page's, for the notes under them (pages call this as a function, so it reads no context).
export default function ListDnsSteps({ steps, locale }) {
	const t = createT(locale, "settings.listDnsSteps");
	const records = steps.flatMap((step) => step.records);
	const fullNameExample = records.find(({ host, name }) => host !== name)?.name;
	const hasCname = records.some(({ type }) => type === "CNAME");
	return (
		<>
			<ol className="divide-y divide-border/60 border-t border-border/60">
				{steps.map((step) => (
					<li key={step.key} className="flex flex-col gap-3 px-4 py-4">
						<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
							<div className="min-w-0 max-w-xl">
								<p className="text-sm font-medium">{step.title}</p>
								<p className="text-xs text-pretty text-muted-foreground">{step.description}</p>
							</div>
							<TextStatus {...step.status} className="text-xs" />
						</div>
						{step.records.length > 0 && <TableDnsRecords records={step.records} locale={locale} />}
					</li>
				))}
			</ol>
			{(fullNameExample || hasCname) && (
				<div className="flex flex-col gap-1 border-t border-border/60 px-4 py-3 text-xs text-pretty text-muted-foreground">
					{fullNameExample && (
						<p>
							{t.rich("fullName", { name: () => <span className="font-mono wrap-anywhere">{fullNameExample}</span> })}
						</p>
					)}
					{hasCname && <p>{t("cloudflare")}</p>}
				</div>
			)}
		</>
	);
}
