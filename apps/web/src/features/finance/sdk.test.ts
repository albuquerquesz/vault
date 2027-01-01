import { expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import { financeSdk } from "./sdk";

const month = "2026-12";
const today = "2026-12-18";

const WRITES = {
	"create expense": financeSdk.createExpenseMutationOptions,
	"create transaction": financeSdk.createManualTransactionMutationOptions,
	"delete transactions": financeSdk.deleteExpensesMutationOptions,
	"hide transactions": financeSdk.hideTransactionsMutationOptions,
};

test.each(Object.entries(WRITES))("%s refreshes bills and projection", async (_, getOptions) => {
	const client = new QueryClient();
	const affected = [
		["transactions", month],
		["expenses", month],
		["spendingGoal", month, today],
		["recurring", "month", month],
		["projection", 3],
	];
	const untouched = ["goals"];
	for (const key of [...affected, untouched]) client.setQueryData(key, {});

	await getOptions(month, client, today).onSuccess();

	const isStale = (key: unknown[]) => client.getQueryState(key)?.isInvalidated;
	expect(affected.map(isStale)).toEqual(affected.map(() => true));
	expect(isStale(untouched)).toBe(false);
});
