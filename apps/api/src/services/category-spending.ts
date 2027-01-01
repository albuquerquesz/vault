import { normalizeText } from "./transaction-search.js";

/**
 * A listed transaction. Refunds are listed as money in, so `isRefund` (the
 * ledger's own classification) is what tells them from income.
 */
export type SpendingTransaction = {
	amount: number;
	category: string;
	kind: "income" | "expense";
	isRefund: boolean;
	source: "cash" | "pluggy";
};

export type CategorySpending = {
	category: string;
	/** Net of refunds: below zero when they exceed the purchases of the period. */
	amount: number;
};

/** What a transaction adds to spending, in cents: refunds take out, income adds nothing. */
function spendingCents(tx: SpendingTransaction) {
	const cents = Math.round(Math.abs(tx.amount) * 100);
	if (tx.isRefund) return -cents;
	return tx.kind === "expense" ? cents : 0;
}

function sumCents(transactions: SpendingTransaction[]) {
	return transactions.reduce((sum, tx) => sum + spendingCents(tx), 0);
}

/** Expenses minus refunds, below zero when the refunds are larger. */
export function sumNetSpending(transactions: SpendingTransaction[]) {
	return sumCents(transactions) / 100;
}

/**
 * Net spending, by the rule of the monthly ceiling (`getMonthlySpent`): refunds
 * never take the bank part below zero and manual expenses are added on top.
 */
export function sumSpending(transactions: SpendingTransaction[]) {
	const bank = sumCents(transactions.filter((tx) => tx.source === "pluggy"));
	const manual = sumCents(transactions.filter((tx) => tx.source !== "pluggy"));
	return (Math.max(bank, 0) + manual) / 100;
}

/**
 * Net spending by category. A refund counts in its own category and on its own
 * date, whatever purchase it gives back. Names are compared without case or
 * accents. The sum is `sumSpending`, unless the bank part is below zero.
 */
export function sumSpendingByCategory(transactions: SpendingTransaction[]): CategorySpending[] {
	const byKey = new Map<string, CategorySpending>();
	const spending = transactions.filter((tx) => tx.isRefund || tx.kind === "expense");
	for (const tx of spending) {
		const key = normalizeText(tx.category);
		const current = byKey.get(key) ?? { category: tx.category, amount: 0 };
		const cents = Math.round(current.amount * 100) + spendingCents(tx);
		byKey.set(key, { ...current, amount: cents / 100 });
	}
	return [...byKey.values()];
}
