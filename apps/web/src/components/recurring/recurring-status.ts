import { formatShortDate } from "@/components/shared/page-state";
import type { RecurringKind, RecurringOccurrence } from "@/features/finance/recurring-sdk";

export const KIND_LABEL: Record<RecurringKind, string> = {
	bill: "Conta fixa",
	income: "Receita",
};

type Occurrence = Pick<
	RecurringOccurrence,
	"kind" | "status" | "dueDate" | "matchedTransaction"
>;

/** Only bills are late: an income not seen yet is still expected. */
export function isLate(occurrence: Occurrence, today: string) {
	return (
		occurrence.kind === "bill" &&
		occurrence.status === "expected" &&
		occurrence.dueDate < today
	);
}

export function getStatusText(occurrence: Occurrence, today: string) {
	const isIncome = occurrence.kind === "income";
	if (occurrence.status === "paid_manual") {
		return isIncome ? "Marcado como recebido" : "Marcado como pago";
	}
	if (occurrence.status === "realized") {
		const date = formatShortDate(occurrence.matchedTransaction?.date ?? occurrence.dueDate);
		return isIncome ? `Recebido em ${date}` : `Pago em ${date}`;
	}
	const dueDate = formatShortDate(occurrence.dueDate);
	if (isIncome) return `Esperado em ${dueDate}`;
	return isLate(occurrence, today) ? `Atrasado, venceu em ${dueDate}` : `Vence em ${dueDate}`;
}

export type DueDay = {
	day: number;
	names: string[];
	amount: number;
	isPending: boolean;
};

/** Bills of the month joined by due day, in order. */
export function groupBillsByDay(
	occurrences: Pick<RecurringOccurrence, "kind" | "status" | "dueDate" | "name" | "amount">[],
): DueDay[] {
	const days = new Map<number, DueDay>();
	for (const bill of occurrences.filter((item) => item.kind === "bill")) {
		const day = Number(bill.dueDate.slice(8, 10));
		const current = days.get(day) ?? { day, names: [], amount: 0, isPending: false };
		days.set(day, {
			day,
			names: [...current.names, bill.name],
			amount: Math.round((current.amount + bill.amount) * 100) / 100,
			isPending: current.isPending || bill.status === "expected",
		});
	}
	return [...days.values()].sort((left, right) => left.day - right.day);
}
