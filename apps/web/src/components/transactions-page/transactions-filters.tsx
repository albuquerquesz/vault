"use client";

import { Button } from "@vault/ui/components/button";
import { useState } from "react";
import { formatDayHeading } from "@/components/shared/finance-dates";
import { Panel } from "@/components/shared/panels";
import { TaskSheet } from "@/components/shared/task-sheet";
import {
	type collectFilterOptions,
	EMPTY_TRANSACTIONS_FILTERS,
	type FilterKey,
	isFilterSelected,
	type TransactionsFilters,
	toggleFilter,
} from "./utils";

type FilterOptions = ReturnType<typeof collectFilterOptions>;

const FILTER_LABEL: Record<FilterKey, string> = {
	accounts: "Conta",
	categories: "Categoria",
	dates: "Data",
};

function FilterGroup({
	filterKey,
	options,
	filters,
	onChange,
}: {
	filterKey: FilterKey;
	options: string[];
	filters: TransactionsFilters;
	onChange: (filters: TransactionsFilters) => void;
}) {
	return (
		<fieldset className="min-w-0">
			<legend className="mb-2 text-sm font-semibold text-muted-foreground">
				{FILTER_LABEL[filterKey]}
			</legend>
			{options.length === 0 ? (
				<p className="text-sm text-muted-foreground">Nada para filtrar neste mês.</p>
			) : (
				<div className="flex flex-wrap gap-2">
					{options.map((option) => (
						<button
							aria-pressed={isFilterSelected(filters, filterKey, option)}
							className="min-h-11 max-w-full min-w-11 truncate rounded-[13px] border border-border px-3.5 text-[0.90625rem] font-semibold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-transparent aria-pressed:bg-brand-soft aria-pressed:text-brand-text dark:border-input"
							key={option}
							onClick={() => onChange(toggleFilter(filters, filterKey, option))}
							type="button"
						>
							{filterKey === "dates" ? formatDayHeading(option) : option}
						</button>
					))}
				</div>
			)}
		</fieldset>
	);
}

/** Chosen filters only take effect on "Aplicar". */
export function FilterSheet({
	open,
	onOpenChange,
	groups,
	options,
	appliedFilters,
	onApply,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	groups: FilterKey[];
	options: FilterOptions;
	appliedFilters: TransactionsFilters;
	onApply: (filters: TransactionsFilters) => void;
}) {
	return (
		<TaskSheet
			onOpenChange={onOpenChange}
			open={open}
			title={groups.length === 1 ? "Filtrar por data" : "Filtrar"}
		>
			<FilterForm
				appliedFilters={appliedFilters}
				groups={groups}
				onApply={(filters) => {
					onApply(filters);
					onOpenChange(false);
				}}
				options={options}
			/>
		</TaskSheet>
	);
}

function FilterForm({
	groups,
	options,
	appliedFilters,
	onApply,
}: {
	groups: FilterKey[];
	options: FilterOptions;
	appliedFilters: TransactionsFilters;
	onApply: (filters: TransactionsFilters) => void;
}) {
	const [draft, setDraft] = useState(appliedFilters);

	return (
		<div className="space-y-5">
			{groups.map((key) => (
				<FilterGroup
					filterKey={key}
					filters={draft}
					key={key}
					onChange={setDraft}
					options={options[key]}
				/>
			))}
			<div className="sticky -bottom-7 -mx-[18px] -mb-7 grid grid-cols-2 gap-2.5 border-t border-border bg-sheet px-[18px] pt-3 pb-6 lg:-bottom-6 lg:-mx-6 lg:-mb-6 lg:px-6">
				<Button
					className="h-[50px]"
					onClick={() => onApply(EMPTY_TRANSACTIONS_FILTERS)}
					variant="outline"
				>
					Limpar tudo
				</Button>
				<Button className="h-[50px]" onClick={() => onApply(draft)}>
					Aplicar
				</Button>
			</div>
		</div>
	);
}

/** Desktop only: account and category always at hand, with immediate effect. */
export function QuickFilters({
	options,
	filters,
	onChange,
}: {
	options: FilterOptions;
	filters: TransactionsFilters;
	onChange: (filters: TransactionsFilters) => void;
}) {
	return (
		<Panel className="max-lg:hidden" title="Filtrar">
			<div className="mt-3 space-y-4">
				<FilterGroup
					filterKey="accounts"
					filters={filters}
					onChange={onChange}
					options={options.accounts}
				/>
				<FilterGroup
					filterKey="categories"
					filters={filters}
					onChange={onChange}
					options={options.categories}
				/>
			</div>
		</Panel>
	);
}
