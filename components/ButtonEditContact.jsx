"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import DialogContactDetails from "@/components/DialogContactDetails";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

// Opens the contact's fields: its first name and the account's fields. contact: what DialogContactDetails edits.
export default function ButtonEditContact({ contact, variant = "outline", size = "default", children }) {
	const [isOpen, setIsOpen] = useState(false);
	const t = useT("contacts.buttonEditContact");

	return (
		<>
			<Button variant={variant} size={size} onClick={() => setIsOpen(true)}>
				<Pencil data-icon="inline-start" />
				{children ?? t("label")}
			</Button>
			<DialogContactDetails contact={contact} isOpen={isOpen} onOpenChange={setIsOpen} />
		</>
	);
}
