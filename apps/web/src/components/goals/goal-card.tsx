"use client";

import { Button } from "@vault/ui/components/button";
import { EllipsisIcon, ExternalLinkIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Mascot } from "@/components/brand/mascot";
import { getMascotExpression } from "@/components/brand/mascot-expression";
import { formatFullDate } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { useGoalPlan } from "@/features/finance/goals-sdk";
import type { Goal } from "@/features/finance/sdk";
import { useIsDesktop } from "@/hooks/use-media-query";
import { ContributionHistory } from "./contribution-history";
import type { GoalSheetView } from "./goal-sheet";
import { isGoalDone } from "./goals-summary";

const LATEST_COUNT = 3;

function PlanTile({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="min-w-0 rounded-lg bg-muted px-3 py-2.5">
			<p className="mb-0.5 text-[0.8125rem] font-medium text-muted-foreground">{label}</p>
			<p className="font-semibold">{children}</p>
		</div>
	);
}

function PerMonthText({ goal }: { goal: Goal }) {
	const plan = useGoalPlan(goal).data;
	if (!goal.targetDate) {
		return <span className="text-sm font-medium text-muted-foreground">Defina um prazo</span>;
	}
	if (!plan || plan.perMonth === null || plan.isPastDue) return "—";
	return <Money value={plan.perMonth} />;
}

function DeadlineText({ goal }: { goal: Goal }) {
	const isPastDue = useGoalPlan(goal).data?.isPastDue ?? false;
	if (!goal.targetDate) return "Sem prazo";
	if (!isPastDue) return formatFullDate(goal.targetDate);
	return <span className="text-destructive">Venceu em {formatFullDate(goal.targetDate)}</span>;
}

export function GoalCard({
	goal,
	onShow,
}: {
	goal: Goal;
	onShow: (view: GoalSheetView) => void;
}) {
	const isDesktop = useIsDesktop();
	const isDone = isGoalDone(goal);

	return (
		<section className="min-w-0 rounded-2xl border border-border bg-card p-4 lg:px-6 lg:pt-[18px] lg:pb-4">
			<div className="-mt-2 flex items-center justify-between gap-2">
				<h2 className="min-w-0 text-[1.1875rem] leading-tight font-[750] tracking-[-0.02em] break-words">
					{goal.url ? (
						<a
							className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-brand-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
							href={goal.url}
							rel="noopener noreferrer"
							target="_blank"
						>
							{goal.name}
							<ExternalLinkIcon aria-hidden="true" className="size-[18px] shrink-0" />
							<span className="sr-only">(abre em outra aba)</span>
						</a>
					) : (
						goal.name
					)}
				</h2>
				<Button
					aria-haspopup="dialog"
					aria-label={`Opções de ${goal.name}`}
					className="-mr-3 text-muted-foreground"
					onClick={() => onShow({ kind: "options", goal })}
					size="icon"
					variant="ghost"
				>
					<EllipsisIcon className="size-5" />
				</Button>
			</div>
			<div className="flex items-end justify-between gap-3">
				<div className="mb-3.5 min-w-0">
					<p className="text-[1.5625rem] leading-tight tracking-[-0.02em] lg:text-[1.75rem]">
						<Money value={goal.currentAmount} />{" "}
						<span className="text-[0.9375rem] tracking-normal text-muted-foreground">
							de <Money value={goal.targetAmount} />
						</span>
					</p>
					{isDone ? <p className="mt-1 font-semibold text-positive">Meta concluída</p> : null}
				</div>
				{isDone ? (
					<Mascot
						className="-mt-6 size-24"
						crop="perched"
						expression={getMascotExpression("goal-completed")}
					/>
				) : null}
			</div>
			{isDone ? null : (
				<div className="mb-3.5 grid grid-cols-2 gap-2">
					<PlanTile label="Prazo">
						<DeadlineText goal={goal} />
					</PlanTile>
					<PlanTile label="Guardar por mês">
						<PerMonthText goal={goal} />
					</PlanTile>
				</div>
			)}
			<Button
				className="w-full"
				onClick={() => onShow({ kind: "contribute", goal })}
				variant="outline"
			>
				Registrar aporte
			</Button>
			{isDesktop ? (
				<div className="pt-3.5">
					<h3 className="mb-1 text-[0.84375rem] font-semibold text-muted-foreground">
						Histórico
					</h3>
					<ContributionHistory
						goal={goal}
						limit={LATEST_COUNT}
						onRemove={(contribution) =>
							onShow({ kind: "remove-contribution", goal, contribution })
						}
					/>
				</div>
			) : null}
		</section>
	);
}
