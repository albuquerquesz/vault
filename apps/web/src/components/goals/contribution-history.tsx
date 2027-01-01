"use client";

import { Button } from "@vault/ui/components/button";
import { cn } from "@vault/ui/lib/utils";
import { XIcon } from "lucide-react";
import { formatFullDate } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { ListSkeleton, SectionError } from "@/components/shared/page-state";
import { RowText } from "@/components/shared/panels";
import { type GoalContribution, useGoalContributions } from "@/features/finance/goals-sdk";
import type { Goal } from "@/features/finance/sdk";
import { formatApiError } from "@/utils/api";

export const CONTRIBUTION_LABEL: Record<GoalContribution["kind"], string> = {
	deposit: "Aporte",
	withdrawal: "Retirada",
};

export function ContributionHistory({
	goal,
	limit,
	onRemove,
}: {
	goal: Goal;
	/** How many of the latest entries to show; all of them when missing. */
	limit?: number;
	onRemove: (contribution: GoalContribution) => void;
}) {
	const query = useGoalContributions(goal.id);

	if (query.isPending) return <ListSkeleton rows={2} />;
	if (query.isError) {
		return (
			<SectionError
				message={`Não foi possível carregar o histórico. ${formatApiError(query.error)}`}
				onRetry={() => query.refetch()}
			/>
		);
	}
	if (query.data.length === 0) {
		return (
			<p className="text-[0.9375rem] text-muted-foreground">Nenhum aporte registrado ainda.</p>
		);
	}

	return (
		<ul className="divide-y divide-border">
			{query.data.slice(0, limit).map((entry) => {
				const isDeposit = entry.kind === "deposit";
				return (
					<li className="flex min-h-[54px] items-center gap-3 py-1" key={entry.id}>
						<RowText
							detail={`${formatFullDate(entry.date)}${entry.note ? ` · ${entry.note}` : ""}`}
							title={CONTRIBUTION_LABEL[entry.kind]}
						/>
						<Money
							className={cn(isDeposit && "text-positive")}
							sign={isDeposit ? "+" : "−"}
							value={entry.amount}
						/>
						<Button
							aria-label={`Apagar ${CONTRIBUTION_LABEL[entry.kind].toLowerCase()} de ${formatFullDate(entry.date)}`}
							className="-mr-3 text-muted-foreground"
							onClick={() => onRemove(entry)}
							size="icon"
							variant="ghost"
						>
							<XIcon className="size-[18px]" />
						</Button>
					</li>
				);
			})}
		</ul>
	);
}
