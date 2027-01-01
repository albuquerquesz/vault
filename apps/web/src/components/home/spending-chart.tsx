"use client";

import { getSmoothPath } from "@/components/shared/chart-geometry";
import {
	formatMonthName,
	getDaysInMonth,
	getMonthOf,
	getToday,
} from "@/components/shared/finance-dates";
import {
	ChartArea,
	ChartLine,
	ChartMarker,
	getDayPosition,
	InteractiveChart,
	MonthRuler,
} from "@/components/shared/interactive-chart";
import { formatAmount, Money } from "@/components/shared/money";
import { getIdealSpent, getPaceGap } from "./spending-pace";

function getPaceWord(gap: number) {
	return gap < 0 ? "acima" : "abaixo";
}

/** Spending accumulated day by day against the even pace of the target. */
export function SpendingChart({
	month,
	totals,
	target,
}: {
	month: string;
	/** Accumulated by the end of each day, starting with day 0. */
	totals: number[];
	target: number | null;
}) {
	const days = getDaysInMonth(month);
	const elapsedDays = totals.length - 1;
	const isCurrentMonth = month === getMonthOf(getToday());
	const highest = Math.max(target ?? 0, ...totals, 1);

	function getGap(day: number) {
		if (target === null) return null;
		return getPaceGap({ target, month, day, spent: totals[day] });
	}

	return (
		<InteractiveChart
			defaultIndex={elapsedDays - 1}
			describe={(index) => {
				const day = index + 1;
				const gap = getGap(day);
				const spent = `Até o dia ${day} de ${formatMonthName(month)}: ${formatAmount(totals[day])}`;
				if (gap === null) return spent;
				return `${spent}, ${formatAmount(Math.abs(gap))} ${getPaceWord(gap)} do ritmo`;
			}}
			desktopHeight={200}
			draw={({ width, height, baseline, top, index, isIdle }) => {
				const day = index + 1;
				const gap = getGap(day);
				const getY = (amount: number) => baseline - (amount / highest) * (baseline - top);
				const points = totals.map((amount, dayIndex) => ({
					x: getDayPosition(dayIndex, days, width),
					y: getY(amount),
				}));
				const path = getSmoothPath(points);

				return {
					positions: points.slice(1).map((point) => point.x),
					plot: (
						<>
							<ChartArea baseline={baseline} path={path} points={points} />
							{target === null ? null : (
								<line
									className="stroke-muted-foreground"
									strokeDasharray="0.1 6"
									strokeLinecap="round"
									strokeWidth="2"
									x1={getDayPosition(0, days, width)}
									x2={getDayPosition(days, days, width)}
									y1={getY(0)}
									y2={getY(getIdealSpent(target, month, days))}
								/>
							)}
							<ChartLine path={path} />
							<MonthRuler
								baseline={baseline}
								days={days}
								elapsedDays={elapsedDays}
								height={height}
								isCurrentMonth={isCurrentMonth}
								selectedDay={day}
								width={width}
							/>
							<ChartMarker baseline={baseline} point={points[day]} />
						</>
					),
					tag: {
						anchor: points[day],
						placement: "beside",
						content: (
							<>
								{isIdle && gap !== null ? null : (
									<span className="block text-xs opacity-80">
										Até o dia {day}, <Money value={totals[day]} />
									</span>
								)}
								{gap === null ? null : <PaceText gap={gap} />}
							</>
						),
					},
				};
			}}
			height={158}
			itemCount={elapsedDays}
			label="Gasto acumulado por dia"
		/>
	);
}

function PaceText({ gap }: { gap: number }) {
	if (gap === 0) return <span className="font-bold">No ritmo</span>;
	return (
		<span>
			<Money value={Math.abs(gap)} />{" "}
			<span className="font-bold">{getPaceWord(gap)}</span>
		</span>
	);
}
