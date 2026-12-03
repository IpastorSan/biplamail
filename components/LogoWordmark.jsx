import Link from "next/link";
import LogoBiplamail from "@/components/LogoBiplamail";
import { cn } from "@/lib/utils";

export default function LogoWordmark({ href, className, children }) {
	const Wordmark = href ? Link : "span";

	return (
		<Wordmark href={href} className={cn("flex items-center gap-2", className)}>
			<LogoBiplamail />
			<span className="font-heading text-[19px] font-extrabold tracking-tight lowercase">Biplamail</span>
			{children}
		</Wordmark>
	);
}
