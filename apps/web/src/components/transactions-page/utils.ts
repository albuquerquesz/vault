import { getDayOf, getMonthOf } from "@/components/shared/finance-dates";
import type { FinanceTransaction } from "@/features/finance/sdk";
import {
	getNetSpending,
	getTotalSpending,
	isExpenseTransaction,
	normalizeCategory,
} from "@/features/finance/spending";

function sumAbsolute(transactions: Pick<FinanceTransaction, "amount">[]) {
	const cents = transactions.reduce(
		(sum, transaction) => sum + Math.round(Math.abs(transaction.amount) * 100),
		0,
	);
	return cents / 100;
}

/**
 * Totals of the listed transactions. The whole month is the amount of the monthly target;
 * a filtered list is its plain net, as each category in the Início. `refunded` is what the
 * refunds exceed the expenses by, so that nothing shows as negative spending.
 */
export function getTotals(transactions: FinanceTransaction[], isFiltering: boolean) {
	const net = isFiltering ? getNetSpending(transactions) : getTotalSpending(transactions);
	return {
		spent: Math.max(net, 0),
		refunded: Math.max(-net, 0),
		received: sumAbsolute(
			transactions.filter(
				(transaction) => !transaction.isRefund && !isExpenseTransaction(transaction),
			),
		),
	};
}

/**
 * Net expenses of each day, from day 1 to `dayCount`, with zero on quiet days and on those
 * with more refunds than expenses.
 */
export function getDailyExpenses(
	transactions: Pick<FinanceTransaction, "amount" | "kind" | "date" | "isRefund">[],
	month: string,
	dayCount: number,
) {
	const inMonth = transactions.filter(({ date }) => getMonthOf(date) === month);
	return Array.from({ length: dayCount }, (_, index) =>
		Math.max(getNetSpending(inMonth.filter(({ date }) => getDayOf(date) === index + 1)), 0),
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

/** Category names can change case or accents from one month to another; the rest is exact. */
function isSameOption(key: FilterKey, left: string, right: string) {
	if (key !== "categories") return left === right;
	return normalizeCategory(left) === normalizeCategory(right);
}

export function isFilterSelected(filters: TransactionsFilters, key: FilterKey, value: string) {
	return filters[key].some((item) => isSameOption(key, item, value));
}

export function toggleFilter(
	filters: TransactionsFilters,
	key: FilterKey,
	value: string,
): TransactionsFilters {
	const current = filters[key];
	const next = isFilterSelected(filters, key, value)
		? current.filter((item) => !isSameOption(key, item, value))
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
	const search = normalizeCategory(searchQuery);
	return transactions.filter(
		(transaction) =>
			matches(filters.accounts, getTransactionAccountKey(transaction)) &&
			matches(filters.dates, transaction.date.slice(0, 10)) &&
			(filters.categories.length === 0 ||
				isFilterSelected(filters, "categories", transaction.category)) &&
			(normalizeCategory(transaction.category).includes(search) ||
				normalizeCategory(transaction.description ?? "").includes(search)),
	);
}

export function collectFilterOptions(transactions: FinanceTransaction[]) {
	const sortByName = (values: string[]) =>
		[...new Set(values)].sort((left, right) => left.localeCompare(right, "pt-BR"));
	// One option for names that only differ by case or accents, under the first one found.
	const categoryByKey = new Map<string, string>();
	for (const category of transactions.map((item) => item.category.trim()).filter(Boolean)) {
		const key = normalizeCategory(category);
		categoryByKey.set(key, categoryByKey.get(key) ?? category);
	}

	return {
		accounts: sortByName(transactions.map(getTransactionAccountKey)),
		categories: sortByName([...categoryByKey.values()]),
		dates: [...new Set(transactions.map((transaction) => transaction.date.slice(0, 10)))].sort(
			(left, right) => right.localeCompare(left),
		),
	};
}
