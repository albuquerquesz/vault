import { getDayOf, getMonthOf } from "@/components/shared/finance-dates";
import type { FinanceTransaction } from "@/features/finance/sdk";

export function isExpenseTransaction(
	transaction: Pick<FinanceTransaction, "amount" | "kind">,
) {
	return transaction.amount < 0 || transaction.kind === "expense";
}

function sumAbsolute(transactions: Pick<FinanceTransaction, "amount">[]) {
	const cents = transactions.reduce(
		(sum, transaction) => sum + Math.round(Math.abs(transaction.amount) * 100),
		0,
	);
	return cents / 100;
}

export function getTotals(transactions: FinanceTransaction[]) {
	return {
		spent: sumAbsolute(transactions.filter(isExpenseTransaction)),
		received: sumAbsolute(
			transactions.filter((transaction) => !isExpenseTransaction(transaction)),
		),
	};
}

/** Expenses of each day, from day 1 to `dayCount`, with zero on quiet days. */
export function getDailyExpenses(
	transactions: Pick<FinanceTransaction, "amount" | "kind" | "date">[],
	month: string,
	dayCount: number,
) {
	const expenses = transactions.filter(
		(transaction) =>
			isExpenseTransaction(transaction) && getMonthOf(transaction.date) === month,
	);
	return Array.from({ length: dayCount }, (_, index) =>
		sumAbsolute(expenses.filter((expense) => getDayOf(expense.date) === index + 1)),
	);
}

/** Days from the newest to the oldest, each one with its transactions. */
export function groupByDay(transactions: FinanceTransaction[]) {
	const groups = new Map<string, FinanceTransaction[]>();
	const ordered = [...transactions].sort((left, right) =>
		right.date.localeCompare(left.date),
	);
	for (const transaction of ordered) {
		const day = transaction.date.slice(0, 10);
		groups.set(day, [...(groups.get(day) ?? []), transaction]);
	}
	return [...groups].map(([date, items]) => ({ date, items }));
}

export type TransactionsFilters = {
	accounts: string[];
	dates: string[];
	categories: string[];
};

export type FilterKey = keyof TransactionsFilters;

export const EMPTY_TRANSACTIONS_FILTERS: TransactionsFilters = {
	accounts: [],
	dates: [],
	categories: [],
};

export function toggleFilter(
	filters: TransactionsFilters,
	key: FilterKey,
	value: string,
): TransactionsFilters {
	const current = filters[key];
	const next = current.includes(value)
		? current.filter((item) => item !== value)
		: [...current, value];
	return { ...filters, [key]: next };
}

export function countFilters({ accounts, dates, categories }: TransactionsFilters) {
	return accounts.length + dates.length + categories.length;
}

export function getTransactionAccountKey(
	transaction: Pick<FinanceTransaction, "source" | "sourceAccountName">,
) {
	if (transaction.source === "cash") return "Dinheiro físico";
	return transaction.sourceAccountName?.trim() || "Sem conta";
}

function matches(selected: string[], value: string) {
	return selected.length === 0 || selected.includes(value);
}

export function filterTransactions(
	transactions: FinanceTransaction[],
	filters: TransactionsFilters,
	searchQuery: string,
) {
	const search = searchQuery.trim().toLowerCase();
	return transactions.filter(
		(transaction) =>
			matches(filters.accounts, getTransactionAccountKey(transaction)) &&
			matches(filters.dates, transaction.date.slice(0, 10)) &&
			matches(filters.categories, transaction.category.trim()) &&
			(transaction.category.toLowerCase().includes(search) ||
				(transaction.description ?? "").toLowerCase().includes(search)),
	);
}

export function collectFilterOptions(transactions: FinanceTransaction[]) {
	const sortByName = (values: string[]) =>
		[...new Set(values)].sort((left, right) => left.localeCompare(right, "pt-BR"));

	return {
		accounts: sortByName(transactions.map(getTransactionAccountKey)),
		categories: sortByName(
			transactions.map((transaction) => transaction.category.trim()).filter(Boolean),
		),
		dates: [...new Set(transactions.map((transaction) => transaction.date.slice(0, 10)))].sort(
			(left, right) => right.localeCompare(left),
		),
	};
}
