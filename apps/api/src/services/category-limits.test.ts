import { describe, expect, test } from "bun:test";
import { calculateCategoryLimits } from "./category-limits.js";
import type { SpendingTransaction } from "./category-spending.js";

const tx = (
	amount: number,
	category: string,
	changes: Partial<SpendingTransaction> = {},
): SpendingTransaction => ({
	amount,
	category,
	kind: amount < 0 ? "expense" : "income",
	isRefund: false,
	source: "pluggy",
	...changes,
});

describe("calculateCategoryLimits", () => {
	const limits = [{ category: "Alimentação", targetAmount: 500 }];

	test("sums the category's expenses, ignoring case and accents", () => {
		const [status] = calculateCategoryLimits({
			limits,
			transactions: [
				tx(-120.5, "alimentacao"),
				tx(-80, "ALIMENTAÇÃO"),
				tx(-999, "Transporte"),
			],
		});
		expect(status).toMatchObject({
			spent: 200.5,
			remaining: 299.5,
			percentUsed: 40.1,
			isOver: false,
		});
	});

	test("income in the same category does not count as spending", () => {
		const [status] = calculateCategoryLimits({
			limits,
			transactions: [tx(300, "Alimentação")],
		});
		expect(status?.spent).toBe(0);
	});

	test("flags a limit that was passed", () => {
		const [status] = calculateCategoryLimits({
			limits,
			transactions: [tx(-520, "Alimentação")],
		});
		expect(status).toMatchObject({ isOver: true, remaining: -20, percentUsed: 104 });
	});

	test("a category without spending is at zero", () => {
		const [status] = calculateCategoryLimits({ limits, transactions: [] });
		expect(status).toMatchObject({ spent: 0, remaining: 500, percentUsed: 0, isOver: false });
	});

	test("a refund gives room back to the limit", () => {
		const [status] = calculateCategoryLimits({
			limits: [{ category: "Compras", targetAmount: 600 }],
			transactions: [tx(-604.4, "Compras"), tx(500, "Compras", { isRefund: true })],
		});
		expect(status).toMatchObject({
			spent: 104.4,
			remaining: 495.6,
			percentUsed: 17.4,
			isOver: false,
		});
	});

	test("refunds above the spending never go past the whole limit", () => {
		const [status] = calculateCategoryLimits({
			limits,
			transactions: [tx(-50, "Alimentação"), tx(200, "Alimentação", { isRefund: true })],
		});
		expect(status).toMatchObject({ spent: -150, remaining: 500, percentUsed: 0, isOver: false });
	});
});
