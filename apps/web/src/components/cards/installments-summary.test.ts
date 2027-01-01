import { expect, test } from "bun:test";
import type { InstallmentPlan } from "@/features/finance/cards-sdk";
import { getLastInstallmentMonth, getRemainingByMonth } from "./installments-summary";

const plan: InstallmentPlan = {
	name: "Loja de roupas",
	cardName: null,
	accountId: "a1",
	totalInstallments: 3,
	lastNumber: 1,
	lastDate: "2026-12-09",
	installmentAmount: 100.1,
	remainingInstallments: 2,
	remainingAmount: 200.2,
	nextExpectedDate: "2027-01-09",
	isComplete: false,
};

test("getRemainingByMonth goes down to zero", () => {
	const points = getRemainingByMonth({
		summary: { activePlans: 1, remainingInstallments: 2, remainingAmount: 200.2 },
		upcoming: [
			{ month: "2027-01", total: 100.1, count: 1, items: [] },
			{ month: "2027-02", total: 100.1, count: 1, items: [] },
		],
	});
	expect(points.map(({ remaining }) => remaining)).toEqual([200.2, 100.1, 0]);
});

test("getLastInstallmentMonth finds the furthest plan", () => {
	expect(getLastInstallmentMonth([plan, { ...plan, remainingInstallments: 5 }])).toBe("2027-05");
	expect(getLastInstallmentMonth([])).toBeNull();
	expect(getLastInstallmentMonth([{ ...plan, nextExpectedDate: null }])).toBeNull();
});
