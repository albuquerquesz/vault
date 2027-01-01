import { getDayOf, getDaysInMonth, getMonthOf } from "@/components/shared/finance-dates";
import type { FinanceExpense } from "@/features/finance/sdk";

/**
 * Net spending by the end of each day, from 0 before day 1. Refunds come as negative
 * expenses. The last day is the API's own total, the same one behind the target.
 */
export function getSpentByDay({
	expenses,
	month,
	dayCount,
	spent,
}: {
	expenses: Pick<FinanceExpense, "amount" | "expenseDate">[];
	month: string;
	dayCount: number;
	spent: number;
}) {
	const inMonth = expenses.filter(({ expenseDate }) => getMonthOf(expenseDate) === month);

	return Array.from({ length: dayCount + 1 }, (_, day) => {
		if (day === dayCount) return spent;
		const cents = inMonth
			.filter(({ expenseDate }) => getDayOf(expenseDate) <= day)
			.reduce((sum, { amount }) => sum + Math.round(amount * 100), 0);
		// Refunds of an earlier purchase can exceed the spending of the first days.
		return Math.max(cents, 0) / 100;
	});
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
