"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, CircleHelp, CreditCard, Languages, LogOut, UserRound } from "lucide-react";
import { setLocale } from "@/app/actions/locale";
import { signOut } from "@/app/signin/actions";
import AvatarUser from "@/components/AvatarUser";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale, useT } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";
import { askToSignOut } from "@/lib/sign-out";
import { cn } from "@/lib/utils";

// The bottom of the sidebar and of the mobile menu: who's signed in and whether the account sends, with what
// concerns the whole account rather than one newsletter. status: getSendingStatus (lib/account-state.js). items: the
// MenuItems site extension's, under Billing.
export default function MenuUser({ name, email, image, gravatarHash, status, hasBilling, items = null }) {
	const [isSigningOut, startSigningOut] = useTransition();
	const t = useT("shell");
	const locale = useLocale();
	const router = useRouter();
	const displayName = name?.trim() || email;

	function signOutAfterAsking() {
		if (askToSignOut()) startSigningOut(() => signOut());
	}

	async function switchLocale(next) {
		if (await setLocale(next)) router.refresh();
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					type="button"
					className="flex w-full items-center gap-2.5 overflow-hidden rounded-lg p-1.5 text-left outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-muted"
				>
					<AvatarUser name={name} email={email} image={image} gravatarHash={gravatarHash} size={32} />
					<span className="flex min-w-0 flex-1 flex-col gap-0.5 sidebar-label">
						<span className="truncate text-sm leading-5 font-medium">{displayName}</span>
						<span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
							<span className={cn("size-1.5 shrink-0 rounded-full", TONES[status.tone])} />
							<span className="truncate">{status.label}</span>
						</span>
					</span>
					<ChevronsUpDown className="size-4 shrink-0 text-muted-foreground sidebar-label" />
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="start" sideOffset={6} className="min-w-56">
				<DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5 font-normal">
					{name?.trim() && <span className="truncate text-sm font-medium text-foreground">{name}</span>}
					<span className="truncate text-xs text-muted-foreground">{email}</span>
					{status.hint && <span className="mt-1 text-xs text-pretty text-muted-foreground">{status.hint}</span>}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<Link href="/account">
						<UserRound />
						{t("menuUser.account")}
					</Link>
				</DropdownMenuItem>
				{hasBilling && (
					<DropdownMenuItem asChild>
						<Link href="/billing">
							<CreditCard />
							{t("menuUser.billing")}
						</Link>
					</DropdownMenuItem>
				)}
				{items}
				<DropdownMenuItem asChild>
					<a href="/help" target="_blank" rel="noopener">
						<CircleHelp />
						{t("menuUser.help")}
					</a>
				</DropdownMenuItem>
				<DropdownMenuSub>
					<DropdownMenuSubTrigger>
						<Languages />
						{t("menuUser.language")}
					</DropdownMenuSubTrigger>
					<DropdownMenuSubContent>
						<DropdownMenuRadioGroup value={locale} onValueChange={switchLocale}>
							{LOCALES.map((option) => (
								<DropdownMenuRadioItem key={option} value={option} lang={option}>
									{t(`locales.${option}`)}
								</DropdownMenuRadioItem>
							))}
						</DropdownMenuRadioGroup>
					</DropdownMenuSubContent>
				</DropdownMenuSub>
				<DropdownMenuSeparator />
				<DropdownMenuItem disabled={isSigningOut} onSelect={signOutAfterAsking}>
					<LogOut />
					{t("menuUser.signOut")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const TONES = {
	green: "bg-emerald-500",
	amber: "bg-amber-500",
	red: "bg-red-500",
	gray: "bg-muted-foreground/50",
};
