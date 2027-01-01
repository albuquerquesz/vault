import type { RecurringOccurrence } from "@/features/finance/recurring-sdk";
import type { MascotMoment } from "@/components/brand/mascot-expression";
import { getDayOf, getDaysBetween } from "@/components/shared/finance-dates";

type Bill = Pick<RecurringOccurrence, "kind" | "amount" | "dueDate" | "status">;

export type BillsNotice =
	| { kind: "pending"; moment: MascotMoment; amount: number; lastDay: number }
	| { kind: "overdue"; moment: MascotMoment; amount: number }
	| { kind: "paid"; moment: MascotMoment };

function isPending(bill: Bill) {
	return bill.kind === "bill" && bill.status === "expected";
}

export function getPendingBills<Item extends Bill>(items: Item[]) {
	return items
		.filter(isPending)
		.sort((left, right) => left.dueDate.localeCompare(right.dueDate));
}

export function sumAmounts(items: { amount: number }[]) {
	// In cents, so that the sum does not carry floating point leftovers.
	return items.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) / 100;
}

/** What the owl says about the month's bills; null when there is nothing true to say. */
export function getBillsNotice(items: Bill[], today: string): BillsNotice | null {
	const bills = items.filter((item) => item.kind === "bill");
	if (bills.length === 0) return null;

	const pending = getPendingBills(bills);
	const last = pending.at(-1);
	if (!last) return { kind: "paid", moment: "all-clear" };

	const amount = sumAmounts(pending);
	if (last.dueDate < today) return { kind: "overdue", moment: "daily", amount };
	return { kind: "pending", moment: "daily", amount, lastDay: getDayOf(last.dueDate) };
}

/** "vence hoje", "em 2 dias", "venceu há 3 dias". */
export function formatDueIn(dueDate: string, today: string) {
	const days = getDaysBetween(today, dueDate);
	if (days === 0) return "vence hoje";
	if (days === 1) return "vence amanhã";
	if (days === -1) return "venceu ontem";
	if (days < 0) return `venceu há ${-days} dias`;
	return `em ${days} dias`;
}
