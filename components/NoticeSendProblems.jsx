import { useMemo } from "react";
import { CircleX } from "lucide-react";
import { translateMessage } from "@/lib/error-words";
import { useT } from "@/lib/i18n/client";
import { UNSUBSCRIBE_PLACEHOLDER } from "@/lib/render-email";
import { cn } from "@/lib/utils";

// What stops a send, each with its fix (lib/campaign-steps.js), in red: above the campaign editor's review and send
// steps, and in the send-more dialog.
export default function NoticeSendProblems({ problems, renderFix, className }) {
	return (
		<div role="status" className={cn("rounded-xl bg-red-500/10 px-4 py-1", className)}>
			<ListSendProblems problems={problems} renderFix={renderFix} />
		</div>
	);
}

// The same rows in the popover of the editor's button, when it's pressed.
export function ListSendProblems({ problems, renderFix, className }) {
	return (
		<ul className={className}>
			{problems.map((problem) => (
				<li key={problem.id} className="flex min-h-11 items-center gap-3 py-1.5">
					<CircleX aria-hidden="true" className="size-4 shrink-0 text-red-500" />
					<span className="min-w-0 flex-1 text-sm text-pretty tabular-nums">{problem.message}</span>
					{renderFix(problem)}
				</li>
			))}
		</ul>
	);
}

// The checks and send problems (lib/presend-checks.js, lib/campaign-steps.js, lib/schedule.js) keep their English for
// the API: their words here come from their id, or from their English for a fix or a schedule problem, or for a message
// the check builds from what's wrong, like a sender's (lib/error-words.js). emailsLeft: the count an emails-left problem
// is about.
export function useCheckWords() {
	const t = useT("compose.checks");
	const tErrors = useT("errors");
	return useMemo(() => {
		function fix(value) {
			if (!value) return value;
			const key = FIX_KEYS[value.label];
			return key ? { ...value, label: t(`fixes.${key}`) } : value;
		}

		function check(value, { emailsLeft } = {}) {
			const { id } = value;
			const translated = { ...value };
			if (value.label !== undefined && t.has(`labels.${id}`)) translated.label = t(`labels.${id}`);
			if (value.message && t.has(`messages.${id}`) && (id !== "emails-left" || emailsLeft !== undefined)) {
				translated.message = t(`messages.${id}`, { tag: UNSUBSCRIBE_PLACEHOLDER, count: emailsLeft ?? 0 });
			} else if (value.message) {
				translated.message = translateMessage(tErrors, value.message);
			}
			if (id === "time" && SCHEDULE_PROBLEMS[value.message]) translated.message = t(`time.${SCHEDULE_PROBLEMS[value.message]}`);
			if (id === "domain" && value.detail) translated.detail = t("sharedAddress");
			if (value.fix) {
				translated.fix = { ...fix(value.fix) };
				if (value.fix.hint && t.has(`hints.${id}`)) translated.fix.hint = t(`hints.${id}`);
			}
			return translated;
		}

		return { check, fix };
	}, [t, tErrors]);
}

const FIX_KEYS = {
	"Edit subject": "editSubject",
	"Add preview text": "addPreviewText",
	"Edit preview text": "editPreviewText",
	"Choose an author": "chooseAuthor",
	"Edit content": "editContent",
	"Edit HTML": "editHtml",
	"Add a postal address": "addPostalAddress",
	"Open sender settings": "openSenderSettings",
	"Send a test": "sendTest",
	"See plans": "seePlans",
	"Open website settings": "openWebsiteSettings",
};
const SCHEDULE_PROBLEMS = {
	"Pick a date and time": "pickDateTime",
	"Pick a time in the future": "future",
	"Pick a time within a year": "withinYear",
};
