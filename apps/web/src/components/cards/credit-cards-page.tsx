"use client";

import { Button } from "@vault/ui/components/button";
import { LayersIcon } from "lucide-react";
import { useState } from "react";
import {
	type MonthlyBillItem,
	MonthlyBillList,
} from "@/components/cards/monthly-bill-list";
import { useMonthlyBillCard } from "@/components/cards/use-monthly-bill-card";
import { PageHeader } from "@/components/page-header";
import { formatMonthName } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { MonthStepper } from "@/components/shared/month-stepper";
import { ListSkeleton } from "@/components/shared/page-state";
import { LinkCard, Panel } from "@/components/shared/panels";
import { useSetBillPaid } from "@/features/finance/cards-sdk";

function BillActions({ item }: { item: MonthlyBillItem }) {
	const setPaid = useSetBillPaid();
	if (!item.pluggyBillId) return null;
	const isPaid = item.totalAmount > 0 && item.paidAmount >= item.totalAmount - 0.01;
	const pluggyBillId = item.pluggyBillId;

	// A bill the bank reports as paid needs no action; only our own mark can be undone.
	if (item.paidSource === "manual") {
		return (
			<Button
				className="self-start"
				disabled={setPaid.isPending}
				onClick={() => setPaid.mutate({ pluggyBillId, paid: false })}
				size="sm"
				variant="ghost"
			>
				Desfazer marcação
			</Button>
		);
	}
	if (isPaid || item.totalAmount <= 0) return null;
	return (
		<Button
			className="self-start"
			disabled={setPaid.isPending}
			onClick={() => setPaid.mutate({ pluggyBillId, paid: true })}
			size="sm"
			variant="outline"
		>
			Marcar como paga
		</Button>
	);
}

export function CreditCardsPage({ initialMonth }: { initialMonth: string }) {
	const [month, setMonth] = useState(initialMonth);
	const { bill, isError, isLoading, items } = useMonthlyBillCard(month);

	return (
		<>
			<PageHeader month={month} onMonthChange={setMonth} title="Cartões" />
			<div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_404px] lg:items-start lg:gap-4">
				<Panel
					action={
						<MonthStepper
							className="-my-2.5 -mr-2 max-lg:hidden"
							isLong
							month={month}
							onMonthChange={setMonth}
						/>
					}
					title={`Faturas de ${formatMonthName(month)}`}
				>
					<div className="mt-3 space-y-4">
						{isLoading ? <ListSkeleton /> : null}
						{isError ? (
							<p className="text-destructive" role="alert">
								Não foi possível carregar as faturas.
							</p>
						) : null}
						{!isLoading && !isError && items.length === 0 ? (
							<p className="text-muted-foreground">Nenhuma fatura encontrada para este mês.</p>
						) : null}
						{items.length > 0 ? (
							<>
								<div>
									<p className="text-sm text-muted-foreground">Total das faturas</p>
									<p className="text-[1.75rem] leading-tight tracking-[-0.02em]">
										<Money value={bill?.totalBill ?? 0} />
									</p>
								</div>
								<MonthlyBillList
									items={items}
									renderActions={(item) => <BillActions item={item} />}
								/>
							</>
						) : null}
					</div>
				</Panel>
				<LinkCard
					icon={LayersIcon}
					label="Compras parceladas"
					search={{ section: "installments" }}
					to="/cards"
				/>
			</div>
		</>
	);
}
