import { getDaysInMonth } from "@/components/shared/finance-dates";

/** Running total, from 0 before day 1 to the last day given. */
export function getRunningTotals(dailyAmounts: number[]) {
	return dailyAmounts.reduce<number[]>(
		(totals, amount) => [...totals, totals[totals.length - 1] + amount],
		[0],
	);
}

/** Spending the target allows by the end of a day if spread evenly over the month. */
export function getIdealSpent(target: number, month: string, day: number) {
	return (target * day) / getDaysInMonth(month);
}

/** Positive when below the even pace. */
export function getPaceGap({
	target,
	month,
	day,
	spent,
}: {
	target: number;
	month: string;
	day: number;
	spent: number;
}) {
	return Math.round((getIdealSpent(target, month, day) - spent) * 100) / 100;
}
