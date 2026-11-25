"use client";

import { FileQuestion } from "lucide-react";
import CardNotice from "@/components/CardNotice";
import { useT } from "@/lib/i18n/client";

// A missing issue or author on a newsletter's website, inside its header and footer and in its language (the layout's).
// Without it Next.js answers with an empty document: this folder's layout is a root layout.
export default function ArchiveNotFound() {
	const t = useT("reader.notFound");
	return (
		<div className="flex justify-center px-5 py-24">
			<title>{t("title")}</title>
			<CardNotice icon={FileQuestion} title={t("title")}>
				{t("text")}
			</CardNotice>
		</div>
	);
}
