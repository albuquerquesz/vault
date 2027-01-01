"use client";

import { Button } from "@vault/ui/components/button";
import { cn } from "@vault/ui/lib/utils";
import { CreditCardIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { CategoryTile } from "@/components/shared/category-visual";
import { getLinePath } from "@/components/shared/chart-geometry";
import { EmptyPanel, ErrorPanel } from "@/components/shared/empty-panel";
import {
	capitalize,
	formatMonthName,
	formatMonthWithYear,
	formatShortMonthName,
} from "@/components/shared/finance-dates";
import {
	ChartArea,
	ChartLine,
	ChartMarker,
	InteractiveChart,
	PointRuler,
} from "@/components/shared/interactive-chart";
import { formatAmount, Money } from "@/components/shared/money";
import { formatShortDate, ListSkeleton } from "@/components/shared/page-state";
import { HeroCard, LinkCard, Panel } from "@/components/shared/panels";
import {
	type InstallmentPlan,
	type InstallmentsResult,
	type UpcomingInstallmentMonth,
	useInstallments,
} from "@/features/finance/cards-sdk";
import { formatApiError } from "@/utils/api";
import { getLastInstallmentMonth, getRemainingByMonth } from "./installments-summary";

/** Above this, one bar per installment gets too thin to read. */
const MAX_SEPARATE_BARS = 18;

function pluralize(count: number, singular: string, plural: string) {
	return `${count} ${count === 1 ? singular : plural}`;
}

/** Falls month by month until nothing is left. */
function RemainingChart({ data }: { data: InstallmentsResult }) {
	const points = getRemainingByMonth(data);
	const lastIndex = points.length - 1;
	const highest = Math.max(points[0].remaining, 1);
	const isPaidOff = points[lastIndex].remaining === 0;

	function getText(index: number) {
		if (index === 0) return "Hoje";
		return `Depois de ${formatMonthName(points[index].month)}`;
	}

	return (
		<InteractiveChart
			defaultIndex={lastIndex}
			describe={(index) => `${getText(index)}: falta ${formatAmount(points[index].remaining)}`}
			desktopHeight={208}
			draw={({ width, height, baseline, top, index, isIdle }) => {
				const coordinates = points.map(({ remaining }, pointIndex) => ({
					x: 7 + (pointIndex / lastIndex) * (width - 21),
					y: baseline - (remaining / highest) * (baseline - top),
				}));
				const path = getLinePath(coordinates);
				// At rest the ring stays on today, and the tag tells where the line ends.
				const markedIndex = isIdle ? 0 : index;
				const isEnd = index === lastIndex && isPaidOff;

				return {
					positions: coordinates.map((point) => point.x),
					plot: (
						<>
							<ChartArea baseline={baseline} path={path} points={coordinates} />
							<ChartLine path={path} />
							<PointRuler
								baseline={baseline}
								height={height}
								index={markedIndex}
								isFuture={(pointIndex) => pointIndex > 0}
								labels={points.map(({ month }, pointIndex) =>
									pointIndex === 0 ? "hoje" : formatShortMonthName(month),
								)}
								points={coordinates}
							/>
							<ChartMarker baseline={baseline} point={coordinates[markedIndex]} />
						</>
					),
					tag: {
						anchor: {
							x: coordinates[index].x,
							y: Math.min(coordinates[index].y, baseline - 22),
						},
						placement: index === 0 ? "beside" : "above",
						content: isEnd ? (
							<span className="font-bold">
								Acaba em {formatMonthName(points[index].month)}
							</span>
						) : (
							<>
								{getText(index)} <Money value={points[index].remaining} />
							</>
						),
					},
				};
			}}
			height={158}
			itemCount={points.length}
			label="Quanto falta pagar em parcelas, mês a mês"
		/>
	);
}

function MonthRow({
	month,
	highestTotal,
}: {
	month: UpcomingInstallmentMonth;
	highestTotal: number;
}) {
	return (
		<li className="flex min-h-14 flex-wrap items-center gap-x-3 py-2 lg:py-[19px]">
			<span className="min-w-0 flex-1">
				<span className="block leading-tight font-semibold">
					{capitalize(formatMonthName(month.month))}
				</span>
				<span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">
					{pluralize(month.count, "parcela", "parcelas")}
				</span>
			</span>
			<span aria-hidden="true" className="h-[7px] w-[32%] shrink-0">
				<span
					className="block h-full rounded-[3px] bg-category-1"
					style={{ width: `${(month.total / highestTotal) * 100}%` }}
				/>
			</span>
			<Money className="min-w-[84px] text-right" value={month.total} />
			<ul className="mt-2.5 w-full space-y-2 text-sm text-muted-foreground max-lg:hidden">
				{month.items.map((item) => (
					<li
						className="grid grid-cols-[minmax(0,1fr)_60px_auto] gap-2"
						key={`${item.name}-${item.cardName}-${item.installmentNumber}-${item.totalInstallments}`}
					>
						<span className="truncate">{item.name}</span>
						<span>
							{item.installmentNumber} de {item.totalInstallments}
						</span>
						<Money className="min-w-[84px] text-right" value={item.amount} />
					</li>
				))}
			</ul>
		</li>
	);
}

function InstallmentBars({ plan }: { plan: InstallmentPlan }) {
	const label = `${plan.lastNumber} de ${plan.totalInstallments} parcelas de ${plan.name}`;

	if (plan.totalInstallments > MAX_SEPARATE_BARS) {
		return (
			<div
				aria-label={label}
				className="my-2 h-[7px] overflow-hidden rounded-[3px] bg-border"
				role="img"
			>
				<div
					className="h-full bg-category-1"
					style={{ width: `${(plan.lastNumber / plan.totalInstallments) * 100}%` }}
				/>
			</div>
		);
	}
	return (
		<div aria-label={label} className="my-2 flex gap-1" role="img">
			{Array.from({ length: plan.totalInstallments }, (_, index) => index + 1).map((number) => (
				<span
					className={cn(
						"h-[7px] flex-1 rounded-[3px]",
						number <= plan.lastNumber ? "bg-category-1" : "bg-border",
					)}
					key={number}
				/>
			))}
		</div>
	);
}

function PlanRow({ plan }: { plan: InstallmentPlan }) {
	return (
		<li className="flex items-start gap-3 py-3.5">
			<CategoryTile category="Compras" />
			<div className="min-w-0 flex-1">
				<div className="flex items-start justify-between gap-3">
					<div className="min-w-0">
						<p className="leading-tight font-semibold break-words">{plan.name}</p>
						{plan.cardName ? (
							<p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{plan.cardName}</p>
						) : null}
					</div>
					<div className="shrink-0 text-right">
						<Money value={plan.installmentAmount} />
						<p className="mt-0.5 text-[0.8125rem] text-muted-foreground">por parcela</p>
					</div>
				</div>
				<InstallmentBars plan={plan} />
				<div className="flex flex-wrap justify-between gap-x-3 text-[0.8125rem] text-muted-foreground">
					<span>
						{plan.lastNumber} de {plan.totalInstallments}
						{plan.nextExpectedDate
							? ` · próxima ${formatShortDate(plan.nextExpectedDate)}`
							: ""}
					</span>
					<span>
						{plan.remainingInstallments === 1 ? "Falta" : "Faltam"}{" "}
						{plan.remainingInstallments}, <Money value={plan.remainingAmount} />
					</span>
				</div>
			</div>
		</li>
	);
}

function InvoicesLink() {
	return <LinkCard icon={CreditCardIcon} label="Faturas dos cartões" search={{}} to="/cards" />;
}

function InstallmentsContent({ data }: { data: InstallmentsResult }) {
	const lastMonth = getLastInstallmentMonth(data.plans);
	const highestTotal = Math.max(...data.upcoming.map((month) => month.total), 1);
	const count = data.summary.remainingInstallments;

	return (
		<div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_404px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-4">
			<HeroCard
				description={`${pluralize(count, "parcela", "parcelas")}${lastMonth ? `, a última em ${formatMonthWithYear(lastMonth)}` : ""}`}
				label="Falta pagar em parcelas"
				value={data.summary.remainingAmount}
			>
				{data.upcoming.length > 0 ? <RemainingChart data={data} /> : null}
			</HeroCard>
			<div className="grid min-w-0 gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:gap-4">
				{data.upcoming.length > 0 ? (
					<Panel title="Previsto por mês">
						<ul className="mt-1.5 -mb-2 divide-y divide-border">
							{data.upcoming.map((month) => (
								<MonthRow highestTotal={highestTotal} key={month.month} month={month} />
							))}
						</ul>
					</Panel>
				) : null}
				<div className="max-lg:hidden">
					<InvoicesLink />
				</div>
			</div>
			<Panel title="Compras parceladas">
				<ul className="mt-1 -mb-2 divide-y divide-border">
					{data.plans.map((plan) => (
						<PlanRow
							key={`${plan.accountId}-${plan.name}-${plan.totalInstallments}-${plan.installmentAmount}`}
							plan={plan}
						/>
					))}
				</ul>
			</Panel>
			<div className="lg:hidden">
				<InvoicesLink />
			</div>
		</div>
	);
}

export function InstallmentsPage() {
	const query = useInstallments();

	return (
		<>
			<PageHeader title="Parcelas" />
			{query.isPending ? (
				<Panel className="rounded-3xl" title="Falta pagar em parcelas">
					<div className="mt-3">
						<ListSkeleton rows={5} />
					</div>
				</Panel>
			) : null}
			{query.isError ? (
				<ErrorPanel
					description={formatApiError(query.error)}
					title="Não deu para abrir as parcelas"
				>
					<Button onClick={() => query.refetch()}>Tentar de novo</Button>
				</ErrorPanel>
			) : null}
			{query.isSuccess && query.data.plans.length > 0 ? (
				<InstallmentsContent data={query.data} />
			) : null}
			{query.isSuccess && query.data.plans.length === 0 ? (
				<div className="grid gap-3 lg:gap-4">
					<EmptyPanel
						description="Nenhuma compra parcelada em andamento nos seus cartões."
						mascot="all-clear"
						title="Você não deve nenhuma parcela"
					/>
					<InvoicesLink />
				</div>
			) : null}
		</>
	);
}
