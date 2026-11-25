"use client";

import { useMemo, useState } from "react";
import SliderPricing from "@/components/SliderPricing";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n/client";
import { PaywallContext } from "@/lib/use-paywall";

// The dashboard opens without a plan. What costs something (sending, imports, domains, API keys) opens this
// instead, with the plans as the pricing page shows them. pricing: lib/pricing.js, on the plan the list fits.
export default function ProviderPaywall({ hasPlan, pricing, children }) {
	const t = useT("shell.paywall");
	const [state, setState] = useState({ isOpen: false, reason: "default" });
	const value = useMemo(() => ({ hasPlan, open: (reason = "default") => setState({ isOpen: true, reason }) }), [hasPlan]);

	return (
		<PaywallContext value={value}>
			{children}
			{!hasPlan && (
				<Dialog open={state.isOpen} onOpenChange={(isOpen) => setState((current) => ({ ...current, isOpen }))}>
					<DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-5 sm:max-w-4xl sm:p-8">
						<DialogHeader className="gap-1.5 pr-8">
							<DialogTitle className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
								{t(`titles.${REASONS.includes(state.reason) ? state.reason : "default"}`)}
							</DialogTitle>
							<DialogDescription className="text-[15px] text-pretty">
								{t("description")}
							</DialogDescription>
						</DialogHeader>
						<SliderPricing {...pricing} />
					</DialogContent>
				</Dialog>
			)}
		</PaywallContext>
	);
}

// What opens it, each with its title in shell.paywall.titles.
const REASONS = ["default", "send", "schedule", "test", "import", "contact", "domain", "apiKey", "upload", "website", "websiteDomain", "team"];
