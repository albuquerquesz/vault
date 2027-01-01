import { expect, test } from "bun:test";
import { getGoalPercent, getGoalRemaining, isGoalDone, sumPerMonth } from "./goals-summary";

test("getGoalPercent stays between 0 and 100", () => {
	expect(getGoalPercent({ targetAmount: 30_000, currentAmount: 18_000 })).toBe(60);
	expect(getGoalPercent({ targetAmount: 100, currentAmount: 150 })).toBe(100);
	expect(getGoalPercent({ targetAmount: 100, currentAmount: -5 })).toBe(0);
	expect(getGoalPercent({ targetAmount: 0, currentAmount: 10 })).toBe(0);
});

test("getGoalRemaining is never negative", () => {
	expect(getGoalRemaining({ targetAmount: 100.3, currentAmount: 100.1 })).toBe(0.2);
	expect(getGoalRemaining({ targetAmount: 100, currentAmount: 150 })).toBe(0);
});

test("a goal is done by amount or by hand", () => {
	expect(isGoalDone({ targetAmount: 100, currentAmount: 100, isCompleted: false })).toBe(true);
	expect(isGoalDone({ targetAmount: 100, currentAmount: 10, isCompleted: true })).toBe(true);
	expect(isGoalDone({ targetAmount: 100, currentAmount: 10, isCompleted: false })).toBe(false);
});

test("sumPerMonth ignores goals past due, complete or without a deadline", () => {
	expect(
		sumPerMonth([
			{ perMonth: 1000.1, isPastDue: false, isComplete: false },
			{ perMonth: 200.2, isPastDue: false, isComplete: false },
			{ perMonth: 500, isPastDue: true, isComplete: false },
			{ perMonth: 0, isPastDue: false, isComplete: true },
			{ perMonth: null, isPastDue: false, isComplete: false },
		]),
	).toBe(1200.3);
});
