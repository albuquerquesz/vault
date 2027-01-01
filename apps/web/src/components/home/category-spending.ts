import type { CategoryLimitStatus } from "@/features/finance/categories-sdk";
import type { FinanceTransaction } from "@/features/finance/sdk";
import { isExpenseTransaction } from "@/components/transactions-page/utils";

/** From here on the smaller categories share one line. */
const MAX_CATEGORIES = 8;
const ALMOST_OVER = 0.9;

type SpendingTransaction = Pick<
	FinanceTransaction,
	"amount" | "kind" | "category" | "isRefund" | "source"
>;

export type CategorySpending = {
	category: string;
	/** Net of refunds: below zero when they exceed the purchases of the month. */
	amount: number;
	/** Share of what was spent, 0 for a category with a credit. */
	percent: number;
	limit: number | null;
	status: "none" | "ok" | "close" | "over";
};

function getStatus(amount: number, limit: number | null): CategorySpending["status"] {
	if (limit === null) return "none";
	if (amount > limit) return "over";
	return amount / limit >= ALMOST_OVER ? "close" : "ok";
}

/** Same comparison as the API: without case or accents. */
function normalize(category: string) {
	return category
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase()
		.trim();
}

/** What a transaction adds to spending: refunds take out, income adds nothing. */
function getSpendingCents(transaction: SpendingTransaction) {
	const cents = Math.round(Math.abs(transaction.amount) * 100);
	if (transaction.isRefund) return -cents;
	return isExpenseTransaction(transaction) ? cents : 0;
}

function sumCents(transactions: SpendingTransaction[]) {
	return transactions.reduce((sum, transaction) => sum + getSpendingCents(transaction), 0);
}

/**
 * Spending of the month, the same amount as in the monthly target: refunds never take
 * the bank part below zero and manual expenses are added on top.
 */
export function getTotalSpending(transactions: SpendingTransaction[]) {
	const bank = sumCents(transactions.filter(({ source }) => source === "pluggy"));
	const manual = sumCents(transactions.filter(({ source }) => source !== "pluggy"));
	return (Math.max(bank, 0) + manual) / 100;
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
		limits.map((limit) => [normalize(limit.category), limit.targetAmount]),
	);
	const spendingByKey = new Map<string, { category: string; cents: number }>();
	const spending = transactions.filter(
		(transaction) => transaction.isRefund || isExpenseTransaction(transaction),
	);
	for (const transaction of spending) {
		const category = transaction.category.trim() || "Sem categoria";
		const key = normalize(category);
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
	return [...spendingByKey]
		.map(([key, { category, cents }]) => {
			const amount = cents / 100;
			const limit = limitByCategory.get(key) ?? null;
			return {
				category,
				amount,
				percent: cents > 0 ? (cents / spentCents) * 100 : 0,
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
