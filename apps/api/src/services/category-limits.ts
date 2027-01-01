import { type SpendingTransaction, sumSpendingByCategory } from "./category-spending.js";
import { normalizeText } from "./transaction-search.js";

export type CategoryLimit = {
	category: string;
	targetAmount: number;
};

export type CategoryLimitStatus = CategoryLimit & {
	/** Net of refunds: below zero when they exceed the purchases of the month. */
	spent: number;
	/** Never above the limit: as in the monthly ceiling, a credit does not raise it. */
	remaining: number;
	/** Share of the limit already used, 0 to 100 or more. */
	percentUsed: number;
	isOver: boolean;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * Spending per category, net of refunds, against its limit. Income and the
 * movements the ledger already leaves out do not count. Uses the category name
 * the user sees, compared without case or accents.
 */
export function calculateCategoryLimits(params: {
	limits: CategoryLimit[];
	transactions: SpendingTransaction[];
}): CategoryLimitStatus[] {
	const spentByKey = new Map(
		sumSpendingByCategory(params.transactions).map(({ category, amount }) => [
			normalizeText(category),
			amount,
		]),
	);

	return params.limits.map((limit) => {
		const spent = spentByKey.get(normalizeText(limit.category)) ?? 0;
		const used = Math.max(spent, 0);
		return {
			...limit,
			spent,
			remaining: round2(limit.targetAmount - used),
			percentUsed: round2((used / limit.targetAmount) * 100),
			isOver: spent > limit.targetAmount,
		};
	});
}
