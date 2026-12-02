"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { decideReviewAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_REVIEW_REASON_LENGTH } from "@/lib/account-review-rules";
import { formatNumber } from "@/lib/format";
import { toast } from "@/lib/toast";

const DECISIONS = {
	approved: {
		title: "Approve account?",
		description: "can send campaigns up to its plan's limits. Its owner gets an email.",
		button: "Approve",
		done: "Account approved",
	},
	probation: {
		title: "Put on probation?",
		description: "can send campaigns, up to a number of emails a day. Its owner gets an email.",
		button: "Put on probation",
		done: "Account on probation",
	},
	rejected: {
		title: "Reject account?",
		description: "is blocked and sends nothing. Its owner gets an email with the reason.",
		button: "Reject",
		done: "Account rejected",
	},
};

// An admin's decision in the account review (lib/account-review.js), inside a Dialog. dailyLimit: the account's own
// probation number, if it has one. probation: PROBATION's defaults (lib/config.js).
export default function FormReview({ accountId, email, state, dailyLimit = null, probation, onDone }) {
	const decision = DECISIONS[state];
	const [reason, setReason] = useState("");
	const [limit, setLimit] = useState(dailyLimit === null ? "" : String(dailyLimit));
	const [isPending, startTransition] = useTransition();
	const isRejecting = state === "rejected";

	function decide(event) {
		event.preventDefault();
		startTransition(async () => {
			const result = await decideReviewAction(accountId, { state, reason, ...(state === "probation" && { dailyLimit: limit }) });
			if (result?.error) return toast.error(result.error);
			toast.success(decision.done);
			onDone();
		});
	}

	return (
		<form onSubmit={decide} className="flex flex-col gap-4">
			<DialogHeader>
				<DialogTitle>{decision.title}</DialogTitle>
				<DialogDescription>
					{email ?? "This account"} {decision.description}
				</DialogDescription>
			</DialogHeader>
			{state === "probation" && (
				<div className="flex flex-col gap-1.5">
					<Label htmlFor={`review-limit-${accountId}`}>Campaign emails in {probation.windowHours} hours</Label>
					<Input
						id={`review-limit-${accountId}`}
						inputMode="numeric"
						value={limit}
						onChange={(event) => setLimit(event.target.value)}
						placeholder={`${formatNumber(probation.dailyRecipients)} (default)`}
						className="tabular-nums"
					/>
					<p className="text-xs text-muted-foreground">Empty, it grows with healthy sends; a number stays until your next decision.</p>
				</div>
			)}
			<Input
				value={reason}
				onChange={(event) => setReason(event.target.value)}
				placeholder={isRejecting ? "Reason, shown to them" : "Note, for the admins"}
				aria-label={isRejecting ? "Reason" : "Note"}
				maxLength={MAX_REVIEW_REASON_LENGTH}
				required={isRejecting}
			/>
			<DialogFooter>
				<DialogClose asChild>
					<Button variant="outline">Cancel</Button>
				</DialogClose>
				<Button type="submit" variant={isRejecting ? "destructive" : "default"} disabled={isPending} className="min-w-24">
					{isPending ? <Loader2 className="animate-spin" /> : decision.button}
				</Button>
			</DialogFooter>
		</form>
	);
}
