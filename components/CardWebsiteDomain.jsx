"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { checkWebsiteDomain, removeWebsiteDomain, setWebsiteDomain } from "@/app/(app)/newsletters/actions";
import ImageFavicon from "@/components/ImageFavicon";
import LinkHelp from "@/components/LinkHelp";
import ListDnsSteps from "@/components/ListDnsSteps";
import TextStatus from "@/components/TextStatus";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useLocale, useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";
import { usePaywall } from "@/lib/use-paywall";

// Where the Website page's other cards send people to add or finish the domain (components/FormNewsletter.jsx).
export const OWN_DOMAIN_ID = "own-domain";

// The newsletter's own domain for its website, inside the Website settings form: its field and buttons act on their
// own and never send the form. setup: lib/website-domain-rules.js getWebsiteDomainSetup, null without a domain.
// sharedAddress: where the website goes back to without one.
export default function CardWebsiteDomain({ newsletterId, setup, sharedAddress, stagger }) {
	const t = useT("newsletters.cardWebsiteDomain");
	const locale = useLocale();
	const paywall = usePaywall();
	const [hostInput, setHostInput] = useState("");
	const [isPending, startPending] = useTransition();

	function add() {
		if (paywall && !paywall.hasPlan) return paywall.open("websiteDomain");
		const host = hostInput.trim();
		if (!host) return;
		startPending(async () => {
			const result = await setWebsiteDomain(newsletterId, host);
			if (result?.error) return void toast.error(result.error);
			setHostInput("");
			if (result.live) toast.success(t("live"));
			else toast.message(t("addRecords"));
		});
	}

	function check() {
		if (paywall && !paywall.hasPlan) return paywall.open("websiteDomain");
		startPending(async () => {
			const result = await checkWebsiteDomain(newsletterId);
			if (result?.error) return void toast.error(result.error);
			if (result.live && result.pointed) toast.success(t("isLive", { host: setup.host }));
			else if (result.live) toast.error(t("notPointing", { host: setup.host }));
			else toast.message(t("notYet"));
		});
	}

	if (!setup) {
		return (
			<section id={OWN_DOMAIN_ID} style={{ "--stagger": stagger }} className="scroll-mt-24 rounded-xl bg-card shadow-border animate-enter">
				<h2 className="flex h-12 items-center px-4 text-sm font-medium">{t("title")}</h2>
				<div className="flex flex-col gap-3 border-t border-border/60 px-4 py-3">
					<p className="text-sm text-pretty text-muted-foreground">
						{t("intro")}{" "}
						<LinkHelp article="website" section="own-domain" />
					</p>
					<div className="flex flex-col gap-2 sm:flex-row">
						<Input
							value={hostInput}
							aria-label={t("subdomainLabel")}
							placeholder={t("subdomainPlaceholder")}
							inputMode="url"
							autoComplete="off"
							autoCapitalize="none"
							spellCheck={false}
							className="font-mono sm:flex-1"
							onChange={(event) => setHostInput(event.target.value)}
							onKeyDown={(event) => {
								if (event.key !== "Enter") return;
								event.preventDefault();
								add();
							}}
						/>
						<Button type="button" onClick={add} disabled={isPending} className="sm:min-w-32">
							{isPending ? <Loader2 className="animate-spin" /> : <Plus data-icon="inline-start" />}
							{t("addDomain")}
						</Button>
					</div>
				</div>
			</section>
		);
	}

	const translateStatus = (status) => {
		const key = STATUS_KEYS[status.label];
		return key ? { ...status, label: t(`status.${key}`) } : status;
	};
	const steps = setup.steps.map((step) => ({
		...step,
		title: t(`steps.${step.key}.title`),
		description: t(`steps.${step.key}.${step.key === "cname" && setup.isLive ? "descriptionLive" : "description"}`, { host: setup.host, zone: setup.zone }),
		status: translateStatus(step.status),
	}));
	return (
		<section
			id={OWN_DOMAIN_ID}
			style={{ "--stagger": stagger }}
			className="scroll-mt-24 overflow-hidden rounded-xl bg-card shadow-border animate-enter"
		>
			<div className="flex flex-wrap items-center justify-between gap-3 p-4">
				<div className="flex min-w-0 items-center gap-3">
					<div className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
						<ImageFavicon domain={setup.zone} size={20} />
					</div>
					<div className="min-w-0">
						<p className="truncate font-medium">{setup.host}</p>
						<TextStatus {...translateStatus(setup.status)} className="text-xs" />
					</div>
				</div>
				<div className="flex items-center gap-1">
					<Button type="button" variant="outline" size="sm" onClick={check} disabled={isPending}>
						{isPending ? <Loader2 className="animate-spin" /> : <RefreshCw data-icon="inline-start" />}
						{t("checkNow")}
					</Button>
					<DialogRemove newsletterId={newsletterId} host={setup.host} isLive={setup.isLive} sharedAddress={sharedAddress} />
				</div>
			</div>
			{!setup.isLive && (
				<p className="border-t border-border/60 bg-muted/40 px-4 py-3 text-sm text-pretty text-muted-foreground">
					{t("recordsHint")}{" "}
					<LinkHelp article="website" section="own-domain" />
				</p>
			)}
			<ListDnsSteps steps={steps} locale={locale} />
		</section>
	);
}

function DialogRemove({ newsletterId, host, isLive, sharedAddress }) {
	const t = useT("newsletters.cardWebsiteDomain");
	const tCommon = useT("common");
	const [isOpen, setIsOpen] = useState(false);
	const [isRemoving, startRemoving] = useTransition();

	function remove() {
		startRemoving(async () => {
			const result = await removeWebsiteDomain(newsletterId);
			if (result?.error) return void toast.error(result.error);
			setIsOpen(false);
			toast.success(t("removed", { host }));
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger asChild>
				<Button type="button" variant="ghost" size="icon-sm" aria-label={t("removeLabel", { host })} className="text-muted-foreground hover:text-foreground">
					<Trash2 />
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>{t("removeTitle", { host })}</DialogTitle>
					<DialogDescription>
						{isLive ? t("removeLive", { sharedAddress, host }) : t("removeLater")}
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button type="button" variant="outline">
							{tCommon("cancel")}
						</Button>
					</DialogClose>
					<Button type="button" variant="destructive" onClick={remove} disabled={isRemoving} className="min-w-20">
						{isRemoving ? <Loader2 className="animate-spin" /> : tCommon("remove")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// lib/website-domain-rules.js's statuses, which the API keeps in English.
const STATUS_KEYS = {
	Found: "found",
	"Waiting for DNS": "waiting",
	"Not found": "notFound",
	Live: "live",
	"Not pointing at Biplamail": "notPointing",
};
