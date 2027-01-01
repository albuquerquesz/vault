import { describe, expect, test } from "bun:test";
import { getCategorySpending, getLimitLeft } from "@/components/home/category-spending";
import { SPENDING_CASES } from "../../../../api/src/services/category-spending.cases";
import { getTotalSpending, normalizeCategory } from "./spending";

describe("cases shared with the API", () => {
	for (const { name, transactions, limits, total, categories, limitResults } of SPENDING_CASES) {
		test(name, () => {
			const result = getCategorySpending(transactions, limits);
			expect(getTotalSpending(transactions)).toBe(total);
			expect(result.map(({ category, amount }) => ({ category, amount }))).toEqual(categories);

			for (const { category, remaining, isOver } of limitResults) {
				const limit = limits.find((item) => item.category === category)?.targetAmount ?? 0;
				const item = result.find(
					(spending) => normalizeCategory(spending.category) === normalizeCategory(category),
				);
				expect(getLimitLeft(item?.amount ?? 0, limit)).toBeCloseTo(remaining, 2);
				expect(item?.status === "over").toBe(isOver);
			}
		});
	}
});
