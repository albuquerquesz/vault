"use client";

import { Button } from "@vault/ui/components/button";
import { Skeleton } from "@vault/ui/components/skeleton";
import { cn } from "@vault/ui/lib/utils";
import { CalendarDaysIcon, SearchIcon, SlidersHorizontalIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { ErrorPanel } from "@/components/shared/empty-panel";
import { formatMonthName, getMonthOf, getToday } from "@/components/shared/finance-dates";
import { ListSkeleton } from "@/components/shared/page-state";
import { Panel } from "@/components/shared/panels";
import { type FinanceTransaction, useFinanceTransactions } from "@/features/finance/sdk";
import { useIsDesktop } from "@/hooks/use-media-query";
import { formatApiError } from "@/utils/api";
import { CreateTransactionSheet } from "./create-transaction-sheet";
import { FilterSheet, QuickFilters } from "./transactions-filters";
import { TransactionsHero } from "./transactions-hero";
import { TransactionsList } from "./transactions-list";
import {
	collectFilterOptions,
	countFilters,
	EMPTY_TRANSACTIONS_FILTERS,
	filterTransactions,
	type TransactionsFilters,
} from "./utils";

const GRID_CLASS =
	"grid min-w-0 gap-3 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-4 xl:grid-cols-[480px_minmax(0,1fr)]";

function TransactionsLoading() {
	return (
		<div aria-busy="true" className={GRID_CLASS}>
			<Panel className="rounded-3xl">
				<div className="space-y-3">
					<Skeleton className="h-5 w-44" />
					<Skeleton className="h-14 w-60" />
					<Skeleton className="h-[150px] w-full lg:h-[236px]" />
				</div>
			</Panel>
			<Panel>
				<ListSkeleton rows={8} />
			</Panel>
		</div>
	);
}

function NoTransactions({
	month,
	isFiltering,
	onClear,
}: {
	month: string;
	isFiltering: boolean;
	onClear: () => void;
}) {
	return (
		<div className="grid justify-items-center gap-1.5 px-2 py-12 text-center">
			<p className="font-semibold">
				{isFiltering
					? "Nenhum resultado para essa busca"
					: `Nenhuma transação em ${formatMonthName(month)}`}
			</p>
			<p className="max-w-[44ch] text-[0.9375rem] text-pretty text-muted-foreground">
				{isFiltering
					? "Limpe a busca ou os filtros para ver a lista toda."
					: "O que o banco enviar ou você registrar aparece aqui."}
			</p>
			{isFiltering ? (
				<Button className="mt-3" onClick={onClear} variant="outline">
					Limpar filtros
				</Button>
			) : null}
		</div>
	);
}

function TransactionsContent({
	month,
	onMonthChange,
	transactions,
	searchQuery,
	onSearchQueryChange,
	filters,
	onFiltersChange,
}: {
	month: string;
	onMonthChange: (month: string) => void;
	transactions: FinanceTransaction[];
	searchQuery: string;
	onSearchQueryChange: (searchQuery: string) => void;
	filters: TransactionsFilters;
	onFiltersChange: (filters: TransactionsFilters) => void;
}) {
	const isDesktop = useIsDesktop();
	const [isFilterOpen, setIsFilterOpen] = useState(false);
	const options = useMemo(() => collectFilterOptions(transactions), [transactions]);
	const shown = useMemo(
		() => filterTransactions(transactions, filters, searchQuery),
		[transactions, filters, searchQuery],
	);
	const buttonCount = isDesktop ? filters.dates.length : countFilters(filters);
	const isFiltering = countFilters(filters) > 0 || searchQuery.trim() !== "";

	function clear() {
		onSearchQueryChange("");
		onFiltersChange(EMPTY_TRANSACTIONS_FILTERS);
	}

	return (
		<div className={GRID_CLASS}>
			<div className="grid min-w-0 gap-3 lg:gap-4">
				<TransactionsHero
					isFiltering={isFiltering}
					month={month}
					onMonthChange={onMonthChange}
					transactions={shown}
				/>
				<QuickFilters filters={filters} onChange={onFiltersChange} options={options} />
			</div>
			<Panel>
				<div className="flex flex-wrap items-center gap-2">
					<h2 className="mr-auto text-[1.1875rem] font-[750] tracking-[-0.02em] max-lg:sr-only">
						Movimentações
					</h2>
					<label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg bg-muted px-3 text-muted-foreground focus-within:outline-2 focus-within:outline-ring lg:max-w-[280px]">
						<SearchIcon aria-hidden="true" className="size-5 shrink-0" />
						<input
							aria-label="Buscar por nota ou categoria"
							className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
							onChange={(event) => onSearchQueryChange(event.target.value)}
							placeholder="Nota ou categoria"
							type="search"
							value={searchQuery}
						/>
					</label>
					<Button
						aria-label={isDesktop ? undefined : "Filtrar transações"}
						className={cn(
							"px-3.5",
							buttonCount > 0 &&
								"border-transparent bg-brand-soft text-brand-text hover:bg-brand-soft hover:text-brand-text dark:border-transparent dark:bg-brand-soft dark:hover:bg-brand-soft",
						)}
						onClick={() => setIsFilterOpen(true)}
						variant="outline"
					>
						{isDesktop ? (
							<>
								<CalendarDaysIcon className="size-[18px]" /> Data
							</>
						) : (
							<SlidersHorizontalIcon className="size-5" />
						)}
						{buttonCount > 0 ? <span>{buttonCount}</span> : null}
					</Button>
					{isFiltering ? (
						<Button className="max-lg:hidden" onClick={clear} variant="ghost">
							Limpar
						</Button>
					) : null}
				</div>
				{shown.length > 0 ? (
					<TransactionsList
						key={`${searchQuery}-${JSON.stringify(filters)}`}
						transactions={shown}
					/>
				) : (
					<NoTransactions isFiltering={isFiltering} month={month} onClear={clear} />
				)}
			</Panel>
			<FilterSheet
				appliedFilters={filters}
				groups={isDesktop ? ["dates"] : ["accounts", "categories", "dates"]}
				onApply={onFiltersChange}
				onOpenChange={setIsFilterOpen}
				open={isFilterOpen}
				options={options}
			/>
		</div>
	);
}

export function TransactionsPage() {
	const [month, setMonth] = useState(() => getMonthOf(getToday()));
	const [isCreating, setIsCreating] = useState(false);
	// Kept here, above the loading state, so that changing the month does not clear them.
	const [searchQuery, setSearchQuery] = useState("");
	const [filters, setFilters] = useState(EMPTY_TRANSACTIONS_FILTERS);
	const query = useFinanceTransactions(month);

	return (
		<>
			<PageHeader
				action={{ label: "Nova transação", onClick: () => setIsCreating(true) }}
				month={month}
				onMonthChange={setMonth}
				title="Transações"
			/>
			<CreateTransactionSheet month={month} onOpenChange={setIsCreating} open={isCreating} />
			{query.isPending ? <TransactionsLoading /> : null}
			{query.isError ? (
				<ErrorPanel
					description={formatApiError(query.error)}
					title="Não deu para abrir as transações"
				>
					<Button onClick={() => query.refetch()}>Tentar de novo</Button>
				</ErrorPanel>
			) : null}
			{query.isSuccess ? (
				<TransactionsContent
					filters={filters}
					month={month}
					onFiltersChange={setFilters}
					onMonthChange={setMonth}
					onSearchQueryChange={setSearchQuery}
					searchQuery={searchQuery}
					transactions={query.data}
				/>
			) : null}
		</>
	);
}
