import type { CategoryLimitStatus } from "@/features/finance/categories-sdk";
import type { FinanceTransaction } from "@/features/finance/sdk";
import { isExpenseTransaction } from "@/components/transactions-page/utils";

/** From here on the smaller categories share one line. */
const MAX_CATEGORIES = 8;
const ALMOST_OVER = 0.9;

export type CategorySpending = {
	category: string;
	amount: number;
	percent: number;
	limit: number | null;
	status: "none" | "ok" | "close" | "over";
};

function getStatus(amount: number, limit: number | null): CategorySpending["status"] {
	if (limit === null) return "none";
	if (amount > limit) return "over";
	return amount / limit >= ALMOST_OVER ? "close" : "ok";
}

function normalize(category: string) {
	return category.trim().toLowerCase();
}

/** Expenses of the month by category, largest first, with the limit of each one. */
export function getCategorySpending(
	transactions: Pick<FinanceTransaction, "amount" | "kind" | "category">[],
	limits: Pick<CategoryLimitStatus, "category" | "targetAmount">[],
): CategorySpending[] {
	const limitByCategory = new Map(
		limits.map((limit) => [normalize(limit.category), limit.targetAmount]),
	);
	const centsByCategory = new Map<string, number>();
	for (const transaction of transactions.filter(isExpenseTransaction)) {
		const category = transaction.category.trim() || "Sem categoria";
		const cents = Math.round(Math.abs(transaction.amount) * 100);
		centsByCategory.set(category, (centsByCategory.get(category) ?? 0) + cents);
	}

	const total = [...centsByCategory.values()].reduce((sum, cents) => sum + cents, 0);
	return [...centsByCategory]
		.map(([category, cents]) => {
			const amount = cents / 100;
			const limit = limitByCategory.get(normalize(category)) ?? null;
			return {
				category,
				amount,
				percent: (cents / total) * 100,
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
			percent: small.reduce((sum, item) => sum + item.percent, 0),
		},
	};
}
