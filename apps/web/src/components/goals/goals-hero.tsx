"use client";

import { WalletIcon } from "lucide-react";
import { getMonthOf, getToday } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { HeroCard, LinkCard, Strong } from "@/components/shared/panels";
import { useGoalPlans } from "@/features/finance/goals-sdk";
import { type Goal, useMonthlySpendingGoal } from "@/features/finance/sdk";
import { cn } from "@vault/ui/lib/utils";
import { getGoalPercent, getGoalRemaining, sumPerMonth } from "./goals-summary";

const TICK_COUNT = 41;

/** Straight line filled up to what is already saved. */
function GoalLine({ goal }: { goal: Goal }) {
	const percent = getGoalPercent(goal);

	return (
		<div className="min-w-0">
			<div className="flex items-baseline justify-between gap-3 text-[0.90625rem] lg:text-base">
				<span className="min-w-0 truncate font-semibold">{goal.name}</span>
				<span className="shrink-0 whitespace-nowrap">
					Faltam <Money value={getGoalRemaining(goal)} />
				</span>
			</div>
			<div
				aria-label={`${Math.round(percent)}% de ${goal.name}`}
				aria-valuemax={100}
				aria-valuemin={0}
				aria-valuenow={Math.round(percent)}
				className="mr-1.5 ml-1"
				role="progressbar"
			>
				<div className="relative mt-3 mb-1.5 h-3.5">
					<div className="absolute inset-x-0 top-1.5 border-t-2 border-dotted border-muted-foreground" />
					<div
						className="absolute top-[5px] left-0 h-1 rounded-full bg-brand-line"
						style={{ width: `${percent}%` }}
					/>
					<div
						className="absolute top-0 size-[15px] -translate-x-1/2 rounded-full border-4 border-brand-line bg-card"
						style={{ left: `${percent}%` }}
					/>
				</div>
				<div className="flex justify-between">
					{Array.from({ length: TICK_COUNT }, (_, index) => (index / (TICK_COUNT - 1)) * 100).map(
						(position) => (
							<span
								className={cn(
									"h-[9px] w-0.5 rounded-full",
									position <= percent ? "bg-foreground" : "bg-tick",
								)}
								key={position}
							/>
						),
					)}
				</div>
				<div className="relative h-5">
					<span
						className="absolute top-1 -translate-x-1/2 text-[0.78125rem] font-bold"
						style={{ left: `${Math.min(Math.max(percent, 3), 97)}%` }}
					>
						{Math.round(percent)}%
					</span>
				</div>
			</div>
		</div>
	);
}

export function SpendingGoalLink({ className }: { className?: string }) {
	const month = getMonthOf(getToday());
	// The amount is a bonus: the shortcut works without it.
	const target = useMonthlySpendingGoal(month).data?.targetAmount;

	return (
		<LinkCard
			className={className}
			icon={WalletIcon}
			label="Meta de gastos"
			search={{ month }}
			to="/spending-goal"
			value={target ? <Money value={target} /> : undefined}
		/>
	);
}

/** Sum of the goals still in progress, with one line for each. */
export function GoalsHero({ goals }: { goals: Goal[] }) {
	const plans = useGoalPlans(goals);
	const loadedPlans = plans.flatMap(({ data }) => (data ? [data] : []));
	const perMonth = sumPerMonth(loadedPlans);
	// Without every plan the sum would be lower than the truth.
	const hasPerMonth = loadedPlans.length === goals.length && perMonth > 0;
	const remaining = goals.reduce((sum, goal) => sum + getGoalRemaining(goal) * 100, 0) / 100;

	return (
		<HeroCard
			aside={
				<SpendingGoalLink className="w-[330px] rounded-lg max-lg:hidden" />
			}
			description={
				hasPerMonth ? (
					<>
						<Strong>
							<Money value={perMonth} />
						</Strong>{" "}
						por mês até os prazos
					</>
				) : (
					`em ${goals.length} ${goals.length === 1 ? "meta" : "metas"}`
				)
			}
			label="Falta guardar"
			value={remaining}
		>
			<div className="mt-5 mb-2 grid gap-5 lg:grid-cols-2 lg:gap-x-16">
				{goals.map((goal) => (
					<GoalLine goal={goal} key={goal.id} />
				))}
			</div>
		</HeroCard>
	);
}
