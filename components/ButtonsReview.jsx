"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { rerunAssessmentAction } from "@/app/admin/actions";
import FormReview from "@/components/FormReview";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "@/lib/toast";

// An account in the review queue's decisions (components/TableReviewQueue.jsx), each asking for a reason in a dialog,
// and its automatic assessment again (lib/account-assessment.js).
export default function ButtonsReview({ accountId, email, probation }) {
	const [state, setState] = useState(null);
	const [isRerunning, startRerun] = useTransition();

	function rerun() {
		startRerun(async () => {
			const result = await rerunAssessmentAction(accountId);
			if (result?.error) return toast.error(result.error);
			toast.success("Review re-run: refresh in a moment for its verdict");
		});
	}

	return (
		<div className="flex flex-wrap justify-end gap-1.5">
			<Button size="sm" variant="ghost" onClick={rerun} disabled={isRerunning}>
				{isRerunning ? <Loader2 className="animate-spin" /> : "Re-run review"}
			</Button>
			<Button size="sm" onClick={() => setState("approved")}>
				Approve
			</Button>
			<Button size="sm" variant="outline" onClick={() => setState("probation")}>
				Probation
			</Button>
			<Button size="sm" variant="outline" className="text-destructive" onClick={() => setState("rejected")}>
				Reject
			</Button>
			<Dialog open={state !== null} onOpenChange={(isOpen) => !isOpen && setState(null)}>
				<DialogContent className="sm:max-w-sm">
					{state && <FormReview accountId={accountId} email={email} state={state} probation={probation} onDone={() => setState(null)} />}
				</DialogContent>
			</Dialog>
		</div>
	);
}
