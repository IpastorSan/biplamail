"use server";

import { redirect } from "next/navigation";
import { restoreAccount } from "@/lib/account-deletion";
import { isDeletionPending } from "@/lib/account-state";
import { getCurrentAccount } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";

export async function restoreDeletedAccount() {
	const current = await getCurrentAccount();
	if (!current) redirect("/signin");
	if (isDeletionPending(current.account) && !(await restoreAccount(current.account))) {
		return { error: (await getT("auth.restore"))("cantRestore") };
	}
	redirect("/");
}
