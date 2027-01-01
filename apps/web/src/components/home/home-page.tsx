"use client";

import { Button } from "@vault/ui/components/button";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { ErrorPanel } from "@/components/shared/empty-panel";
import { getMonthOf, getToday } from "@/components/shared/finance-dates";
import { CreateTransactionSheet } from "@/components/transactions-page/create-transaction-sheet";
import { useRecurringMonth } from "@/features/finance/recurring-sdk";
import {
	useFinanceMonthlyBills,
	useFinanceTransactions,
	useMonthlySpendingGoal,
} from "@/features/finance/sdk";
import { formatApiError } from "@/utils/api";
import { BillsGreeting } from "./bills-greeting";
import { getBillsNotice, getOpenCardBills } from "./bills-notice";
import { CategoryPanel } from "./category-panel";
import { DueBillsPanel, LatestTransactionsPanel, MonthMovementPanel } from "./month-panels";
import { SpendingHero } from "./spending-hero";

export function HomePage() {
	const today = getToday();
	const [month, setMonth] = useState(() => getMonthOf(today));
	const [isCreating, setIsCreating] = useState(false);
	const transactions = useFinanceTransactions(month);
	const goal = useMonthlySpendingGoal(month);
	const recurring = useRecurringMonth(month);
	const monthlyBills = useFinanceMonthlyBills(month);
	const cardBills = monthlyBills.data ? getOpenCardBills(monthlyBills.data.items) : undefined;
	// Waits for the card bills, so that it never says "all paid" and then takes it back.
	const notice =
		month === getMonthOf(today) && recurring.data && (cardBills || monthlyBills.isError)
			? getBillsNotice(recurring.data.items, cardBills ?? null, today)
			: null;
	const isOffline = transactions.isError && goal.isError && recurring.isError;

	return (
		<>
			<PageHeader
				action={{ label: "Nova transação", onClick: () => setIsCreating(true) }}
				month={month}
				onMonthChange={setMonth}
				title="Início"
			/>
			<CreateTransactionSheet month={month} onOpenChange={setIsCreating} open={isCreating} />
			{isOffline ? (
				<ErrorPanel
					description={formatApiError(transactions.error)}
					title="Não deu para carregar o seu mês"
				>
					<Button
						onClick={() => {
							transactions.refetch();
							goal.refetch();
							recurring.refetch();
							monthlyBills.refetch();
						}}
					>
						Tentar de novo
					</Button>
				</ErrorPanel>
			) : (
				<div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_404px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-4">
					<div className="grid min-w-0 gap-3 lg:col-start-1 lg:gap-4">
						{notice ? (
							<BillsGreeting hasTarget={goal.data?.targetAmount != null} notice={notice} />
						) : null}
						<SpendingHero
							month={month}
							onMonthChange={setMonth}
							transactions={transactions.data}
						/>
					</div>
					<div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
						<CategoryPanel
							isError={transactions.isError}
							month={month}
							onRetry={() => transactions.refetch()}
							transactions={transactions.data}
						/>
					</div>
					<div className="grid min-w-0 items-start gap-3 lg:col-start-1 lg:gap-4 xl:grid-cols-2">
						<div className="grid min-w-0 gap-3 lg:gap-4">
							<div className="min-w-0 lg:order-2">
								<DueBillsPanel
									cards={{
										items: cardBills,
										isError: monthlyBills.isError,
										onRetry: () => monthlyBills.refetch(),
									}}
									recurring={{
										items: recurring.data?.items,
										isError: recurring.isError,
										onRetry: () => recurring.refetch(),
									}}
								/>
							</div>
							<MonthMovementPanel month={month} />
						</div>
						<LatestTransactionsPanel
							isError={transactions.isError}
							onRetry={() => transactions.refetch()}
							transactions={transactions.data}
						/>
					</div>
				</div>
			)}
		</>
	);
}
