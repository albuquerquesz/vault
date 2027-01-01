"use client";

import { Link } from "@tanstack/react-router";
import { Button } from "@vault/ui/components/button";
import { Skeleton } from "@vault/ui/components/skeleton";
import type { ReactNode } from "react";
import { capitalize, formatMonthName, getElapsedDays, getToday } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { MonthStepper } from "@/components/shared/month-stepper";
import { HeroCard, Panel, Strong } from "@/components/shared/panels";
import { SectionError } from "@/components/shared/page-state";
import { getDailyExpenses } from "@/components/transactions-page/utils";
import {
	type FinanceTransaction,
	type MonthlySpendingGoal,
	useMonthlySpendingGoal,
} from "@/features/finance/sdk";
import { SpendingChart } from "./spending-chart";
import { getRunningTotals } from "./spending-pace";

type HeroText = {
	label: string;
	value: number;
	valueClassName?: string;
	description: ReactNode;
};

function getHeroText(goal: MonthlySpendingGoal): HeroText {
	const monthName = formatMonthName(goal.month);
	const target = goal.targetAmount;

	if (target === null) {
		return {
			label: `Você gastou em ${monthName}`,
			value: goal.spent,
			description: "Defina um teto para ver quanto ainda pode gastar.",
		};
	}

	const remaining = goal.remainingAmount ?? target - goal.spent;
	const targetText = (
		<>
			{capitalize(monthName)} tinha teto de{" "}
			<Strong>
				<Money value={target} />
			</Strong>
		</>
	);
	if (goal.isOverTarget || remaining < 0) {
		return {
			label: goal.remainingDays > 0 ? "Você passou do teto em" : `Passou do teto em ${monthName}`,
			value: Math.abs(remaining),
			valueClassName: "text-destructive",
			description:
				goal.remainingDays > 0 ? (
					<>
						O teto de {monthName} é{" "}
						<Strong>
							<Money value={target} />
						</Strong>
					</>
				) : (
					targetText
				),
		};
	}
	if (goal.dailyLimit === null || goal.remainingDays === 0) {
		return { label: `Sobrou do teto de ${monthName}`, value: remaining, description: targetText };
	}
	return {
		label: "Você ainda pode gastar",
		value: remaining,
		description: (
			<>
				<Strong>
					<Money value={goal.dailyLimit} />
				</Strong>{" "}
				por dia até o fim do mês
			</>
		),
	};
}

export function SpendingHero({
	month,
	onMonthChange,
	transactions,
}: {
	month: string;
	onMonthChange: (month: string) => void;
	/** Missing while loading or when the list failed: the chart waits for it. */
	transactions: FinanceTransaction[] | undefined;
}) {
	const query = useMonthlySpendingGoal(month);
	const stepper = (
		<MonthStepper
			className="absolute top-2.5 right-3 max-lg:hidden"
			isLong
			month={month}
			onMonthChange={onMonthChange}
		/>
	);

	if (query.isPending) {
		return (
			<Panel className="rounded-3xl">
				<div aria-busy="true" className="space-y-3">
					<Skeleton className="h-5 w-44" />
					<Skeleton className="h-14 w-60" />
					<Skeleton className="h-5 w-56" />
					<Skeleton className="h-[158px] w-full lg:h-[200px]" />
				</div>
			</Panel>
		);
	}

	if (query.isError) {
		return (
			<Panel action={stepper} className="rounded-3xl" title="Você ainda pode gastar">
				<div className="mt-3">
					<SectionError
						message="Não foi possível carregar o teto de gastos."
						onRetry={() => query.refetch()}
					/>
				</div>
			</Panel>
		);
	}

	const goal = query.data;
	const elapsedDays = getElapsedDays(month, getToday());

	return (
		<HeroCard {...getHeroText(goal)} aside={stepper} className="relative">
			{goal.targetAmount === null ? (
				<Button
					className="mt-3"
					nativeButton={false}
					render={<Link search={{ month }} to="/spending-goal" />}
				>
					Definir teto do mês
				</Button>
			) : null}
			{transactions && elapsedDays > 0 ? (
				<SpendingChart
					key={month}
					month={month}
					target={goal.targetAmount}
					totals={getRunningTotals(getDailyExpenses(transactions, month, elapsedDays))}
				/>
			) : null}
		</HeroCard>
	);
}
