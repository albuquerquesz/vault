"use client";

import { cn } from "@vault/ui/lib/utils";
import {
	formatMonthName,
	getDaysInMonth,
	getElapsedDays,
	getMonthOf,
	getToday,
} from "@/components/shared/finance-dates";
import {
	getDayPosition,
	InteractiveChart,
	MonthRuler,
} from "@/components/shared/interactive-chart";
import { formatAmount, Money } from "@/components/shared/money";
import { MonthStepper } from "@/components/shared/month-stepper";
import { HeroCard, Strong } from "@/components/shared/panels";
import type { FinanceTransaction } from "@/features/finance/sdk";
import { getDailyExpenses, getTotals } from "./utils";

const MIN_BAR_HEIGHT = 3;

function DailyExpensesChart({ month, amounts }: { month: string; amounts: number[] }) {
	const days = getDaysInMonth(month);
	const elapsedDays = amounts.length;
	const isCurrentMonth = month === getMonthOf(getToday());
	const highest = Math.max(...amounts, 1);

	function getDayLabel(index: number) {
		return isCurrentMonth && index === elapsedDays - 1 ? "Hoje" : `Dia ${index + 1}`;
	}

	return (
		<InteractiveChart
			defaultIndex={elapsedDays - 1}
			describe={(index) => `${getDayLabel(index)}: ${formatAmount(amounts[index])}`}
			desktopHeight={236}
			draw={({ width, height, baseline, top, index, isIdle }) => {
				const barWidth = Math.min(9, (width / days) * 0.66);
				const positions = amounts.map((_, dayIndex) =>
					getDayPosition(dayIndex + 1, days, width),
				);

				return {
					positions,
					plot: (
						<>
							{amounts.map((amount, dayIndex) => {
								if (amount === 0) return null;
								const barHeight = Math.max(
									MIN_BAR_HEIGHT,
									(amount / highest) * (baseline - top),
								);
								return (
									<rect
										className={cn(
											"fill-brand-line",
											!isIdle && dayIndex !== index && "opacity-30",
										)}
										height={barHeight}
										key={positions[dayIndex]}
										rx={barWidth / 2.6}
										width={barWidth}
										x={positions[dayIndex] - barWidth / 2}
										y={baseline - barHeight}
									/>
								);
							})}
							<MonthRuler
								baseline={baseline}
								days={days}
								elapsedDays={elapsedDays}
								height={height}
								isCurrentMonth={isCurrentMonth}
								selectedDay={index + 1}
								width={width}
							/>
						</>
					),
					tag: {
						anchor: { x: positions[index], y: isIdle ? baseline - 64 : top },
						placement: "beside",
						content: (
							<>
								{getDayLabel(index)} <Money value={amounts[index]} />
							</>
						),
					},
				};
			}}
			height={150}
			itemCount={elapsedDays}
			label="Gastos por dia"
		/>
	);
}

/** Total and daily bars of the transactions currently listed. */
export function TransactionsHero({
	month,
	onMonthChange,
	transactions,
	isFiltering,
}: {
	month: string;
	onMonthChange: (month: string) => void;
	transactions: FinanceTransaction[];
	isFiltering: boolean;
}) {
	const { spent, refunded, received } = getTotals(transactions, isFiltering);
	const hasCredit = refunded > 0;
	const elapsedDays = getElapsedDays(month, getToday());

	return (
		<HeroCard
			className="relative"
			aside={
				<MonthStepper
					className="absolute top-2.5 right-3 max-lg:hidden"
					month={month}
					onMonthChange={onMonthChange}
				/>
			}
			description={
				<>
					{hasCredit ? "Mais estornos que gastos. Recebeu" : "e recebeu"}{" "}
					<Strong>
						<Money value={received} />
					</Strong>
				</>
			}
			label={hasCredit ? "Saldo de estornos" : `Você gastou em ${formatMonthName(month)}`}
			value={hasCredit ? refunded : spent}
		>
			{elapsedDays > 0 ? (
				<DailyExpensesChart
					amounts={getDailyExpenses(transactions, month, elapsedDays)}
					key={month}
					month={month}
				/>
			) : null}
		</HeroCard>
	);
}
