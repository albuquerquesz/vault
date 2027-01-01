import { expect, test } from "bun:test";
import { getChangePeriod } from "./change-period";

test("getChangePeriod only says \"no mês\" for months in a row", () => {
	expect(getChangePeriod("2026-11", "2026-12")).toBe("no mês");
	expect(getChangePeriod("2026-12", "2027-01")).toBe("no mês");
	expect(getChangePeriod("2026-09", "2026-12")).toBe("desde setembro");
	expect(getChangePeriod("2026-10", "2027-01")).toBe("desde outubro de 2026");
});
