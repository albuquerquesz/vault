const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Month from the address bar; anything else counts as absent. */
export function parseMonthSearch<Value>(value: Value) {
	return typeof value === "string" && MONTH_PATTERN.test(value) ? value : undefined;
}
