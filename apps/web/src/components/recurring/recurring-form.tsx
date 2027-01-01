"use client";

import { Button } from "@vault/ui/components/button";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import {
	formatMonthlySpendingGoal,
	maskMonthlySpendingGoalInput,
	parseMonthlySpendingGoalInput,
} from "@/components/monthly-spending-goal-utils";
import { Field } from "@/components/shared/field";
import { SegmentedControl } from "@/components/shared/segmented-control";
import {
	type RecurringItem,
	type RecurringKind,
	useCreateRecurring,
	useUpdateRecurring,
} from "@/features/finance/recurring-sdk";

const KIND_OPTIONS: { value: RecurringKind; label: string }[] = [
	{ value: "bill", label: "Conta fixa" },
	{ value: "income", label: "Receita" },
];

/** Add or edit form. Editing changes the terms from `effectiveFrom` on. */
export function RecurringForm({
	item,
	month,
	onDone,
}: {
	item?: RecurringItem;
	month: string;
	onDone: () => void;
}) {
	const create = useCreateRecurring();
	const update = useUpdateRecurring();
	const [kind, setKind] = useState<RecurringKind>(item?.kind ?? "bill");
	const [name, setName] = useState(item?.name ?? "");
	const [amount, setAmount] = useState(item ? formatMonthlySpendingGoal(item.amount) : "");
	const [day, setDay] = useState(String(item?.dayOfMonth ?? 5));
	const [category, setCategory] = useState(item?.category ?? "");
	const [matchText, setMatchText] = useState(item?.matchText ?? "");
	const [startMonth, setStartMonth] = useState(month);
	const [endMonth, setEndMonth] = useState("");
	const [effectiveFrom, setEffectiveFrom] = useState(month);
	const isSaving = create.isPending || update.isPending;

	async function save(values: {
		name: string;
		amount: number;
		dayOfMonth: number;
		category: string;
		matchText: string | null;
	}) {
		if (item) {
			await update.mutateAsync({ id: item.id, ...values, effectiveFrom });
			toast.success("Item atualizado.");
			return;
		}
		await create.mutateAsync({ kind, ...values, startMonth, endMonth: endMonth || null });
		toast.success("Item cadastrado.");
	}

	async function submit(event: FormEvent) {
		event.preventDefault();
		const value = parseMonthlySpendingGoalInput(amount);
		const dayOfMonth = Number(day);
		if (!name.trim() || !category.trim()) return;
		if (!(value > 0)) {
			toast.error("Informe um valor maior que zero.");
			return;
		}
		if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
			toast.error("O dia do mês deve ficar entre 1 e 31.");
			return;
		}
		try {
			await save({
				name: name.trim(),
				amount: value,
				dayOfMonth,
				category: category.trim(),
				matchText: matchText.trim() || null,
			});
			onDone();
		} catch {
			// The global mutation handler shows the error.
		}
	}

	return (
		<form className="grid gap-4" onSubmit={submit}>
			{item ? null : (
				<SegmentedControl
					label="Tipo"
					onValueChange={setKind}
					options={KIND_OPTIONS}
					value={kind}
				/>
			)}
			<Field
				label="Nome"
				maxLength={128}
				onChange={(event) => setName(event.target.value)}
				placeholder={kind === "income" ? "Ex.: Salário" : "Ex.: Aluguel"}
				required
				value={name}
			/>
			<div className="grid grid-cols-2 items-end gap-3">
				<Field
					inputMode="decimal"
					label="Valor"
					onChange={(event) => setAmount(maskMonthlySpendingGoalInput(event.target.value))}
					placeholder="R$ 0,00"
					required
					value={amount}
				/>
				<Field
					inputMode="numeric"
					label="Dia do mês"
					max={31}
					min={1}
					onChange={(event) => setDay(event.target.value)}
					required
					type="number"
					value={day}
				/>
			</div>
			<Field
				label="Categoria"
				maxLength={64}
				onChange={(event) => setCategory(event.target.value)}
				placeholder={kind === "income" ? "Ex.: Salário" : "Ex.: Moradia"}
				required
				value={category}
			/>
			<Field
				hint="Como a cobrança aparece no extrato. Ajuda a saber que já foi paga."
				label="Texto para reconhecer a transação (opcional)"
				maxLength={100}
				onChange={(event) => setMatchText(event.target.value)}
				placeholder="Ex.: imobiliaria"
				value={matchText}
			/>
			{item ? (
				<Field
					hint="Os meses anteriores ficam como estavam."
					label="Vale a partir de"
					onChange={(event) => setEffectiveFrom(event.target.value)}
					required
					type="month"
					value={effectiveFrom}
				/>
			) : (
				<div className="grid grid-cols-2 items-end gap-3">
					<Field
						label="Começa em"
						onChange={(event) => setStartMonth(event.target.value)}
						required
						type="month"
						value={startMonth}
					/>
					<Field
						label="Termina em (opcional)"
						min={startMonth}
						onChange={(event) => setEndMonth(event.target.value)}
						type="month"
						value={endMonth}
					/>
				</div>
			)}
			<Button className="h-[50px]" disabled={isSaving} type="submit">
				{isSaving ? "Salvando..." : "Salvar"}
			</Button>
		</form>
	);
}
