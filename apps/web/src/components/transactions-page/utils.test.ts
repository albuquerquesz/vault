import { describe, expect, test } from "bun:test";
import { getCategorySpending } from "@/components/home/category-spending";
import type { FinanceTransaction } from "@/features/finance/sdk";
import {
	collectFilterOptions,
	countFilters,
	EMPTY_TRANSACTIONS_FILTERS,
	filterTransactions,
	getDailyExpenses,
	getTotals,
	groupByDay,
	isFilterSelected,
	type TransactionsFilters,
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
	expect(getTotals(all, false)).toEqual({ spent: 10.2, refunded: 0, received: 9000 });
});

describe("refunds", () => {
	const purchase = transaction({ id: "p", date: "2026-12-08", amount: -604.4, category: "Compras" });
	const market = transaction({ id: "m", date: "2026-12-15", amount: -100, category: "Mercado" });
	const refund = transaction({
		id: "r",
		date: "2026-12-15",
		amount: 500,
		kind: "income",
		category: "COMPRAS",
		description: "Loja",
		isRefund: true,
	});
	const month = [salary, purchase, market, refund];
	const getFiltered = (filters: TransactionsFilters, search = "") =>
		getTotals(filterTransactions(month, filters, search), true);

	test("come out of the spending and are not money received", () => {
		expect(getTotals(month, false)).toEqual({ spent: 204.4, refunded: 0, received: 9000 });
	});

	test("a category filter shows the amount of that category in the Início", () => {
		const filters = toggleFilter(EMPTY_TRANSACTIONS_FILTERS, "categories", "Compras");
		const compras = getCategorySpending(month, []).find(
			({ category }) => category === "Compras",
		);
		expect(compras?.amount).toBe(104.4);
		expect(getFiltered(filters)).toEqual({ spent: 104.4, refunded: 0, received: 0 });
	});

	test("a list with more refunds than expenses has a credit, never negative spending", () => {
		expect(getFiltered(EMPTY_TRANSACTIONS_FILTERS, "loja")).toEqual({
			spent: 0,
			refunded: 500,
			received: 0,
		});
		// A manual expense in the same category is part of the net, as in the Início.
		const manual = transaction({ amount: -50, category: "Compras", source: "cash" });
		expect(getTotals([refund, manual], true)).toMatchObject({ spent: 0, refunded: 450 });
	});

	test("a list with only income has no spending", () => {
		expect(getFiltered(EMPTY_TRANSACTIONS_FILTERS, "salário")).toEqual({
			spent: 0,
			refunded: 0,
			received: 9000,
		});
	});

	test("the whole month stops at zero, as the target does", () => {
		expect(getTotals([refund], false)).toEqual({ spent: 0, refunded: 0, received: 0 });
	});

	test("come out of their own day, which stops at zero", () => {
		const days = getDailyExpenses(month, "2026-12", 18);
		expect(days[7]).toBe(604.4);
		expect(days[14]).toBe(0);
		expect(getDailyExpenses([{ ...refund, amount: 30 }, market], "2026-12", 18)[14]).toBe(70);
	});

	test("categories that only differ by case are one option", () => {
		expect(collectFilterOptions(month).categories).toEqual(["Compras", "Mercado", "Salário"]);
	});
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

	test("a category stays selected, and one click clears it, under another spelling", () => {
		const selected = toggleFilter(EMPTY_TRANSACTIONS_FILTERS, "categories", "Alimentação");
		const november = transaction({ category: "alimentacao" });
		expect(filterTransactions([november, salary], selected, "")).toEqual([november]);
		expect(isFilterSelected(selected, "categories", "alimentacao")).toBe(true);
		expect(toggleFilter(selected, "categories", "alimentacao")).toEqual(EMPTY_TRANSACTIONS_FILTERS);

		const both = toggleFilter(selected, "categories", "Salário");
		expect(toggleFilter(both, "categories", "ALIMENTAÇÃO").categories).toEqual(["Salário"]);
	});

	test("accounts are compared as they are", () => {
		const selected = toggleFilter(EMPTY_TRANSACTIONS_FILTERS, "accounts", "Conta Aurora");
		expect(isFilterSelected(selected, "accounts", "conta aurora")).toBe(false);
		expect(toggleFilter(selected, "accounts", "conta aurora").accounts).toHaveLength(2);
	});

	test("the search ignores case and accents in the category and in the note", () => {
		const pharmacy = transaction({ category: "Saúde", description: "Farmácia" });
		const search = (text: string) =>
			filterTransactions([pharmacy, salary], EMPTY_TRANSACTIONS_FILTERS, text);
		expect(search("saude")).toEqual([pharmacy]);
		expect(search("SÁUDE")).toEqual([pharmacy]);
		expect(search(" farmacia ")).toEqual([pharmacy]);
		expect(search("viagem")).toEqual([]);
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
