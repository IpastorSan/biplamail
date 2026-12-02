import ButtonsReview from "@/components/ButtonsReview";
import ListAssessment from "@/components/ListAssessment";
import ListRiskSignals from "@/components/ListRiskSignals";
import TextEmpty from "@/components/TextEmpty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PROBATION } from "@/lib/config";
import { formatDate, formatNumber } from "@/lib/format";
import { getAccountPlan } from "@/lib/plans";

// The accounts waiting for the account review (lib/account-review.js listReviewQueue), oldest first: what they told
// /welcome, their newsletters, the automatic assessment's last verdict and the review's signals (lib/account-risk-rules.js),
// to decide on.
export default function TableReviewQueue({ accounts }) {
	return (
		<div className="overflow-hidden rounded-xl bg-card shadow-border">
			<Table>
				<TableHeader>
					<TableRow className="hover:bg-transparent">
						<TableHead className="pl-4">Owner</TableHead>
						<TableHead className="hidden md:table-cell">Newsletters</TableHead>
						<TableHead className="hidden lg:table-cell">List</TableHead>
						<TableHead className="hidden md:table-cell">Signals</TableHead>
						<TableHead className="hidden text-right sm:table-cell">Subscribers</TableHead>
						<TableHead className="hidden text-right sm:table-cell">Waiting since</TableHead>
						<TableHead className="pr-4" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{accounts.map((account) => (
						<TableRow key={account._id} className="tabular-nums">
							<TableCell className="max-w-0 py-2.5 pl-4 sm:w-1/4">
								<span className="block truncate font-medium">{account.ownerEmail ?? <TextEmpty />}</span>
								<span className="block truncate text-xs text-muted-foreground">{getAccountPlan(account)?.name ?? "No plan"}</span>
							</TableCell>
							<TableCell className="hidden max-w-0 md:table-cell">
								{account.newsletters.length > 0 ? (
									account.newsletters.map(({ _id, name, fromEmail }) => (
										<span key={_id} className="block truncate" title={fromEmail}>
											{name}
											{fromEmail && <span className="text-xs text-muted-foreground"> · {fromEmail}</span>}
										</span>
									))
								) : (
									<TextEmpty />
								)}
							</TableCell>
							<TableCell className="hidden text-xs lg:table-cell">
								{account.onboarding?.listSize || account.onboarding?.listSource ? (
									[account.onboarding.listSize, account.onboarding.listSource].filter(Boolean).join(" · ")
								) : (
									<TextEmpty />
								)}
							</TableCell>
							<TableCell className="hidden max-w-80 min-w-56 whitespace-normal md:table-cell">
								<div className="flex flex-col gap-2">
									<ListAssessment assessment={account.review?.assessment} />
									<ListRiskSignals account={account} />
								</div>
							</TableCell>
							<TableCell className="hidden text-right sm:table-cell">{formatNumber(account.activeContacts)}</TableCell>
							<TableCell className="hidden text-right text-muted-foreground sm:table-cell">
								{formatDate(account.review?.queuedAt ?? account.createdAt)}
							</TableCell>
							<TableCell className="pr-4">
								<ButtonsReview accountId={account._id} email={account.ownerEmail} probation={PROBATION} />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
