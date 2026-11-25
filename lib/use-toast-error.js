import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { ERROR_CODES, isPlanLimitCode } from "@/lib/account-state";
import { useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";
import { usePaywall } from "@/lib/use-paywall";

// Plan errors come with a way out: no plan opens the paywall, a plan limit links to billing.
export function useToastError() {
	const router = useRouter();
	const paywall = usePaywall();
	const t = useT("errors");
	return useCallback(
		(result) => {
			if (result?.code === ERROR_CODES.subscriptionRequired && paywall) return paywall.open();
			if (!isPlanLimitCode(result?.code)) return toast.error(result.error);
			return toast.error(result.error, { action: { label: t("upgrade"), onClick: () => router.push("/billing") } });
		},
		[router, paywall, t]
	);
}
