"use client";

import { useSubscribe } from "@/components/ProviderSubscribe";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

export default function ButtonSubscribe() {
	const { open } = useSubscribe();
	const t = useT("reader.subscribe");

	return (
		<Button size="sm" onClick={() => open()} className="h-8 px-3">
			{t("button")}
		</Button>
	);
}
