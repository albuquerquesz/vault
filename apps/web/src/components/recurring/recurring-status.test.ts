import { expect, test } from "bun:test";
import { getStatusText, groupBillsByDay, isLate } from "./recurring-status";

const today = "2026-12-18";

type Occurrence = Parameters<typeof getStatusText>[0];

const bill: Occurrence = {
	kind: "bill",
	status: "expected",
	dueDate: "2026-12-20",
	matchedTransaction: null,
};

test("only a pending bill past its day is late", () => {
	expect(isLate(bill, today)).toBe(false);
	expect(isLate({ ...bill, dueDate: today }, today)).toBe(false);
	expect(isLate({ ...bill, dueDate: "2026-12-17" }, today)).toBe(true);
	expect(isLate({ ...bill, dueDate: "2026-12-17", status: "realized" }, today)).toBe(false);
	expect(isLate({ ...bill, dueDate: "2026-12-17", kind: "income" }, today)).toBe(false);
});

test("getStatusText uses the words of each kind", () => {
	expect(getStatusText(bill, today)).toStartWith("Vence em");
	expect(getStatusText({ ...bill, dueDate: "2026-12-10" }, today)).toStartWith("Atrasado");
	expect(getStatusText({ ...bill, status: "paid_manual" }, today)).toBe("Marcado como pago");
	expect(getStatusText({ ...bill, kind: "income" }, today)).toStartWith("Esperado em");
	expect(getStatusText({ ...bill, kind: "income", status: "realized" }, today)).toStartWith(
		"Recebido em",
	);
});

test("groupBillsByDay joins bills of the same day and leaves income out", () => {
	const days = groupBillsByDay([
		{ ...bill, name: "Internet", amount: 0.2 },
		{ ...bill, name: "Energia", amount: 0.1, status: "realized" },
		{ ...bill, name: "Condomínio", amount: 500, dueDate: "2026-12-01", status: "realized" },
		{ ...bill, name: "Salário", amount: 9000, kind: "income" },
	]);
	expect(days).toEqual([
		{ day: 1, names: ["Condomínio"], amount: 500, isPending: false },
		{ day: 20, names: ["Internet", "Energia"], amount: 0.3, isPending: true },
	]);
});
