"use client";

import { useState } from "react";
import FormReview from "@/components/FormReview";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

// An account in the review queue's decisions (components/TableReviewQueue.jsx), each asking for a reason in a dialog.
export default function ButtonsReview({ accountId, email, probation }) {
	const [state, setState] = useState(null);

	return (
		<div className="flex justify-end gap-1.5">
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
