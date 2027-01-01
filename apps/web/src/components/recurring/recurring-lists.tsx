"use client";

import { Button } from "@vault/ui/components/button";
import { cn } from "@vault/ui/lib/utils";
import { EllipsisIcon } from "lucide-react";
import { CategoryTile } from "@/components/shared/category-visual";
import {
	capitalize,
	formatMonthName,
	formatMonthWithYear,
	formatShortMonthName,
	getDayOf,
	getMonthOf,
	getToday,
} from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { formatShortDate, ListSkeleton, SectionError } from "@/components/shared/page-state";
import { DateTile, Panel, RowText } from "@/components/shared/panels";
import {
	type RecurringItem,
	type RecurringOccurrence,
	type SubscriptionsResult,
	useSetRecurringPaid,
	useSubscriptions,
} from "@/features/finance/recurring-sdk";
import { formatApiError } from "@/utils/api";
import { getStatusText, isLate, KIND_LABEL } from "./recurring-status";

function UpcomingRow({ occurrence }: { occurrence: RecurringOccurrence }) {
	const setPaid = useSetRecurringPaid();
	const isIncome = occurrence.kind === "income";
	const late = isLate(occurrence, getToday());

	return (
		<li className="flex min-h-[62px] items-center gap-2 py-1.5 min-[380px]:gap-2.5">
			<DateTile
				day={getDayOf(occurrence.dueDate)}
				month={formatShortMonthName(getMonthOf(occurrence.dueDate))}
			/>
			<RowText
				detail={late ? `${KIND_LABEL.bill} · atrasado` : KIND_LABEL[occurrence.kind]}
				detailClassName={late ? "text-destructive" : undefined}
				title={occurrence.name}
				wrap
			/>
			<Money
				className={cn("max-[379px]:text-[0.9375rem]", isIncome && "text-positive")}
				sign={isIncome ? "+" : ""}
				value={occurrence.amount}
			/>
			<Button
				aria-label={`Marcar ${occurrence.name} como ${isIncome ? "recebido" : "pago"}`}
				className="px-2.5 text-[0.84375rem]"
				disabled={setPaid.isPending}
				onClick={() =>
					setPaid.mutate({ id: occurrence.id, month: occurrence.month, paid: true })
				}
				size="sm"
				variant="outline"
			>
				{isIncome ? "Recebido" : "Pago"}
			</Button>
		</li>
	);
}

/** What the bank has not shown yet, this month and the next. */
export function UpcomingPanel({ occurrences }: { occurrences: RecurringOccurrence[] }) {
	const upcoming = occurrences
		.filter((occurrence) => occurrence.status === "expected")
		.sort((left, right) => left.dueDate.localeCompare(right.dueDate));
	const months = [...new Set(upcoming.map((occurrence) => occurrence.month))];

	return (
		<Panel title="Próximos vencimentos">
			{upcoming.length === 0 ? (
				<p className="mt-1.5 text-muted-foreground">Nada pendente neste mês nem no próximo.</p>
			) : (
				months.map((month) => (
					<section key={month}>
						<h3 className="pt-3 text-[0.84375rem] font-semibold text-muted-foreground">
							{capitalize(formatMonthName(month))}
						</h3>
						<ul className="divide-y divide-border last:-mb-2">
							{upcoming
								.filter((occurrence) => occurrence.month === month)
								.map((occurrence) => (
									<UpcomingRow
										key={`${occurrence.id}-${occurrence.month}`}
										occurrence={occurrence}
									/>
								))}
						</ul>
					</section>
				))
			)}
		</Panel>
	);
}

function OptionsButton({ name, onClick }: { name: string; onClick: () => void }) {
	return (
		<Button
			aria-haspopup="dialog"
			aria-label={`Opções de ${name}`}
			className="-mr-3 text-muted-foreground"
			onClick={onClick}
			size="icon"
			variant="ghost"
		>
			<EllipsisIcon className="size-5" />
		</Button>
	);
}

export function ItemRow({
	item,
	occurrence,
	onOpenOptions,
}: {
	item: RecurringItem;
	occurrence?: RecurringOccurrence;
	onOpenOptions: (item: RecurringItem) => void;
}) {
	const today = getToday();
	const isIncome = item.kind === "income";

	return (
		<li className="flex min-h-[62px] items-center gap-2.5 py-1.5">
			<CategoryTile category={item.category} isIncome={isIncome} />
			<RowText detail={`Dia ${item.dayOfMonth} · ${item.category}`} title={item.name} wrap />
			<span className="max-w-[46%] shrink-0 text-right">
				<Money className={cn(isIncome && "text-positive")} value={item.amount} />
				<span
					className={cn(
						"mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground",
						occurrence && isLate(occurrence, today) && "text-destructive",
					)}
				>
					{occurrence
						? getStatusText(occurrence, today)
						: `Começa em ${formatMonthWithYear(item.startMonth)}`}
				</span>
			</span>
			<OptionsButton name={item.name} onClick={() => onOpenOptions(item)} />
		</li>
	);
}

export function EndedPanel({
	items,
	onOpenOptions,
}: {
	items: RecurringItem[];
	onOpenOptions: (item: RecurringItem) => void;
}) {
	return (
		<Panel title="Encerradas">
			<ul className="mt-1.5 -mb-2 divide-y divide-border">
				{items.map((item) => (
					<li className="flex min-h-14 items-center gap-2.5 py-1.5" key={item.id}>
						<CategoryTile category={item.category} isIncome={item.kind === "income"} />
						<RowText
							detail={item.endMonth ? `Até ${formatMonthWithYear(item.endMonth)}` : undefined}
							title={item.name}
							wrap
						/>
						<Money value={item.amount} />
						<OptionsButton name={item.name} onClick={() => onOpenOptions(item)} />
					</li>
				))}
			</ul>
		</Panel>
	);
}

export function SubscriptionsPanel() {
	const query = useSubscriptions();
	const hasSubscriptions = query.isSuccess && query.data.subscriptions.length > 0;

	return (
		<Panel
			action={hasSubscriptions ? <Money value={query.data.monthlyTotal} /> : null}
			title="Assinaturas detectadas"
		>
			<div className="mt-1.5">
				{query.isPending ? <ListSkeleton /> : null}
				{query.isError ? (
					<SectionError
						message={`Não foi possível carregar as assinaturas. ${formatApiError(query.error)}`}
						onRetry={() => query.refetch()}
					/>
				) : null}
				{query.isSuccess ? <SubscriptionsList data={query.data} /> : null}
			</div>
		</Panel>
	);
}

function SubscriptionsList({ data }: { data: SubscriptionsResult }) {
	if (data.subscriptions.length === 0) {
		return (
			<p className="text-muted-foreground">
				Nenhuma assinatura detectada nos últimos {data.windowMonths} meses.
			</p>
		);
	}

	const ordered = [...data.subscriptions].sort((left, right) =>
		left.nextExpectedDate.localeCompare(right.nextExpectedDate),
	);
	return (
		<ul className="-mb-2 divide-y divide-border">
			{ordered.map((subscription) => (
				<li
					className="flex min-h-14 items-center gap-3 py-1.5"
					key={`${subscription.name}-${subscription.accountName}`}
				>
					<CategoryTile category={subscription.category ?? "Outros"} />
					<RowText
						detail={`Próxima em ${formatShortDate(subscription.nextExpectedDate)}${subscription.confidence === "medium" ? " · a confirmar" : ""}`}
						title={subscription.name}
						wrap
					/>
					<Money value={subscription.amount} />
				</li>
			))}
		</ul>
	);
}
