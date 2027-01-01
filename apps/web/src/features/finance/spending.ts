import type { FinanceTransaction } from "./sdk";

/**
 * What counts as spending. Same rule as `category-spending.ts` in the API, which answers
 * for the monthly target, limits and alerts; `category-spending.cases.ts` checks both.
 */

export type SpendingTransaction = Pick<
	FinanceTransaction,
	"amount" | "kind" | "category" | "isRefund" | "source"
>;

export function isExpenseTransaction(
	transaction: Pick<FinanceTransaction, "amount" | "kind">,
) {
	return transaction.amount < 0 || transaction.kind === "expense";
}

/** Categories are the same without case or accents. */
export function normalizeCategory(category: string) {
	return category
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase()
		.trim();
}

/** What a transaction adds to spending: refunds take out, income adds nothing. */
export function getSpendingCents(
	transaction: Pick<SpendingTransaction, "amount" | "kind" | "isRefund">,
) {
	const cents = Math.round(Math.abs(transaction.amount) * 100);
	if (transaction.isRefund) return -cents;
	return isExpenseTransaction(transaction) ? cents : 0;
}

/** Expenses minus refunds, below zero when the refunds are larger. */
export function getNetSpending(
	transactions: Pick<SpendingTransaction, "amount" | "kind" | "isRefund">[],
) {
	return transactions.reduce((sum, transaction) => sum + getSpendingCents(transaction), 0) / 100;
}

/**
 * Spending of the whole month, the same amount as in the monthly target: refunds never
 * take the bank part below zero and manual expenses are added on top.
 */
export function getTotalSpending(transactions: SpendingTransaction[]) {
	const bank = getNetSpending(transactions.filter(({ source }) => source === "pluggy"));
	const manual = getNetSpending(transactions.filter(({ source }) => source !== "pluggy"));
	return Math.round((Math.max(bank, 0) + manual) * 100) / 100;
}
