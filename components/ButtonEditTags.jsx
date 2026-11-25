"use client";

import { useState } from "react";
import { Tag } from "lucide-react";
import DialogContactTags from "@/components/DialogContactTags";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

// Opens the contact's tags. contact: what DialogContactTags edits.
export default function ButtonEditTags({ contact, variant = "outline", size = "default", children }) {
	const [isOpen, setIsOpen] = useState(false);
	const t = useT("contacts.buttonEditTags");

	return (
		<>
			<Button variant={variant} size={size} onClick={() => setIsOpen(true)}>
				<Tag data-icon="inline-start" />
				{children ?? t("label")}
			</Button>
			<DialogContactTags contact={contact} isOpen={isOpen} onOpenChange={setIsOpen} />
		</>
	);
}
