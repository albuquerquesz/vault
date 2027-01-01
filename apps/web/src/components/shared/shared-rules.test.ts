import { describe, expect, test } from "bun:test";
import { maskBrlInput, parseBrlInputToCents } from "./brl-input";
import {
	findNearestIndex,
	getLinePath,
	getRulerLabels,
	getScale,
	getSmoothPath,
} from "./chart-geometry";
import {
	addMonths,
	formatDayHeading,
	formatFullDate,
	formatRecentDay,
	getDaysBetween,
	getDaysInMonth,
	getElapsedDays,
} from "./finance-dates";

describe("finance dates", () => {
	test("moves across years", () => {
		expect(addMonths("2026-12", 1)).toBe("2027-01");
		expect(addMonths("2026-01", -1)).toBe("2025-12");
	});

	test("counts days", () => {
		expect(getDaysInMonth("2028-02")).toBe(29);
		expect(getDaysBetween("2026-12-30", "2027-01-02")).toBe(3);
		expect(getElapsedDays("2026-12", "2026-12-18")).toBe(18);
		expect(getElapsedDays("2026-11", "2026-12-18")).toBe(30);
		expect(getElapsedDays("2027-01", "2026-12-18")).toBe(0);
	});

	test("writes days in Portuguese", () => {
		expect(formatFullDate("2026-12-18")).toBe("18/12/2026");
		expect(formatDayHeading("2026-12-18", "2026-12-18")).toBe("Hoje");
		expect(formatDayHeading("2026-12-31", "2027-01-01")).toBe("Ontem");
		expect(formatDayHeading("2026-12-16", "2026-12-18")).toBe("Quarta, 16 de dezembro");
		expect(formatRecentDay("2026-12-16", "2026-12-18")).toBe("16 de dez");
	});
});

describe("chart geometry", () => {
	test("an empty line has no path", () => {
		expect(getLinePath([])).toBe("");
		expect(getSmoothPath([])).toBe("");
	});

	test("a smooth line never leaves the range of its points", () => {
		const path = getSmoothPath([
			{ x: 0, y: 100 },
			{ x: 10, y: 20 },
			{ x: 20, y: 20 },
			{ x: 30, y: 90 },
		]);
		const heights = [...path.matchAll(/[\d.]+ ([\d.]+)/g)].map(([, y]) => Number(y));
		expect(Math.min(...heights)).toBe(20);
		expect(Math.max(...heights)).toBe(100);
	});

	test("finds the nearest position", () => {
		expect(findNearestIndex([0, 10, 20], 14)).toBe(1);
		expect(findNearestIndex([0, 10, 20], 99)).toBe(2);
	});

	test("hides the ruler labels too close to the chosen day", () => {
		const labels = getRulerLabels({ days: 31, selectedDay: 18, dayWidth: 10, clearance: 25 });
		expect(labels).toEqual([1, 5, 10, 15, 25, 31]);
		expect(
			getRulerLabels({ days: 31, selectedDay: 16, dayWidth: 10, clearance: 25 }),
		).not.toContain(15);
	});

	test("the scale covers every value, even when they are all equal", () => {
		for (const values of [[24_100, 30_000], [500, 500], [0, 0], [-300, 200]]) {
			const scale = getScale(values);
			expect(scale.length).toBeGreaterThan(1);
			expect(scale[0]).toBeLessThanOrEqual(Math.min(...values));
			expect(scale[scale.length - 1]).toBeGreaterThanOrEqual(Math.max(...values));
			expect(scale[scale.length - 1]).toBeGreaterThan(scale[0]);
		}
	});
});

test("money input keeps cents", () => {
	expect(parseBrlInputToCents(maskBrlInput("4050"))).toBe(4050);
	expect(maskBrlInput("abc")).toBe("");
	expect(parseBrlInputToCents("")).toBeNaN();
});
