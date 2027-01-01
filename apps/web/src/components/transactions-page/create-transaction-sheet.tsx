"use client";

import { Button } from "@vault/ui/components/button";
import { Label } from "@vault/ui/components/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@vault/ui/components/select";
import { Textarea } from "@vault/ui/components/textarea";
import { type FormEvent, useId, useState } from "react";
import { toast } from "sonner";
import {
	maskMonthlySpendingGoalInput,
	parseMonthlySpendingGoalInput,
} from "@/components/monthly-spending-goal-utils";
import { Field } from "@/components/shared/field";
import { getDayOf, getDaysInMonth, getToday } from "@/components/shared/finance-dates";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { TaskSheet } from "@/components/shared/task-sheet";
import {
	type CreateManualTransactionInput,
	useCreateManualTransaction,
} from "@/features/finance/sdk";

type TransactionKind = CreateManualTransactionInput["kind"];

const KIND_OPTIONS: { value: TransactionKind; label: string }[] = [
	{ value: "expense", label: "Despesa" },
	{ value: "income", label: "Receita" },
];

const CATEGORIES: Record<TransactionKind, string[]> = {
	expense: ["Moradia", "Alimentação", "Transporte", "Saúde", "Lazer", "Outros"],
	income: ["Salário", "Freelance", "Investimentos", "Reembolso", "Outros"],
};

function getDefaultDateForMonth(month: string) {
	const day = Math.min(getDayOf(getToday()), getDaysInMonth(month));
	return `${month}-${String(day).padStart(2, "0")}`;
}

export function CreateTransactionSheet({
	month,
	open,
	onOpenChange,
}: {
	month: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<TaskSheet
			description="Registra uma entrada ou saída em dinheiro físico, que não vem do banco."
			onOpenChange={onOpenChange}
			open={open}
			title="Nova transação"
		>
			<CreateTransactionForm month={month} onDone={() => onOpenChange(false)} />
		</TaskSheet>
	);
}

function CreateTransactionForm({ month, onDone }: { month: string; onDone: () => void }) {
	const formId = useId();
	const createTransaction = useCreateManualTransaction(month);
	const [kind, setKind] = useState<TransactionKind>("expense");
	const [amount, setAmount] = useState("");
	const [date, setDate] = useState(() => getDefaultDateForMonth(month));
	const [category, setCategory] = useState(CATEGORIES.expense[0]);
	const [note, setNote] = useState("");

	function changeKind(next: TransactionKind) {
		setKind(next);
		setCategory(CATEGORIES[next][0]);
	}

	async function submit(event: FormEvent) {
		event.preventDefault();
		const value = parseMonthlySpendingGoalInput(amount);
		if (!date || !(value > 0)) {
			toast.error("Informe um valor maior que zero e uma data.");
			return;
		}
		try {
			await createTransaction.mutateAsync({
				kind,
				date,
				amount: value,
				category,
				note: note.trim() || undefined,
			});
			toast.success(kind === "expense" ? "Despesa adicionada." : "Receita adicionada.");
			onDone();
		} catch {
			// The global mutation handler shows the error.
		}
	}

	return (
		<form className="grid gap-4" onSubmit={submit}>
			<SegmentedControl
				label="Tipo"
				onValueChange={changeKind}
				options={KIND_OPTIONS}
				value={kind}
			/>
			<Field
				autoFocus
				className="h-[60px] text-[1.5625rem] font-semibold md:text-[1.5625rem]"
				inputMode="decimal"
				label="Valor"
				onChange={(event) => setAmount(maskMonthlySpendingGoalInput(event.target.value))}
				placeholder="R$ 0,00"
				required
				value={amount}
			/>
			<div className="grid grid-cols-2 items-end gap-3">
				<Field
					label="Data"
					onChange={(event) => setDate(event.target.value)}
					required
					type="date"
					value={date}
				/>
				<div className="min-w-0 space-y-1.5">
					<Label htmlFor={`${formId}-category`}>Categoria</Label>
					<Select onValueChange={(next) => next && setCategory(next)} value={category}>
						<SelectTrigger
							className="h-12 w-full data-[size=default]:h-12"
							id={`${formId}-category`}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{CATEGORIES[kind].map((option) => (
								<SelectItem key={option} value={option}>
									{option}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
			<div className="space-y-1.5">
				<Label htmlFor={`${formId}-note`}>Nota (opcional)</Label>
				<Textarea
					id={`${formId}-note`}
					maxLength={280}
					onChange={(event) => setNote(event.target.value)}
					placeholder="Ex.: feira de terça"
					value={note}
				/>
			</div>
			<Button className="h-[50px]" disabled={createTransaction.isPending} type="submit">
				{createTransaction.isPending ? "Salvando..." : "Salvar"}
			</Button>
		</form>
	);
}
