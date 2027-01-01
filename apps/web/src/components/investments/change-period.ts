import {
	addMonths,
	formatMonthName,
	formatMonthWithYear,
} from "@/components/shared/finance-dates";

/** Time between two records: a month without sync leaves a gap in the history. */
export function getChangePeriod(previousMonth: string, month: string) {
	if (addMonths(previousMonth, 1) === month) return "no mês";
	const isSameYear = previousMonth.slice(0, 4) === month.slice(0, 4);
	return `desde ${isSameYear ? formatMonthName(previousMonth) : formatMonthWithYear(previousMonth)}`;
}
