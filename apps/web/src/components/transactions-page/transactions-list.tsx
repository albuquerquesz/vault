"use client";

import { Link } from "@tanstack/react-router";
import { cn } from "@vault/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { CategoryTile } from "@/components/shared/category-visual";
import { formatDayHeading } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import type { FinanceTransaction } from "@/features/finance/sdk";
import { isExpenseTransaction } from "@/features/finance/spending";
import { useIsDesktop } from "@/hooks/use-media-query";
import { getTransactionAccountKey, groupByDay } from "./utils";

const BATCH_SIZE = 10;

const ROW_CLASS =
	"flex min-h-[58px] w-full items-center gap-3 rounded-sm py-1.5 text-left focus-visible:outline-2 focus-visible:outline-ring lg:min-h-[52px] xl:grid xl:grid-cols-[36px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_130px]";

function RowContent({ transaction }: { transaction: FinanceTransaction }) {
	const isIncome = !isExpenseTransaction(transaction);
	const account = getTransactionAccountKey(transaction);

	return (
		<>
			<CategoryTile
				category={transaction.category}
				className="lg:size-9"
				isIncome={isIncome}
			/>
			<span className="min-w-0 flex-1">
				<span className="block leading-tight font-semibold break-words">
					{transaction.description?.trim() || transaction.category}
				</span>
				<span className="mt-0.5 block truncate text-[0.8125rem] text-muted-foreground xl:hidden">
					{transaction.category} · {account}
				</span>
			</span>
			<span className="truncate text-[0.90625rem] text-muted-foreground max-xl:hidden">
				{transaction.category}
			</span>
			<span className="truncate text-[0.90625rem] text-muted-foreground max-xl:hidden">
				{account}
			</span>
			<Money
				className={cn("shrink-0 text-right", isIncome && "text-positive")}
				sign={isIncome ? "+" : ""}
				value={transaction.amount}
			/>
		</>
	);
}

function TransactionRow({ transaction }: { transaction: FinanceTransaction }) {
	// Cash entries have no bank data to show in the detail.
	if (transaction.source !== "pluggy") {
		return (
			<div className={ROW_CLASS}>
				<RowContent transaction={transaction} />
			</div>
		);
	}
	return (
		<Link
			className={cn(ROW_CLASS, "transition-colors hover:bg-muted/60")}
			params={{ transactionId: transaction.id }}
			to="/transactions/$transactionId"
		>
			<RowContent transaction={transaction} />
		</Link>
	);
}

/** Grows in batches as the end of the list comes into view. */
export function TransactionsList({ transactions }: { transactions: FinanceTransaction[] }) {
	const isDesktop = useIsDesktop();
	const endRef = useRef<HTMLDivElement>(null);
	const [extraCount, setExtraCount] = useState(0);
	const shownCount = (isDesktop ? BATCH_SIZE * 2 : BATCH_SIZE) + extraCount;
	const hasMore = shownCount < transactions.length;
	const ordered = groupByDay(transactions).flatMap((group) => group.items);

	useEffect(() => {
		const end = endRef.current;
		if (!end || !hasMore) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) setExtraCount((count) => count + BATCH_SIZE);
			},
			{ rootMargin: "200px" },
		);
		observer.observe(end);
		return () => observer.disconnect();
	}, [hasMore, shownCount]);

	return (
		<>
			{groupByDay(ordered.slice(0, shownCount)).map(({ date, items }) => (
				<section key={date}>
					<h3 className="pt-[18px] pb-0.5 text-[0.84375rem] font-semibold text-muted-foreground">
						{formatDayHeading(date)}
					</h3>
					<ul className="divide-y divide-border">
						{items.map((transaction) => (
							<li key={transaction.id}>
								<TransactionRow transaction={transaction} />
							</li>
						))}
					</ul>
				</section>
			))}
			{hasMore ? <div aria-hidden="true" className="h-6" ref={endRef} /> : null}
		</>
	);
}
