"use client";

import { Globe } from "lucide-react";
import ImageFavicon from "@/components/ImageFavicon";
import LinkHelp from "@/components/LinkHelp";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFormat, useT } from "@/lib/i18n/client";

// The clicked links' table (components/TableCampaignLinks.jsx), in the page's language. links: each { key, url, shownUrl,
// host, label, clickers, clicks }, host only for a web link. total: the contacts who clicked any. countedSince: when
// clicks started being counted, for a report that misses earlier ones.
export default function TableCampaignLinksBody({ links, total, countedSince }) {
	const t = useT("editor.tableCampaignLinks");
	const format = useFormat();

	return (
		<div className="flex flex-col gap-2">
			<div className="overflow-hidden rounded-xl shadow-border">
				<Table className="table-fixed">
					<TableHeader>
						<TableRow className="hover:bg-transparent">
							<TableHead className="w-full pl-4">{t("link")}</TableHead>
							<TableHead className="w-20 text-right sm:w-24">{t("contacts")}</TableHead>
							<TableHead className="hidden w-20 text-right sm:table-cell">{t("clicks")}</TableHead>
							<TableHead className="w-16 pr-4 text-right sm:w-28">{t("share")}</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{links.map((link) => (
							<RowLink key={link.key} link={link} total={total} format={format} />
						))}
					</TableBody>
				</Table>
			</div>
			{countedSince && (
				<p className="px-1 text-xs text-muted-foreground">
					{t("countedSince", { date: format.formatDate(countedSince) })} <LinkHelp article="sending" section="report" />
				</p>
			)}
		</div>
	);
}

function RowLink({ link, total, format: { formatNumber, formatRate } }) {
	const share = total ? Math.min(link.clickers / total, 1) : 0;
	const urlClassName = link.label ? "truncate text-xs text-muted-foreground" : "truncate";

	return (
		<TableRow className="tabular-nums">
			<TableCell className="max-w-0 pl-4">
				<span className="flex min-w-0 items-center gap-2.5">
					{link.host ? <ImageFavicon domain={link.host} size={16} /> : <Globe className="size-4 shrink-0 text-muted-foreground" />}
					<span className="flex min-w-0 flex-col">
						{link.label && <span className="truncate font-medium">{link.label}</span>}
						{/* Clicks only ever store web links; anything else stays text, never a link. */}
						{link.host ? (
							<a href={link.url} target="_blank" rel="noopener noreferrer nofollow" title={link.url} className={`${urlClassName} hover:underline`}>
								{link.shownUrl}
							</a>
						) : (
							<span title={link.url} className={urlClassName}>
								{link.shownUrl}
							</span>
						)}
					</span>
				</span>
			</TableCell>
			<TableCell className="text-right">{formatNumber(link.clickers)}</TableCell>
			<TableCell className="hidden text-right sm:table-cell">{formatNumber(link.clicks)}</TableCell>
			<TableCell className="pr-4">
				<span className="flex items-center justify-end gap-2.5">
					<span aria-hidden="true" className="hidden h-1 w-10 overflow-hidden rounded-full bg-muted sm:block">
						<span className="block h-full rounded-full bg-foreground/70" style={{ width: `${share * 100}%` }} />
					</span>
					<span className="w-11 text-right">{formatRate(link.clickers, total, 0) ?? "0%"}</span>
				</span>
			</TableCell>
		</TableRow>
	);
}
