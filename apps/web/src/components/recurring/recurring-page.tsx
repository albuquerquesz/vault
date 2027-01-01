"use client";

import { Button } from "@vault/ui/components/button";
import { PageHeader } from "@/components/page-header";
import { EmptyPanel, ErrorPanel } from "@/components/shared/empty-panel";
import { addMonths, formatMonthName, getMonthOf, getToday } from "@/components/shared/finance-dates";
import { ListSkeleton, SectionError } from "@/components/shared/page-state";
import { Panel } from "@/components/shared/panels";
import { useSheetView } from "@/components/shared/task-sheet";
import {
	type RecurringItem,
	useAllRecurringItems,
	useRecurringMonth,
} from "@/features/finance/recurring-sdk";
import { formatApiError } from "@/utils/api";
import { IncomeTiles, RecurringHero } from "./recurring-hero";
import { EndedPanel, ItemRow, SubscriptionsPanel, UpcomingPanel } from "./recurring-lists";
import { RecurringSheet, type RecurringSheetView } from "./recurring-sheet";

export function RecurringPage() {
	const month = getMonthOf(getToday());
	const current = useRecurringMonth(month);
	const next = useRecurringMonth(addMonths(month, 1));
	const all = useAllRecurringItems();
	const sheet = useSheetView<RecurringSheetView>({ kind: "create" });
	const items = all.data?.items ?? [];
	const occurrences = [...(current.data?.items ?? []), ...(next.data?.items ?? [])];
	const occurrenceById = new Map(current.data?.items.map((item) => [item.id, item]));
	const live = items.filter((item) => item.endMonth === null || item.endMonth >= month);
	const ended = items.filter((item) => item.endMonth !== null && item.endMonth < month);
	const isOffline = all.isError && current.isError && next.isError;
	const isEmpty = all.isSuccess && items.length === 0;
	const openOptions = (item: RecurringItem) => sheet.show({ kind: "options", item });

	function retry() {
		all.refetch();
		current.refetch();
		next.refetch();
	}

	return (
		<>
			<PageHeader
				action={{ label: "Nova recorrência", onClick: () => sheet.show({ kind: "create" }) }}
				title="Recorrências"
			/>
			<RecurringSheet
				isOpen={sheet.isOpen}
				month={month}
				occurrence={
					sheet.view.kind === "create" ? undefined : occurrenceById.get(sheet.view.item.id)
				}
				onOpenChange={sheet.setIsOpen}
				onShow={sheet.show}
				view={sheet.view}
			/>
			{isOffline ? (
				<ErrorPanel
					description={formatApiError(all.error)}
					title="Não deu para abrir as recorrências"
				>
					<Button onClick={retry}>Tentar de novo</Button>
				</ErrorPanel>
			) : null}
			{isEmpty && !isOffline ? (
				<div className="grid gap-3 lg:gap-4">
					<EmptyPanel
						description="Cadastre aluguel, salário e outras contas que se repetem. O mês e a projeção ficam mais fiéis."
						title="Nenhuma conta fixa ainda"
					>
						<Button onClick={() => sheet.show({ kind: "create" })}>Nova recorrência</Button>
					</EmptyPanel>
					<SubscriptionsPanel />
				</div>
			) : null}
			{isEmpty || isOffline ? null : (
				<div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_404px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-4">
					<div className="min-w-0 lg:col-start-1">
						{current.data ? (
							<RecurringHero data={current.data} />
						) : (
							<Panel className="rounded-3xl" title="Sai por mês">
								<div className="mt-3">
									{current.isError ? (
										<SectionError
											message={`Não foi possível carregar o mês. ${formatApiError(current.error)}`}
											onRetry={() => current.refetch()}
										/>
									) : (
										<ListSkeleton />
									)}
								</div>
							</Panel>
						)}
					</div>
					<div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
						{current.isSuccess && next.isSuccess ? (
							<UpcomingPanel occurrences={occurrences} />
						) : (
							<Panel title="Próximos vencimentos">
								<div className="mt-3">
									{current.isError || next.isError ? (
										<SectionError
											message={`Não foi possível carregar os vencimentos. ${formatApiError(current.error ?? next.error)}`}
											onRetry={() => {
												current.refetch();
												next.refetch();
											}}
										/>
									) : (
										<ListSkeleton rows={5} />
									)}
								</div>
							</Panel>
						)}
					</div>
					<div className="grid min-w-0 items-start gap-3 lg:col-start-1 lg:gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
						{current.data ? (
							<Panel className="xl:hidden" title={`Receitas de ${formatMonthName(month)}`}>
								<div className="mt-3 grid grid-cols-2 gap-2">
									<IncomeTiles summary={current.data.summary} />
								</div>
							</Panel>
						) : null}
						<Panel title="Contas fixas e receitas">
							<div className="mt-1.5">
								{all.isPending ? <ListSkeleton rows={5} /> : null}
								{all.isError ? (
									<SectionError
										message={`Não foi possível carregar os itens. ${formatApiError(all.error)}`}
										onRetry={() => all.refetch()}
									/>
								) : null}
								<ul className="-mb-2 divide-y divide-border">
									{live.map((item) => (
										<ItemRow
											item={item}
											key={item.id}
											occurrence={occurrenceById.get(item.id)}
											onOpenOptions={openOptions}
										/>
									))}
								</ul>
							</div>
						</Panel>
						<div className="grid min-w-0 gap-3 lg:gap-4">
							<SubscriptionsPanel />
							{ended.length > 0 ? (
								<EndedPanel items={ended} onOpenOptions={openOptions} />
							) : null}
						</div>
					</div>
				</div>
			)}
		</>
	);
}
