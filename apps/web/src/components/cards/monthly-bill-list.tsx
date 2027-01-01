"use client";

import { cn } from "@vault/ui/lib/utils";
import type { ReactNode } from "react";
import { InstitutionMark } from "@/components/institution-mark";
import { Money } from "@/components/shared/money";
import { formatShortDate } from "@/components/shared/page-state";

export type MonthlyBillItem = {
	id?: string;
	name: string;
	provider?: string | null;
	availableAmount?: number | null;
	paidAmount: number;
	totalAmount: number;
	pluggyBillId?: string | null;
	paidSource?: "bank" | "manual" | null;
	dueDate?: string | null;
};

function getPaymentStatus({ paidAmount, totalAmount }: MonthlyBillItem) {
	if (totalAmount > 0 && paidAmount >= totalAmount - 0.01) {
		return { label: "Fatura paga", className: "text-positive" };
	}
	if (paidAmount > 0) return { label: "Pagamento parcial", className: "text-warning" };
	return { label: "Fatura em aberto", className: "text-foreground" };
}

function MonthlyBillRow({ item, actions }: { item: MonthlyBillItem; actions?: ReactNode }) {
	const status = getPaymentStatus(item);
	const hasAvailable = item.availableAmount != null && Number.isFinite(item.availableAmount);

	return (
		<li className="space-y-3 py-4">
			<div className="flex items-start gap-3">
				<InstitutionMark className="size-10 rounded-[13px]" name={item.name} provider={item.provider} />
				<div className="min-w-0 flex-1">
					<p className="leading-tight font-semibold break-words">{item.name}</p>
					<p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
						<span className={cn("font-semibold", status.className)}>{status.label}</span>
						{item.dueDate ? ` · vence em ${formatShortDate(item.dueDate)}` : ""}
					</p>
				</div>
				<div className="shrink-0 text-right">
					<Money value={item.totalAmount} />
					{item.paidAmount > 0 ? (
						<p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
							<Money value={item.paidAmount} /> pago
						</p>
					) : null}
					{hasAvailable ? (
						<p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
							<Money value={item.availableAmount ?? 0} /> disponível
						</p>
					) : null}
				</div>
			</div>
			{item.paidSource === "manual" ? (
				<p className="text-[0.8125rem] text-muted-foreground">
					Marcada como paga por você. O banco ainda não informou o pagamento.
				</p>
			) : null}
			{actions}
		</li>
	);
}

export function MonthlyBillList({
	items,
	renderActions,
}: {
	items: MonthlyBillItem[];
	renderActions?: (item: MonthlyBillItem) => ReactNode;
}) {
	return (
		<ul className="-mb-4 divide-y divide-border border-t border-border">
			{items.map((item) => (
				<MonthlyBillRow
					actions={renderActions?.(item)}
					item={item}
					key={item.id ?? item.name}
				/>
			))}
		</ul>
	);
}
