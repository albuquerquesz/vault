import { describe, expect, test } from "bun:test";
import { calculateCategoryLimits } from "./category-limits.js";
import { SPENDING_CASES } from "./category-spending.cases.js";
import {
	type SpendingTransaction,
	sumNetSpending,
	sumSpending,
	sumSpendingByCategory,
} from "./category-spending.js";

const purchase = (amount: number, category: string): SpendingTransaction => ({
	amount: -amount,
	category,
	kind: "expense",
	isRefund: false,
	source: "pluggy",
});
const refund = (amount: number, category: string): SpendingTransaction => ({
	...purchase(-amount, category),
	kind: "income",
	isRefund: true,
});
const income = (amount: number, category: string): SpendingTransaction => ({
	...refund(amount, category),
	isRefund: false,
});
const cash = (amount: number, category: string): SpendingTransaction => ({
	...purchase(amount, category),
	source: "cash",
});

describe("sumSpendingByCategory", () => {
	test("takes refunds out of their own category, ignoring case and accents", () => {
		expect(
			sumSpendingByCategory([
				purchase(604.4, "Vestuário"),
				refund(500, "vestuario"),
				purchase(50, "Mercado"),
				income(9000, "Mercado"),
			]),
		).toEqual([
			{ category: "Vestuário", amount: 104.4 },
			{ category: "Mercado", amount: 50 },
		]);
	});

	test("a refund in another category leaves the purchase whole", () => {
		const transactions = [purchase(300, "Compras"), refund(300, "Outros")];
		expect(sumSpendingByCategory(transactions)).toEqual([
			{ category: "Compras", amount: 300 },
			{ category: "Outros", amount: -300 },
		]);
		expect(sumSpending(transactions)).toBe(0);
	});

	test("adds in cents, without floating point leftovers", () => {
		expect(
			sumSpendingByCategory([purchase(0.1, "a"), purchase(0.2, "a")]),
		).toEqual([{ category: "a", amount: 0.3 }]);
	});
});

describe("sumSpending", () => {
	test("is the sum of the categories", () => {
		const transactions = [
			purchase(800, "Casa"),
			purchase(100, "Compras"),
			refund(250, "Compras"),
			cash(30, "Lazer"),
		];
		const categories = sumSpendingByCategory(transactions);
		expect(categories.reduce((sum, { amount }) => sum + amount, 0)).toBe(680);
		expect(sumSpending(transactions)).toBe(680);
	});

	test("as in the ceiling, refunds do not eat the manual expenses", () => {
		const transactions = [refund(100, "Compras"), cash(50, "Lazer")];
		expect(sumSpending(transactions)).toBe(50);
		expect(sumNetSpending(transactions)).toBe(-50);
	});

	test("nothing spent is zero", () => {
		expect(sumSpending([])).toBe(0);
		expect(sumSpending([income(10, "Salário")])).toBe(0);
	});
});

describe("cases shared with the web", () => {
	for (const { name, transactions, limits, total, categories, limitResults } of SPENDING_CASES) {
		test(name, () => {
			expect(sumSpending(transactions)).toBe(total);
			expect(
				sumSpendingByCategory(transactions).sort((left, right) => right.amount - left.amount),
			).toEqual(categories);
			expect(
				calculateCategoryLimits({ limits, transactions }).map(
					({ category, remaining, isOver }) => ({ category, remaining, isOver }),
				),
			).toEqual(limitResults);
		});
	}
});
