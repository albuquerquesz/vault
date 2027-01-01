"use client";

import { Link } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import { Skeleton } from "@vault/ui/components/skeleton";
import { cn } from "@vault/ui/lib/utils";
import { ArrowDownLeftIcon, ArrowUpRightIcon } from "lucide-react";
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
import { formatDueIn, getPendingBills, sumAmounts } from "./bills-notice";

export function DueBillsPanel({
	items,
	isError,
	onRetry,
}: {
	items: RecurringOccurrence[] | undefined;
	isError: boolean;
	onRetry: () => void;
}) {
	const pending = getPendingBills(items ?? []);

	return (
		<Panel
			action={pending.length > 0 ? <Money value={sumAmounts(pending)} /> : null}
			title="A vencer"
		>
			<DueBillsList isError={isError} isPending={!items} onRetry={onRetry} pending={pending} />
		</Panel>
	);
}

function DueBillsList({
	pending,
	isPending,
	isError,
	onRetry,
}: {
	pending: RecurringOccurrence[];
	isPending: boolean;
	isError: boolean;
	onRetry: () => void;
}) {
	const today = getToday();

	if (isError) {
		return <SectionError message="Não foi possível carregar as contas." onRetry={onRetry} />;
	}
	if (isPending) return <div className="mt-3"><ListSkeleton /></div>;
	if (pending.length === 0) {
		return <p className="mt-1.5 text-muted-foreground">Nenhuma conta pendente neste mês.</p>;
	}

	return (
		<ul className="mt-1 -mb-2 divide-y divide-border">
			{pending.map((bill) => (
				<li className="flex min-h-[58px] items-center gap-3 py-1.5" key={bill.id}>
					<DateTile
						day={getDayOf(bill.dueDate)}
						month={formatShortMonthName(getMonthOf(bill.dueDate))}
					/>
					<RowText
						detail={formatDueIn(bill.dueDate, today)}
						detailClassName={bill.dueDate < today ? "text-destructive" : undefined}
						title={bill.name}
					/>
					<Money value={bill.amount} />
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
