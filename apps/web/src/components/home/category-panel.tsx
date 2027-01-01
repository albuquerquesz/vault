"use client";

import { cn } from "@vault/ui/lib/utils";
import { TagsIcon } from "lucide-react";
import { useMemo } from "react";
import { CategoryTile, getCategoryStyle, getToneColor } from "@/components/shared/category-visual";
import { Money } from "@/components/shared/money";
import { ListSkeleton, SectionError } from "@/components/shared/page-state";
import {
	IconTile,
	Panel,
	PanelLink,
	RowText,
	SegmentedBar,
} from "@/components/shared/panels";
import { useCategoryLimits } from "@/features/finance/categories-sdk";
import type { FinanceTransaction } from "@/features/finance/sdk";
import { getTotalSpending } from "@/features/finance/spending";
import {
	type CategorySpending,
	getCategorySpending,
	getLimitLeft,
	groupSmallCategories,
} from "./category-spending";

const STATUS_CLASS = {
	none: undefined,
	ok: undefined,
	close: "text-warning",
	over: "text-destructive",
};

function LimitText({ amount, limit, status }: CategorySpending) {
	if (limit === null) return "Sem limite";
	return (
		<>
			{status === "over" ? "Passou " : "Restam "}
			<Money value={Math.abs(getLimitLeft(amount, limit))} />
		</>
	);
}

function getShareText({ amount, percent }: Pick<CategorySpending, "amount" | "percent">) {
	if (amount < 0) return "Mais estornos que gastos";
	return percent === null ? null : `${Math.round(percent)}% do total`;
}

function CategoryRow({ item }: { item: CategorySpending }) {
	const isOver = item.status === "over";
	const used =
		item.limit === null
			? 0
			: Math.min((Math.max(item.amount, 0) / item.limit) * 100, 100);

	return (
		<li className="flex min-h-14 items-center gap-3 py-2">
			<CategoryTile category={item.category} />
			<span className="min-w-0 flex-1">
				<span className="block truncate leading-tight font-semibold">{item.category}</span>
				{item.limit === null ? null : (
					<span
						aria-hidden="true"
						className="my-1.5 block h-[5px] overflow-hidden rounded-full bg-muted max-lg:hidden"
					>
						<span
							className="block h-full rounded-full"
							style={{
								width: `${used}%`,
								background: isOver
									? "var(--destructive)"
									: getToneColor(getCategoryStyle(item.category).tone),
							}}
						/>
					</span>
				)}
				<span
					className={cn(
						"mt-0.5 block text-[0.8125rem] text-muted-foreground",
						STATUS_CLASS[item.status],
					)}
				>
					<LimitText {...item} />
				</span>
			</span>
			<span className="shrink-0 text-right">
				<Money value={item.amount} />
				<span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">
					{item.limit === null ? (
						getShareText(item)
					) : (
						<>
							de <Money value={item.limit} />
						</>
					)}
				</span>
			</span>
		</li>
	);
}

export function CategoryPanel({
	month,
	transactions,
	isError,
	onRetry,
}: {
	month: string;
	transactions: FinanceTransaction[] | undefined;
	isError: boolean;
	onRetry: () => void;
}) {
	// Without the limits the list still shows where the money went.
	const limits = useCategoryLimits(month);
	const categories = useMemo(
		() => getCategorySpending(transactions ?? [], limits.data?.limits ?? []),
		[transactions, limits.data],
	);

	return (
		<Panel action={<PanelLink to="/categories">Ver limites</PanelLink>} title="Para onde foi">
			<div className="mt-1">
				<CategoryList
					categories={categories}
					isError={isError}
					isPending={!transactions}
					onRetry={onRetry}
					total={getTotalSpending(transactions ?? [])}
				/>
			</div>
		</Panel>
	);
}

function CategoryList({
	categories,
	total,
	isPending,
	isError,
	onRetry,
}: {
	categories: CategorySpending[];
	total: number;
	isPending: boolean;
	isError: boolean;
	onRetry: () => void;
}) {
	if (isError) {
		return <SectionError message="Não foi possível carregar os gastos." onRetry={onRetry} />;
	}
	if (isPending) return <div className="mt-3"><ListSkeleton rows={5} /></div>;
	if (categories.length === 0) {
		return <p className="text-muted-foreground">Nenhuma despesa neste mês.</p>;
	}

	const { main, rest } = groupSmallCategories(categories);
	// A category with a credit has no segment.
	const segments = [
		...main.map((item) => ({
			label: item.category,
			value: item.amount,
			color: getToneColor(getCategoryStyle(item.category).tone),
		})),
		{ label: "Outras", value: rest?.positiveAmount ?? 0, color: "var(--tick)" },
	].filter(({ value }) => value > 0);

	return (
		<>
			<p className="text-[1.5625rem] leading-tight tracking-[-0.02em]">
				<Money value={total} />
			</p>
			<SegmentedBar
				className="mt-3 mb-1.5"
				hasPercent={categories.every(({ percent }) => percent !== null)}
				segments={segments}
			/>
			<ul className="-mb-2 divide-y divide-border">
				{main.map((item) => (
					<CategoryRow item={item} key={item.category} />
				))}
				{rest ? (
					<li className="flex min-h-14 items-center gap-3 py-2">
						<IconTile className="text-muted-foreground" icon={TagsIcon} />
						<RowText
							detail={getShareText(rest)}
							title={`Outras ${rest.count} categorias`}
						/>
						<Money value={rest.amount} />
					</li>
				) : null}
			</ul>
		</>
	);
}
