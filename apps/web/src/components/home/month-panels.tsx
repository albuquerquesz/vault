"use client";

import { Link } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { Skeleton } from "@vault/ui/components/skeleton";
import { cn } from "@vault/ui/lib/utils";
import { ArrowDownLeftIcon, ArrowUpRightIcon, CreditCardIcon } from "lucide-react";
import { maskMonetaryText, useMonetaryVisibility } from "@/components/monetary-visibility";
import { CategoryTile } from "@/components/shared/category-visual";
import {
	formatRecentDay,
	formatShortMonthName,
	getDayOf,
	getMonthOf,
	getToday,
} from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { ListSkeleton, SectionError } from "@/components/shared/page-state";
import {
	DateTile,
	IconTile,
	InfoTile,
	Panel,
	PanelLink,
	RowText,
} from "@/components/shared/panels";
import { isExpenseTransaction } from "@/components/transactions-page/utils";
import type { RecurringOccurrence } from "@/features/finance/recurring-sdk";
import {
	financeSdk,
	type FinanceTransaction,
	getYearMonths,
	useFinancePartialResult,
} from "@/features/finance/sdk";
import { formatDueIn, getPendingBills, type OpenCardBill, sumAmounts } from "./bills-notice";

type DueItem = { id: string; name: string; amount: number; dueDate: string | null };

/** `items` is missing while loading or after an error. */
type DueSource<Item> = { items: Item[] | undefined; isError: boolean; onRetry: () => void };

export function DueBillsPanel({
	recurring,
	cards,
}: {
	recurring: DueSource<RecurringOccurrence>;
	cards: DueSource<OpenCardBill>;
}) {
	const bills = getPendingBills(recurring.items ?? []);
	const cardBills = cards.items ?? [];
	const isLoading =
		(!recurring.items && !recurring.isError) || (!cards.items && !cards.isError);
	const isEmpty = bills.length === 0 && cardBills.length === 0;

	return (
		<Panel
			action={bills.length > 0 ? <Money value={sumAmounts(bills)} /> : null}
			title="A vencer"
		>
			{bills.length > 0 ? <DueList items={bills} /> : null}
			{cardBills.length > 0 ? (
				<section className={cn("mt-3", bills.length > 0 && "border-t border-border pt-3.5")}>
					<div className="flex items-baseline justify-between gap-3">
						<h3 className="font-semibold">
							{cardBills.length === 1 ? "Fatura do cartão" : "Faturas dos cartões"}
						</h3>
						{cardBills.length > 1 ? <Money value={sumAmounts(cardBills)} /> : null}
					</div>
					<p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
						As compras contam no mês em que foram feitas.
					</p>
					<DueList
						items={cardBills.map((bill) => ({ ...bill, name: `Fatura ${bill.name}` }))}
					/>
				</section>
			) : null}
			{isLoading ? (
				<div className="mt-3">
					<ListSkeleton />
				</div>
			) : null}
			{recurring.isError ? (
				<div className="mt-3">
					<SectionError
						message="Não foi possível carregar as contas."
						onRetry={recurring.onRetry}
					/>
				</div>
			) : null}
			{cards.isError ? (
				<div className="mt-3">
					<SectionError
						message="Não foi possível carregar as faturas."
						onRetry={cards.onRetry}
					/>
				</div>
			) : null}
			{isEmpty && !isLoading && !recurring.isError && !cards.isError ? (
				<p className="mt-1.5 text-muted-foreground">
					Nenhuma conta fixa pendente nem fatura fechada em aberto neste mês.
				</p>
			) : null}
		</Panel>
	);
}

function DueList({ items }: { items: DueItem[] }) {
	const today = getToday();

	return (
		<ul className="mt-1 -mb-2 divide-y divide-border">
			{items.map(({ id, name, amount, dueDate }) => (
				<li className="flex min-h-[58px] items-center gap-3 py-1.5" key={id}>
					{dueDate ? (
						<DateTile
							day={getDayOf(dueDate)}
							month={formatShortMonthName(getMonthOf(dueDate))}
						/>
					) : (
						<IconTile className="size-11 rounded-sm" icon={CreditCardIcon} />
					)}
					<RowText
						detail={dueDate ? formatDueIn(dueDate, today) : "sem data de vencimento"}
						detailClassName={dueDate && dueDate < today ? "text-destructive" : undefined}
						title={name}
					/>
					<Money value={amount} />
				</li>
			))}
		</ul>
	);
}

function BalanceLine({
	label,
	value,
	isPending,
}: {
	label: string;
	value: number | null;
	isPending: boolean;
}) {
	return (
		<div className="flex items-baseline justify-between gap-3 text-muted-foreground">
			<span>{label}</span>
			{isPending ? <Skeleton className="h-5 w-24" /> : null}
			{value === null ? null : <Money className="text-foreground" value={value} />}
		</div>
	);
}

export function MonthMovementPanel({ month }: { month: string }) {
	const query = useFinancePartialResult(month);
	const { isVisible } = useMonetaryVisibility();
	const year = month.slice(0, 4);
	const history = useQueries({
		queries: getYearMonths(Number(year))
			.filter((yearMonth) => yearMonth <= month)
			.map((yearMonth) => financeSdk.partialResultOptions(yearMonth)),
	});
	const results = history.flatMap(({ data }) => (data ? [{ amount: data.result }] : []));
	// A partial sum would be a wrong number, so it only shows when complete.
	const yearBalance = results.length === history.length ? sumAmounts(results) : null;

	if (query.isPending) {
		return (
			<Panel title="Movimento do mês">
				<div className="mt-3">
					<ListSkeleton rows={2} />
				</div>
			</Panel>
		);
	}
	if (query.isError) {
		return (
			<Panel title="Movimento do mês">
				<div className="mt-3">
					<SectionError
						message="Não foi possível carregar o movimento do mês."
						onRetry={() => query.refetch()}
					/>
				</div>
			</Panel>
		);
	}

	const { income, spent, result, changePercent } = query.data;
	const change =
		changePercent === null
			? null
			: `${changePercent > 0 ? "+" : ""}${changePercent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

	return (
		<Panel title="Movimento do mês">
			<div className="mt-3 mb-3 grid grid-cols-2 gap-2">
				<InfoTile
					icon={<ArrowDownLeftIcon aria-hidden="true" className="size-[18px] text-positive" />}
					label="Entrou"
				>
					<Money className="text-positive" value={income} />
				</InfoTile>
				<InfoTile
					icon={<ArrowUpRightIcon aria-hidden="true" className="size-[18px]" />}
					label="Gastou"
				>
					<Money value={spent} />
				</InfoTile>
			</div>
			<div className="space-y-1.5">
				<BalanceLine isPending={false} label="Saldo do mês" value={result} />
				{change ? (
					<div className="flex items-baseline justify-between gap-3 text-muted-foreground">
						<span>Em relação ao mês anterior</span>
						<span
							className={cn(
								"font-semibold tabular-nums",
								isVisible && (changePercent ?? 0) < 0 ? "text-destructive" : "text-foreground",
							)}
						>
							{maskMonetaryText(change, isVisible, "••••", "")}
						</span>
					</div>
				) : null}
				<BalanceLine
					isPending={history.some((item) => item.isPending)}
					label={`Acumulado em ${year}`}
					value={yearBalance}
				/>
			</div>
		</Panel>
	);
}

const ROW_CLASS =
	"flex min-h-[58px] items-center gap-3 rounded-sm py-1.5 focus-visible:outline-2 focus-visible:outline-ring";

function TransactionContent({ transaction }: { transaction: FinanceTransaction }) {
	const isIncome = !isExpenseTransaction(transaction);
	return (
		<>
			<CategoryTile category={transaction.category} isIncome={isIncome} />
			<RowText
				detail={formatRecentDay(transaction.date.slice(0, 10))}
				title={transaction.description?.trim() || transaction.category}
			/>
			<Money
				className={cn(isIncome && "text-positive")}
				sign={isIncome ? "+" : ""}
				value={transaction.amount}
			/>
		</>
	);
}

const LATEST_COUNT = 6;

export function LatestTransactionsPanel({
	transactions,
	isError,
	onRetry,
}: {
	transactions: FinanceTransaction[] | undefined;
	isError: boolean;
	onRetry: () => void;
}) {
	return (
		<Panel action={<PanelLink to="/transactions">Ver todas</PanelLink>} title="Últimas transações">
			<LatestTransactionsList
				isError={isError}
				onRetry={onRetry}
				transactions={transactions}
			/>
		</Panel>
	);
}

function LatestTransactionsList({
	transactions,
	isError,
	onRetry,
}: {
	transactions: FinanceTransaction[] | undefined;
	isError: boolean;
	onRetry: () => void;
}) {
	if (isError) {
		return <SectionError message="Não foi possível carregar as transações." onRetry={onRetry} />;
	}
	if (!transactions) return <div className="mt-3"><ListSkeleton rows={5} /></div>;
	if (transactions.length === 0) {
		return <p className="mt-1.5 text-muted-foreground">Nenhuma transação neste mês.</p>;
	}

	const latest = [...transactions]
		.sort((left, right) => right.date.localeCompare(left.date))
		.slice(0, LATEST_COUNT);

	return (
		<ul className="mt-1 -mb-2 [&>li+li]:border-t">
			{latest.map((transaction) => (
				<li className="max-lg:last:nth-6:hidden" key={transaction.id}>
					{transaction.source === "pluggy" ? (
						<Link
							className={cn(ROW_CLASS, "hover:bg-muted/60")}
							params={{ transactionId: transaction.id }}
							to="/transactions/$transactionId"
						>
							<TransactionContent transaction={transaction} />
						</Link>
					) : (
						<div className={ROW_CLASS}>
							<TransactionContent transaction={transaction} />
						</div>
					)}
				</li>
			))}
		</ul>
	);
}
