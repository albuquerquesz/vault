import { describe, expect, test } from "bun:test";
import { formatDueIn, getBillsNotice, getPendingBills } from "./bills-notice";
import { getCategorySpending, groupSmallCategories } from "./category-spending";
import { getPaceGap, getRunningTotals } from "./spending-pace";

const today = "2026-12-18";

type Bill = Parameters<typeof getBillsNotice>[0][number];

function bill(dueDate: string, amount: number, status: Bill["status"] = "expected"): Bill {
	return { kind: "bill", dueDate, amount, status };
}

describe("getBillsNotice", () => {
	test("says nothing without bills", () => {
		expect(getBillsNotice([], today)).toBeNull();
		expect(
			getBillsNotice(
				[{ kind: "income", dueDate: "2026-12-20", amount: 9000, status: "expected" }],
				today,
			),
		).toBeNull();
	});

	test("sums only what is still to be paid, up to the last due day", () => {
		const items = [
			bill("2026-12-27", 199.9),
			bill("2026-12-20", 118.9),
			bill("2026-12-10", 2200, "realized"),
			bill("2026-12-05", 90, "paid_manual"),
		];
		expect(getBillsNotice(items, today)).toEqual({
			kind: "pending",
			moment: "daily",
			amount: 318.8,
			lastDay: 27,
		});
	});

	test("counts a bill due today as pending, not overdue", () => {
		expect(getBillsNotice([bill(today, 50)], today)).toMatchObject({ kind: "pending", lastDay: 18 });
	});

	test("tells when everything left is overdue", () => {
		expect(getBillsNotice([bill("2026-12-10", 50)], today)).toMatchObject({
			kind: "overdue",
			amount: 50,
		});
	});

	test("celebrates when every bill is paid", () => {
		expect(getBillsNotice([bill("2026-12-10", 50, "realized")], today)).toEqual({
			kind: "paid",
			moment: "all-clear",
		});
	});
});

test("getPendingBills goes from the first to the last due date", () => {
	const items = [bill("2026-12-27", 1), bill("2026-12-20", 2)];
	expect(getPendingBills(items).map(({ amount }) => amount)).toEqual([2, 1]);
});

test("formatDueIn", () => {
	expect(formatDueIn(today, today)).toBe("vence hoje");
	expect(formatDueIn("2026-12-19", today)).toBe("vence amanhã");
	expect(formatDueIn("2026-12-20", today)).toBe("em 2 dias");
	expect(formatDueIn("2026-12-17", today)).toBe("venceu ontem");
	expect(formatDueIn("2026-12-15", today)).toBe("venceu há 3 dias");
});

describe("spending pace", () => {
	test("getRunningTotals starts from zero", () => {
		expect(getRunningTotals([10, 0, 5])).toEqual([0, 10, 10, 15]);
	});

	test("getPaceGap is positive below the even pace", () => {
		const pace = { target: 3100, month: "2026-12", day: 10 };
		expect(getPaceGap({ ...pace, spent: 900 })).toBe(100);
		expect(getPaceGap({ ...pace, spent: 1100 })).toBe(-100);
	});
});

type Transaction = Parameters<typeof getCategorySpending>[0][number];

function expense(amount: number, category: string): Transaction {
	return { amount: -amount, kind: "expense", category };
}

describe("category spending", () => {
	test("sums expenses, orders them and compares with the limit", () => {
		const result = getCategorySpending(
			[
				expense(95, "Lazer"),
				expense(100.1, "Mercado"),
				expense(200.2, "Mercado"),
				{ amount: 9000, kind: "income", category: "Salário" },
				expense(1, " "),
			],
			[
				{ category: "mercado", targetAmount: 300 },
				{ category: "Lazer", targetAmount: 100 },
			],
		);
		expect(result.map(({ category, amount, status }) => [category, amount, status])).toEqual([
			["Mercado", 300.3, "over"],
			["Lazer", 95, "close"],
			["Sem categoria", 1, "none"],
		]);
	});

	test("groups the smallest ones only past eight categories", () => {
		const build = (count: number) =>
			getCategorySpending(
				Array.from({ length: count }, (_, index) =>
					expense(index + 1, `Categoria ${index + 1}`),
				),
				[],
			);
		expect(groupSmallCategories(build(8)).rest).toBeNull();
		expect(groupSmallCategories(build(10))).toMatchObject({
			main: { length: 7 },
			rest: { count: 3, amount: 6 },
		});
	});
});
