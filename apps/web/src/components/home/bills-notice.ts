import type { MascotMoment } from "@/components/brand/mascot-expression";
import { getDayOf, getDaysBetween } from "@/components/shared/finance-dates";
import type { RecurringOccurrence } from "@/features/finance/recurring-sdk";
import type { FinanceMonthlyBillItem } from "@/features/finance/sdk";

type Bill = Pick<RecurringOccurrence, "kind" | "amount" | "dueDate" | "status">;
type CardBillItem = Pick<
	FinanceMonthlyBillItem,
	"id" | "name" | "totalAmount" | "paidAmount" | "dueDate"
>;

/** Card bill with something left to pay. */
export type OpenCardBill = {
	id: string;
	name: string;
	/** What is left after the payments already made. */
	amount: number;
	/** Null when the bank does not inform it. */
	dueDate: string | null;
};

export type CardBillsNotice = {
	count: number;
	overdueCount: number;
	/** Null when one of the bills has no due date. */
	lastDay: number | null;
};

export type BillsNotice = { moment: MascotMoment } & (
	| { kind: "pending"; amount: number; lastDay: number }
	| { kind: "overdue"; amount: number }
	/** No registered bill left; `hasPaid` tells whether there was any. */
	| { kind: "cards"; hasPaid: boolean; cards: CardBillsNotice }
	/** Everything known is paid. Without the card bills, nothing is said about them. */
	| { kind: "paid"; areCardsKnown: boolean }
);

function isPending(bill: Bill) {
	return bill.kind === "bill" && bill.status === "expected";
}

export function getPendingBills<Item extends Bill>(items: Item[]) {
	return items
		.filter(isPending)
		.sort((left, right) => left.dueDate.localeCompare(right.dueDate));
}

function toCents(amount: number) {
	return Math.round(amount * 100);
}

/** Open card bills, from the first to the last due date; the undated ones go last. */
export function getOpenCardBills(items: CardBillItem[]): OpenCardBill[] {
	return items
		.map(({ id, name, totalAmount, paidAmount, dueDate }) => ({
			id,
			name,
			amount: (toCents(totalAmount) - toCents(paidAmount)) / 100,
			dueDate: dueDate ?? null,
		}))
		// One cent is rounding, as in the Cartões screen.
		.filter((bill) => toCents(bill.amount) > 1)
		.sort((left, right) => (left.dueDate ?? "9").localeCompare(right.dueDate ?? "9"));
}

export function sumAmounts(items: { amount: number }[]) {
	// In cents, so that the sum does not carry floating point leftovers.
	return items.reduce((sum, item) => sum + toCents(item.amount), 0) / 100;
}

function summarizeCardBills(bills: OpenCardBill[], today: string): CardBillsNotice {
	const lastDueDate = bills[bills.length - 1].dueDate;
	return {
		count: bills.length,
		overdueCount: bills.filter(({ dueDate }) => dueDate !== null && dueDate < today).length,
		lastDay: lastDueDate === null ? null : getDayOf(lastDueDate),
	};
}

/**
 * What the owl says about the month's bills; null when there is nothing true to say.
 * The amounts only count registered bills: card purchases are already in the spending.
 * `cardBills` is null when they could not be loaded.
 */
export function getBillsNotice(
	items: Bill[],
	cardBills: OpenCardBill[] | null,
	today: string,
): BillsNotice | null {
	const pending = getPendingBills(items);
	const last = pending.at(-1);
	if (last) {
		const amount = sumAmounts(pending);
		if (last.dueDate < today) return { kind: "overdue", moment: "daily", amount };
		return { kind: "pending", moment: "daily", amount, lastDay: getDayOf(last.dueDate) };
	}

	const hasPaid = items.some((item) => item.kind === "bill");
	if (cardBills && cardBills.length > 0) {
		return {
			kind: "cards",
			moment: "daily",
			hasPaid,
			cards: summarizeCardBills(cardBills, today),
		};
	}
	if (!hasPaid) return null;
	return cardBills
		? { kind: "paid", moment: "all-clear", areCardsKnown: true }
		: { kind: "paid", moment: "daily", areCardsKnown: false };
}

/** "Falta a fatura do dia 28.", "Faltam 2 faturas até o dia 28." */
export function getCardBillsText({ count, overdueCount, lastDay }: CardBillsNotice) {
	if (count === 1) {
		if (lastDay === null) return "Falta a fatura do cartão.";
		return overdueCount > 0
			? `A fatura do dia ${lastDay} já venceu.`
			: `Falta a fatura do dia ${lastDay}.`;
	}
	if (overdueCount === count) return `${count} faturas já venceram.`;
	if (overdueCount > 0) {
		return `Faltam ${count} faturas, ${overdueCount} já ${overdueCount === 1 ? "venceu" : "venceram"}.`;
	}
	return lastDay === null
		? `Faltam ${count} faturas.`
		: `Faltam ${count} faturas até o dia ${lastDay}.`;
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
