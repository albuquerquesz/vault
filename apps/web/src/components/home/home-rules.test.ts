import { describe, expect, test } from "bun:test";
import {
	formatDueIn,
	getBillsNotice,
	getCardBillsText,
	getOpenCardBills,
	getPendingBills,
} from "./bills-notice";
import { getCategorySpending, groupSmallCategories } from "./category-spending";
import { getPaceGap, getSpentByDay } from "./spending-pace";

const today = "2026-12-18";

type Bill = Parameters<typeof getBillsNotice>[0][number];

function bill(dueDate: string, amount: number, status: Bill["status"] = "expected"): Bill {
	return { kind: "bill", dueDate, amount, status };
}

describe("getBillsNotice", () => {
	test("says nothing without bills", () => {
		expect(getBillsNotice([], [], today)).toBeNull();
		expect(
			getBillsNotice(
				[{ kind: "income", dueDate: "2026-12-20", amount: 9000, status: "expected" }],
				[],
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
		expect(getBillsNotice(items, [], today)).toEqual({
			kind: "pending",
			moment: "daily",
			amount: 318.8,
			lastDay: 27,
		});
	});

	test("counts a bill due today as pending, not overdue", () => {
		expect(getBillsNotice([bill(today, 50)], [], today)).toMatchObject({ kind: "pending", lastDay: 18 });
	});

	test("tells when everything left is overdue", () => {
		expect(getBillsNotice([bill("2026-12-10", 50)], [], today)).toMatchObject({
			kind: "overdue",
			amount: 50,
		});
	});

	test("celebrates when every bill is paid", () => {
		expect(getBillsNotice([bill("2026-12-10", 50, "realized")], [], today)).toEqual({
			kind: "paid",
			moment: "all-clear",
			areCardsKnown: true,
		});
	});

	const paid = [bill("2026-12-10", 50, "realized")];

	test("does not say that nothing is due while a card bill is open", () => {
		expect(getBillsNotice(paid, [cardBill("2026-12-28")], today)).toEqual({
			kind: "cards",
			moment: "daily",
			hasPaid: true,
			cards: { count: 1, overdueCount: 0, lastDay: 28 },
		});
		expect(getBillsNotice([], [cardBill("2026-12-28")], today)).toMatchObject({
			kind: "cards",
			hasPaid: false,
		});
	});

	test("never adds a card bill to the amount of the registered bills", () => {
		const pending = [bill("2026-12-20", 164)];
		expect(getBillsNotice(pending, [cardBill("2026-12-28", 1735.2)], today)).toEqual(
			getBillsNotice(pending, [], today),
		);
	});

	test("does not promise anything about card bills that failed to load", () => {
		expect(getBillsNotice(paid, null, today)).toEqual({
			kind: "paid",
			moment: "daily",
			areCardsKnown: false,
		});
	});
});

function cardBill(dueDate: string | null, amount = 100) {
	return { id: `${dueDate}`, name: "Cartão", amount, dueDate };
}

test("getOpenCardBills keeps what is left to pay, by due date", () => {
	const item = (
		id: string,
		totalAmount: number,
		paidAmount: number,
		dueDate: string | null,
	) => ({ id, name: id, totalAmount, paidAmount, dueDate });
	expect(
		getOpenCardBills([
			item("sem data", 10, 0, null),
			item("aberta", 1735.2, 0, "2026-12-28"),
			item("paga", 320, 320, "2026-12-10"),
			item("arredondada", 320, 319.99, "2026-12-11"),
			item("crédito", -50, 0, "2026-12-12"),
			item("parcial", 900.3, 400.1, "2026-12-15"),
		]).map(({ name, amount }) => [name, amount]),
	).toEqual([
		["parcial", 500.2],
		["aberta", 1735.2],
		["sem data", 10],
	]);
});

test("getCardBillsText", () => {
	const say = (...dueDates: (string | null)[]) => {
		const notice = getBillsNotice([], dueDates.map((dueDate) => cardBill(dueDate)), today);
		return notice?.kind === "cards" ? getCardBillsText(notice.cards) : null;
	};
	expect(say("2026-12-28")).toBe("Falta a fatura do dia 28.");
	expect(say(today)).toBe("Falta a fatura do dia 18.");
	expect(say("2026-12-15")).toBe("A fatura do dia 15 já venceu.");
	expect(say(null)).toBe("Falta a fatura do cartão.");
	expect(say("2026-12-20", "2026-12-28")).toBe("Faltam 2 faturas até o dia 28.");
	expect(say("2026-12-15", "2026-12-28")).toBe("Faltam 2 faturas, 1 já venceu.");
	expect(say("2026-12-10", "2026-12-15")).toBe("2 faturas já venceram.");
	expect(say("2026-12-20", null)).toBe("Faltam 2 faturas.");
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
	const month = "2026-12";
	const spend = (day: string, amount: number) => ({ expenseDate: `${month}-${day}`, amount });

	test("getSpentByDay starts from zero and adds up day by day", () => {
		const expenses = [spend("03", 5), spend("01", 10), { expenseDate: "2026-11-02", amount: 99 }];
		expect(getSpentByDay({ expenses, month, dayCount: 3, spent: 15 })).toEqual([0, 10, 10, 15]);
	});

	test("getSpentByDay takes refunds out, without going below zero", () => {
		const expenses = [spend("01", -20), spend("02", 100), spend("03", -30)];
		expect(getSpentByDay({ expenses, month, dayCount: 4, spent: 50 })).toEqual([0, 0, 80, 50, 50]);
	});

	test("a refund of R$ 500 leaves the pace R$ 592.89 below, not R$ 92.89", () => {
		const getGapToday = (expenses: ReturnType<typeof spend>[], spent: number) => {
			const totals = getSpentByDay({ expenses, month, dayCount: 18, spent });
			return getPaceGap({ target: 9200, month, day: 18, spent: totals[18] });
		};
		const purchases = [spend("05", 2300), spend("12", 2949.05)];
		expect(getGapToday(purchases, 5249.05)).toBe(92.89);
		expect(getGapToday([...purchases, spend("15", -500)], 4749.05)).toBe(592.89);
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
