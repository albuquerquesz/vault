import { describe, expect, test } from "bun:test";
import { createWireLayout } from "./wire-layout";

const PANELS = [
	{ name: "1440x1000", width: 720, height: 1000, compact: false },
	{ name: "1024x768", width: 512, height: 768, compact: false },
	{ name: "1366x650", width: 683, height: 650, compact: false },
	{ name: "1660x1060", width: 830, height: 1060, compact: false },
	{ name: "1920x1080", width: 960, height: 1080, compact: false },
	{ name: "2560x1080", width: 1280, height: 1080, compact: false },
	{ name: "390x844", width: 390, height: 489, compact: true },
	{ name: "375x667", width: 375, height: 375, compact: true },
	{ name: "320x568", width: 320, height: 276, compact: true },
	{ name: "768x1024", width: 768, height: 520, compact: true },
	{ name: "844x390", width: 844, height: 210, compact: true },
];

describe("createWireLayout", () => {
	for (const { name, ...panel } of PANELS) {
		test(`keeps the owl whole and standing on the wire at ${name}`, () => {
			const { owl, wire, width, height } = createWireLayout(panel);

			expect(owl.scale).toBeGreaterThan(0.1);
			expect(owl.y).toBe(wire.heightAt(owl.x));
			expect(owl.toesY).toBeLessThan(height);
			expect(owl.x + 276 * owl.scale).toBeLessThan(width);
			expect(owl.toesY - 842 * owl.scale).toBeGreaterThan(0);
		});

		test(`does not distort the drawing at ${name}`, () => {
			const { width, height } = createWireLayout(panel);

			expect(width / height).toBeCloseTo(panel.width / panel.height, 1);
		});
	}

	test("keeps the proportions of the approved drawing", () => {
		const desktop = createWireLayout({
			width: 688,
			height: 968,
			compact: false,
		});
		const phone = createWireLayout({ width: 390, height: 489, compact: true });

		expect(desktop).toMatchObject({ width: 688, height: 968 });
		expect(desktop.owl.x).toBe(474);
		expect(phone).toMatchObject({ width: 390, height: 489 });
		expect(phone.owl.x).toBe(268);
	});

	test("draws the same neighborhood on every visit", () => {
		const panel = { width: 688, height: 968, compact: false };
		const first = createWireLayout(panel);
		const second = createWireLayout(panel);

		expect(second.neighborhood).toEqual(first.neighborhood);
		expect(second.tangle).toEqual(first.tangle);
	});
});
