"use client";

import { useTransition } from "react";
import { Loader2, Pin, PinOff } from "lucide-react";
import { toggleArchivePin } from "@/app/(app)/campaigns/actions";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { toast } from "@/lib/toast";
import { useToastError } from "@/lib/use-toast-error";

// Pins an issue's page to the top of its newsletter's website, or unpins it, at once.
export default function ButtonPinPage({ id, isPinned, size = "sm", className }) {
	const [isPending, startTransition] = useTransition();
	const toastError = useToastError();
	const t = useT("shell.buttonPinPage");
	const Icon = isPending ? Loader2 : isPinned ? PinOff : Pin;

	function toggle() {
		startTransition(async () => {
			const result = await toggleArchivePin(id);
			if (result?.error) return void toastError(result);
			toast.success(isPinned ? t("unpinned") : t("pinned"));
		});
	}

	return (
		<Button type="button" variant="outline" size={size} onClick={toggle} disabled={isPending} className={className}>
			<Icon data-icon="inline-start" className={isPending ? "animate-spin" : undefined} />
			{isPinned ? t("unpin") : t("pin")}
		</Button>
	);
}
