import type { CategoryLimitStatus } from "@/features/finance/categories-sdk";
import {
	getSpendingCents,
	getTotalSpending,
	isExpenseTransaction,
	normalizeCategory,
	type SpendingTransaction,
} from "@/features/finance/spending";

/** From here on the smaller categories share one line. */
const MAX_CATEGORIES = 8;
const ALMOST_OVER = 0.9;

export type CategorySpending = {
	category: string;
	/** Net of refunds: below zero when they exceed the purchases of the month. */
	amount: number;
	/**
	 * Part of the total of the month. Null when refunds keep the categories from adding up
	 * to it: a part of one amount next to another would mislead.
	 */
	percent: number | null;
	limit: number | null;
	status: "none" | "ok" | "close" | "over";
};

function getStatus(amount: number, limit: number | null): CategorySpending["status"] {
	if (limit === null) return "none";
	if (amount > limit) return "over";
	return amount / limit >= ALMOST_OVER ? "close" : "ok";
}

/** What is left of the limit. As in the monthly target, a credit does not raise it. */
export function getLimitLeft(amount: number, limit: number) {
	return limit - Math.max(amount, 0);
}

/**
 * Net spending of the month by category, largest first, with the limit of each one. Same
 * rule as `category-spending.ts` in the API, which answers for the limits and alerts.
 */
export function getCategorySpending(
	transactions: SpendingTransaction[],
	limits: Pick<CategoryLimitStatus, "category" | "targetAmount">[],
): CategorySpending[] {
	const limitByCategory = new Map(
		limits.map((limit) => [normalizeCategory(limit.category), limit.targetAmount]),
	);
	const spendingByKey = new Map<string, { category: string; cents: number }>();
	const spending = transactions.filter(
		(transaction) => transaction.isRefund || isExpenseTransaction(transaction),
	);
	for (const transaction of spending) {
		const category = transaction.category.trim() || "Sem categoria";
		const key = normalizeCategory(category);
		const current = spendingByKey.get(key) ?? { category, cents: 0 };
		spendingByKey.set(key, {
			...current,
			cents: current.cents + getSpendingCents(transaction),
		});
	}

	const spentCents = [...spendingByKey.values()].reduce(
		(sum, { cents }) => sum + Math.max(cents, 0),
		0,
	);
	const isWhole = spentCents === Math.round(getTotalSpending(transactions) * 100);
	return [...spendingByKey]
		.map(([key, { category, cents }]) => {
			const amount = cents / 100;
			const limit = limitByCategory.get(key) ?? null;
			return {
				category,
				amount,
				percent: isWhole ? (Math.max(cents, 0) / Math.max(spentCents, 1)) * 100 : null,
				limit,
				status: getStatus(amount, limit),
			};
		})
		.sort((left, right) => right.amount - left.amount);
}

/** Splits the list into the lines shown and the sum of the remaining ones. */
export function groupSmallCategories(categories: CategorySpending[]) {
	if (categories.length <= MAX_CATEGORIES) return { main: categories, rest: null };

	const small = categories.slice(MAX_CATEGORIES - 1);
	return {
		main: categories.slice(0, MAX_CATEGORIES - 1),
		rest: {
			count: small.length,
			amount: small.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) / 100,
			/** Size in the bar: a category with a credit takes no room. */
			positiveAmount: small.reduce((sum, item) => sum + Math.max(item.amount, 0), 0),
			percent: small.reduce<number | null>(
				(sum, { percent }) => (sum === null || percent === null ? null : sum + percent),
				0,
			),
		},
	};
}
