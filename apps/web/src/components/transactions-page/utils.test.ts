import { describe, expect, test } from "bun:test";
import type { FinanceTransaction } from "@/features/finance/sdk";
import {
	collectFilterOptions,
	countFilters,
	EMPTY_TRANSACTIONS_FILTERS,
	filterTransactions,
	getDailyExpenses,
	getTotals,
	groupByDay,
	toggleFilter,
} from "./utils";

function transaction(changes: Partial<FinanceTransaction>): FinanceTransaction {
	return {
		id: "t1",
		date: "2026-12-18",
		amount: -10,
		category: "Alimentação",
		description: "Café",
		source: "pluggy",
		sourceExternalId: null,
		sourceItemId: null,
		sourceProvider: null,
		sourceAccountName: "Conta Aurora",
		sourceAccountType: null,
		sourceAccountSubtype: null,
		sourceAccountBrand: null,
		createdAt: new Date(0),
		updatedAt: null,
		kind: "expense",
		isRefund: false,
		isDeletable: false,
		isHideable: true,
		...changes,
	};
}

const coffee = transaction({});
const bread = transaction({ id: "t2", amount: -0.2, description: "Pão", source: "cash" });
const salary = transaction({
	id: "t3",
	date: "2026-12-05",
	amount: 9000,
	kind: "income",
	category: "Salário",
	description: null,
});
const all = [salary, coffee, bread];

test("getTotals keeps money in and out apart", () => {
	expect(getTotals(all)).toEqual({ spent: 10.2, received: 9000 });
});

test("getDailyExpenses fills quiet days and skips other months", () => {
	const november = transaction({ date: "2026-11-02" });
	const days = getDailyExpenses([...all, november], "2026-12", 18);
	expect(days).toHaveLength(18);
	expect(days[1]).toBe(0);
	expect(days[4]).toBe(0);
	expect(days[17]).toBe(10.2);
});

test("groupByDay goes from the newest to the oldest", () => {
	expect(groupByDay(all).map(({ date, items }) => [date, items.length])).toEqual([
		["2026-12-18", 2],
		["2026-12-05", 1],
	]);
});

describe("filters", () => {
	test("toggle adds and removes", () => {
		const selected = toggleFilter(EMPTY_TRANSACTIONS_FILTERS, "categories", "Salário");
		expect(countFilters(selected)).toBe(1);
		expect(countFilters(toggleFilter(selected, "categories", "Salário"))).toBe(0);
	});

	test("combine with the search", () => {
		const cash = toggleFilter(EMPTY_TRANSACTIONS_FILTERS, "accounts", "Dinheiro físico");
		expect(filterTransactions(all, cash, "")).toEqual([bread]);
		expect(filterTransactions(all, cash, "café")).toEqual([]);
		expect(filterTransactions(all, EMPTY_TRANSACTIONS_FILTERS, " CAFÉ ")).toEqual([coffee]);
	});

	test("offer only what the month has", () => {
		expect(collectFilterOptions(all)).toEqual({
			accounts: ["Conta Aurora", "Dinheiro físico"],
			categories: ["Alimentação", "Salário"],
			dates: ["2026-12-18", "2026-12-05"],
		});
	});
});
