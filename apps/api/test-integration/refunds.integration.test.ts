import { beforeEach, describe, expect, test } from "bun:test";
import dayjs from "dayjs";
import { eq } from "drizzle-orm";
import { db } from "../src/db/index.js";
import {
	pluggyAccounts,
	pluggyItems,
	pluggyTransactions,
	pushSubscription,
	user,
} from "../src/db/schema/index.js";
import { encryptSecret } from "../src/lib/secret-crypto.js";
import type { CategoryLimitStatus } from "../src/services/category-limits.js";
import type { ChartPoint } from "../src/services/charts.js";
import { sendPaceAlertForUser } from "../src/services/pace-alert-dispatch.js";
import { api, resetDatabase, TEST_USER_ID } from "./helpers.js";

beforeEach(resetDatabase);

const MONTH = "2026-03";

type CardRow = {
	description: string;
	/** As Pluggy sends it for a card: positive is a purchase, negative a refund. */
	amount: number;
	category: string;
	date?: string;
};

/** A card with the given transactions; returns their ids in the same order. */
async function seedCard(rows: CardRow[]) {
	const [item] = await db
		.insert(pluggyItems)
		.values({ userId: TEST_USER_ID, pluggyItemId: "pi-1", provider: "Teste" })
		.returning();
	const [card] = await db
		.insert(pluggyAccounts)
		.values({ pluggyItemId: item!.id, pluggyAccountId: "pa-1", type: "CREDIT", name: "Cartão" })
		.returning();
	const inserted = await db
		.insert(pluggyTransactions)
		.values(
			rows.map((row, index) => ({
				pluggyItemId: item!.id,
				pluggyAccountId: card!.id,
				pluggyTransactionId: `pt-${index}`,
				date: row.date ?? `${MONTH}-08`,
				amount: row.amount.toFixed(2),
				description: row.description,
				category: row.category,
			})),
		)
		.returning();
	return inserted.map((row) => row.id);
}

const setLimit = (category: string, targetAmount: number) =>
	api("POST", "/category-limits", { month: MONTH, category, targetAmount });

const getLimits = async (month = MONTH) =>
	(await api<{ limits: CategoryLimitStatus[] }>("GET", `/category-limits?month=${month}`)).json
		.limits;

const getGoalSpent = async (month = MONTH) =>
	(await api<{ spent: number }>("GET", `/spending-goal?month=${month}&today=${month}-10`)).json
		.spent;

type SpendingChart = { data: ChartPoint[]; credits?: ChartPoint[]; total: number; svg: string };

const getChart = async (metric = "spending_by_category", month = MONTH) =>
	(await api<SpendingChart>("GET", `/chart?metric=${metric}&month=${month}`)).json;

const sumPoints = (points: ChartPoint[] = []) =>
	points.reduce((sum, point) => sum + point.value, 0);

/** Every category, drawn or not, adds up to what the monthly ceiling counts. */
async function expectSameSpending(spent: number, month = MONTH) {
	const chart = await getChart("spending_by_category", month);
	expect(await getGoalSpent(month)).toBeCloseTo(spent, 2);
	expect(chart.total).toBe(spent);
	expect(sumPoints(chart.data) + sumPoints(chart.credits)).toBeCloseTo(spent, 2);
	expect((await getChart("spending_by_day", month)).total).toBe(spent);
}

describe("estorno no gasto por categoria", () => {
	test("abate da categoria e bate com o teto do mês", async () => {
		await setLimit("Compras", 600);
		await seedCard([
			{ description: "LOJA", amount: 604.4, category: "Compras" },
			{ description: "MERCADO", amount: 4644.65, category: "Mercado" },
			{ description: "LOJA", amount: -500, category: "Compras" },
		]);

		expect(await getLimits()).toEqual([
			{
				category: "Compras",
				targetAmount: 600,
				spent: 104.4,
				remaining: 495.6,
				percentUsed: 17.4,
				isOver: false,
			},
		]);
		expect((await getChart()).data).toEqual([
			{ label: "Mercado", value: 4644.65 },
			{ label: "Compras", value: 104.4 },
		]);
		await expectSameSpending(4749.05);
	});

	test("a lista marca o estorno e continua mostrando como entrada", async () => {
		await seedCard([
			{ description: "LOJA", amount: 80, category: "Compras" },
			{ description: "LOJA", amount: -30, category: "Compras" },
		]);
		await api("POST", "/transactions/manual", {
			kind: "income",
			date: `${MONTH}-09`,
			amount: 1000,
			category: "Salário",
		});
		const { json } = await api<{ amount: number; kind: string; isRefund: boolean }[]>(
			"GET",
			`/transactions?month=${MONTH}`,
		);
		expect(
			json.map(({ amount, kind, isRefund }) => ({ amount, kind, isRefund })),
		).toEqual([
			{ amount: 1000, kind: "income", isRefund: false },
			{ amount: -80, kind: "expense", isRefund: false },
			{ amount: 30, kind: "income", isRefund: true },
		]);
	});

	test("em categoria diferente da compra, abate da categoria do estorno", async () => {
		await setLimit("Compras", 600);
		await setLimit("Outros", 100);
		await seedCard([
			{ description: "LOJA", amount: 700, category: "Compras" },
			{ description: "LOJA", amount: -500, category: "Outros" },
		]);

		expect(await getLimits()).toMatchObject([
			{ category: "Compras", spent: 700, remaining: -100, isOver: true },
			{ category: "Outros", spent: -500, remaining: 100, percentUsed: 0, isOver: false },
		]);
		const chart = await getChart();
		expect(chart.data).toEqual([{ label: "Compras", value: 700 }]);
		expect(chart.credits).toEqual([{ label: "Outros", value: -500 }]);
		// The middle of the donut shows the month, not the sum of the slices.
		expect(chart.svg.replace(/\s/g, " ")).toContain(">R$ 200,00</text>");
		await expectSameSpending(200);
	});

	test("maior que todo o gasto do mês: o teto para em zero e nada quebra", async () => {
		await setLimit("Compras", 600);
		await seedCard([
			{ description: "LOJA", amount: 50, category: "Compras" },
			{ description: "LOJA", amount: -200, category: "Compras" },
		]);

		expect(await getLimits()).toMatchObject([
			{ spent: -150, remaining: 600, percentUsed: 0, isOver: false },
		]);
		expect(await getGoalSpent()).toBe(0);
		const chart = await getChart();
		expect(chart).toMatchObject({
			data: [],
			credits: [{ label: "Compras", value: -150 }],
			total: 0,
		});
		expect(chart.svg).toContain("Sem dados no período");
	});

	test("de compra de outro mês, abate do mês em que o estorno entrou", async () => {
		await seedCard([
			{ description: "LOJA", amount: 500, category: "Compras", date: "2026-02-20" },
			{ description: "LOJA", amount: -500, category: "Compras" },
			{ description: "MERCADO", amount: 800, category: "Mercado" },
		]);

		await expectSameSpending(500, "2026-02");
		await expectSameSpending(300);
		expect((await getChart()).credits).toEqual([{ label: "Compras", value: -500 }]);
	});

	test("compra ocultada sai da categoria e o estorno dela continua, como no teto", async () => {
		await setLimit("Compras", 600);
		const [hidden] = await seedCard([
			{ description: "LOJA", amount: 604.4, category: "Compras" },
			{ description: "LOJA", amount: 300, category: "Compras" },
			{ description: "MERCADO", amount: 400, category: "Mercado" },
			{ description: "LOJA", amount: -100, category: "Compras" },
		]);
		expect((await api("POST", "/transactions/hide", { ids: [hidden] })).json).toEqual({
			hidden: 1,
		});

		expect(await getLimits()).toMatchObject([{ spent: 200, remaining: 400 }]);
		await expectSameSpending(600);
	});

	test("a despesa manual soma na categoria junto com o banco", async () => {
		await setLimit("compras", 600);
		await seedCard([
			{ description: "LOJA", amount: 300, category: "Compras" },
			{ description: "LOJA", amount: -100, category: "Compras" },
		]);
		await api("POST", "/transactions/manual", {
			kind: "expense",
			date: `${MONTH}-09`,
			amount: 50,
			category: "COMPRAS",
		});

		expect(await getLimits()).toMatchObject([{ spent: 250 }]);
		expect((await getChart()).data).toHaveLength(1);
		await expectSameSpending(250);
	});

	test("o total de uma tag abate o estorno que leva a mesma tag", async () => {
		const ids = await seedCard([
			{ description: "HOTEL", amount: 900, category: "Viagem" },
			{ description: "HOTEL", amount: -200, category: "Viagem" },
		]);
		const tag = (await api<{ id: string }>("POST", "/tags", { name: "Lisboa" })).json;
		await api("POST", "/transactions/tag", { ids, tagId: tag.id });

		const total = await api("GET", `/tags/${tag.id}/total?from=${MONTH}-01&to=${MONTH}-31`);
		expect(total.json).toMatchObject({ spent: 700, transactions: 2 });
	});

	test("o alerta de categoria usa o gasto líquido", async () => {
		await db
			.update(user)
			.set({ settings: { paceAlertsEnabled: true } })
			.where(eq(user.id, TEST_USER_ID));
		await db.insert(pushSubscription).values({
			endpointHash: "hash-1",
			userId: TEST_USER_ID,
			secret: encryptSecret(JSON.stringify({ endpoint: "https://push.test/1" })),
		});
		await setLimit("Compras", 600);
		const [, refundId] = await seedCard([
			{ description: "LOJA", amount: 604.4, category: "Compras" },
			{ description: "LOJA", amount: -500, category: "Compras" },
		]);
		const payloads: string[] = [];
		const run = () =>
			sendPaceAlertForUser({
				userId: TEST_USER_ID,
				now: dayjs("2026-03-10T18:00:00Z"),
				send: async (_subscription, payload) => {
					payloads.push(payload);
				},
			});

		expect(await run()).toMatchObject({ sent: 0, skipped: "nothing_due" });

		// Without the refund the same purchase is over the limit.
		await db.delete(pluggyTransactions).where(eq(pluggyTransactions.id, refundId!));
		expect(await run()).toMatchObject({ sent: 1 });
		expect(payloads[0]).toContain("Compras passou do limite do mês.");
	});
});

test("gasto por dia abate o estorno no dia em que ele entra", async () => {
	await seedCard([
		{ description: "LOJA", amount: 100, category: "Compras", date: `${MONTH}-02` },
		{ description: "LOJA", amount: -60, category: "Compras", date: `${MONTH}-04` },
	]);
	const chart = await getChart("spending_by_day");
	expect(chart.data[1]).toEqual({ label: "2", value: 100 });
	expect(chart.data[3]).toEqual({ label: "4", value: -60 });
	expect(chart.total).toBe(40);
});
