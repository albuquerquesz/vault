import type { CategoryLimit, CategoryLimitStatus } from "./category-limits.js";
import type { CategorySpending, SpendingTransaction } from "./category-spending.js";

/**
 * The same cases for the rule here and its copy in the web
 * (`apps/web/src/features/finance/spending.ts`), so that one cannot change alone.
 * Only the tests of both sides import it.
 */
export type SpendingCase = {
	name: string;
	transactions: SpendingTransaction[];
	limits: CategoryLimit[];
	/** Spending of the month, as in the monthly ceiling. */
	total: number;
	/** From the largest to the smallest. */
	categories: CategorySpending[];
	limitResults: Pick<CategoryLimitStatus, "category" | "remaining" | "isOver">[];
};

const purchase = (amount: number, category: string): SpendingTransaction => ({
	amount: -amount,
	category,
	kind: "expense",
	isRefund: false,
	source: "pluggy",
});
const income = (amount: number, category: string): SpendingTransaction => ({
	...purchase(-amount, category),
	kind: "income",
});
const refund = (amount: number, category: string): SpendingTransaction => ({
	...income(amount, category),
	isRefund: true,
});
const cash = (amount: number, category: string): SpendingTransaction => ({
	...purchase(amount, category),
	source: "cash",
});

export const SPENDING_CASES: SpendingCase[] = [
	{
		name: "nothing in the month",
		transactions: [],
		limits: [{ category: "Compras", targetAmount: 600 }],
		total: 0,
		categories: [],
		limitResults: [{ category: "Compras", remaining: 600, isOver: false }],
	},
	{
		name: "refund in the category of the purchase",
		transactions: [
			purchase(604.4, "Compras"),
			purchase(4644.65, "Mercado"),
			refund(500, "Compras"),
			income(9000, "Salário"),
		],
		limits: [{ category: "Compras", targetAmount: 600 }],
		total: 4749.05,
		categories: [
			{ category: "Mercado", amount: 4644.65 },
			{ category: "Compras", amount: 104.4 },
		],
		limitResults: [{ category: "Compras", remaining: 495.6, isOver: false }],
	},
	{
		name: "refund in another category",
		transactions: [purchase(700, "Compras"), refund(500, "Casa")],
		limits: [
			{ category: "Compras", targetAmount: 600 },
			{ category: "Casa", targetAmount: 100 },
		],
		total: 200,
		categories: [
			{ category: "Compras", amount: 700 },
			{ category: "Casa", amount: -500 },
		],
		limitResults: [
			{ category: "Compras", remaining: -100, isOver: true },
			{ category: "Casa", remaining: 100, isOver: false },
		],
	},
	{
		name: "refunds above everything the bank has, with a manual expense",
		transactions: [purchase(50, "Compras"), refund(200, "Compras"), cash(30, "Lazer")],
		limits: [{ category: "Compras", targetAmount: 600 }],
		total: 30,
		categories: [
			{ category: "Lazer", amount: 30 },
			{ category: "Compras", amount: -150 },
		],
		limitResults: [{ category: "Compras", remaining: 600, isOver: false }],
	},
	{
		name: "bank refund and manual expense in the same category",
		transactions: [refund(100, "Compras"), cash(150, "Compras")],
		limits: [],
		total: 150,
		categories: [{ category: "Compras", amount: 50 }],
		limitResults: [],
	},
	{
		name: "names that only differ by case and accents",
		transactions: [
			purchase(400, "Alimentação"),
			cash(300, "alimentacao"),
			refund(50, "ALIMENTAÇÃO"),
		],
		limits: [{ category: "alimentação", targetAmount: 600 }],
		total: 650,
		categories: [{ category: "Alimentação", amount: 650 }],
		limitResults: [{ category: "alimentação", remaining: -50, isOver: true }],
	},
	{
		name: "fully refunded, and cents that do not fit in binary",
		transactions: [
			purchase(80, "Compras"),
			refund(80, "Compras"),
			purchase(0.1, "Café"),
			purchase(0.2, "Café"),
		],
		limits: [{ category: "Café", targetAmount: 0.3 }],
		total: 0.3,
		categories: [
			{ category: "Café", amount: 0.3 },
			{ category: "Compras", amount: 0 },
		],
		limitResults: [{ category: "Café", remaining: 0, isOver: false }],
	},
];
