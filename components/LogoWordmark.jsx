import Link from "next/link";
import LogoMailfast from "@/components/LogoMailfast";
import { cn } from "@/lib/utils";

export default function LogoWordmark({ href, className, children }) {
	const Wordmark = href ? Link : "span";

	return (
		<Wordmark href={href} className={cn("flex items-center gap-2", className)}>
			<LogoMailfast />
			<span className="font-heading text-[19px] font-extrabold tracking-tight lowercase">Mailfast</span>
			{children}
		</Wordmark>
	);
}
