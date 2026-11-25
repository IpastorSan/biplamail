"use client";

import AvatarUser from "@/components/AvatarUser";
import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

// An issue's own author on its page (lib/authors.js findWebAuthor): "By <name>", after their photo when they have one,
// in the page's language (the website's newsletter's). Their address is never on the page.
export default function BylineAuthor({ author, className }) {
	const t = useT("reader");

	return (
		<span className={cn("flex min-w-0 items-center gap-2", className)}>
			{author.imageUrl && <AvatarUser name={author.name} image={author.imageUrl} size={24} />}
			<span className="truncate">
				{t.rich("byline", { name: author.name, author: (chunks) => <span className="font-medium text-foreground">{chunks}</span> })}
			</span>
		</span>
	);
}
