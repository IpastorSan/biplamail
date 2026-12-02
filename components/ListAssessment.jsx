import { ASSESSMENT } from "@/lib/account-assessment-rules";
import { formatRelative } from "@/lib/format";

const VERDICTS = { probation: "Probation", review: "A person decides", reject: "Reject" };
const SOURCES = { rules: "hard rules", ai: "AI", fallback: "no AI answer" };
const TRIGGERS = { reimport: " · after a later import" };

// The automatic assessment's last run on an account (lib/account-assessment.js), for the review queue and the account
// list: its verdict, what decided it, the AI's risk score and its reasons.
export default function ListAssessment({ assessment }) {
	if (!assessment?.status) return null;
	if (assessment.status === "running") return <p className="text-xs text-muted-foreground">Assessing…</p>;
	const score = Number.isFinite(assessment.score) ? ` · risk ${assessment.score}/100` : "";
	return (
		<div className="flex flex-col gap-0.5 text-xs" title={`Probation at risk ${ASSESSMENT.probationMaxScore} or under, rejection at ${ASSESSMENT.rejectMinScore} or over`}>
			<p className="font-medium text-foreground/80">
				Assessment: {VERDICTS[assessment.verdict] ?? assessment.verdict}
				<span className="font-normal text-muted-foreground">
					{` · ${SOURCES[assessment.source] ?? assessment.source}${score}${TRIGGERS[assessment.trigger] ?? ""}${assessment.at ? ` · ${formatRelative(assessment.at)}` : ""}`}
				</span>
			</p>
			{assessment.reasons?.length > 0 && (
				<ul className="list-disc pl-4 text-muted-foreground">
					{assessment.reasons.map((reason) => (
						<li key={reason}>{reason}</li>
					))}
				</ul>
			)}
		</div>
	);
}
