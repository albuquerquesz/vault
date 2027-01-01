import { expect, test } from "bun:test";
import { getMascotExpression } from "./mascot-expression";

test("the owl is calm on ordinary days, alert on problems and satisfied on good news", () => {
	expect(getMascotExpression("daily")).toBe("calm");
	expect(getMascotExpression("error")).toBe("alert");
	expect(getMascotExpression("warning")).toBe("alert");
	expect(getMascotExpression("goal-completed")).toBe("satisfied");
	expect(getMascotExpression("all-clear")).toBe("satisfied");
});
