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
import { getToday } from "@/components/shared/finance-dates";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { type GoalContribution, useAddGoalContribution } from "@/features/finance/goals-sdk";
import { type Goal, useCreateGoal, useUpdateGoal } from "@/features/finance/sdk";

export function GoalForm({ goal, onDone }: { goal?: Goal; onDone: () => void }) {
	const create = useCreateGoal();
	const update = useUpdateGoal();
	const [name, setName] = useState(goal?.name ?? "");
	const [target, setTarget] = useState(goal ? formatMonthlySpendingGoal(goal.targetAmount) : "");
	const [current, setCurrent] = useState("");
	const [targetDate, setTargetDate] = useState(goal?.targetDate ?? "");
	const [url, setUrl] = useState(goal?.url ?? "");
	const isSaving = create.isPending || update.isPending;

	async function save(targetAmount: number) {
		const values = {
			name: name.trim(),
			targetAmount,
			targetDate: targetDate || null,
			url: url.trim() || null,
		};
		if (goal) {
			await update.mutateAsync({ id: goal.id, ...values });
			toast.success("Meta atualizada.");
			return;
		}
		const currentAmount = parseMonthlySpendingGoalInput(current);
		await create.mutateAsync({
			...values,
			currentAmount: Number.isFinite(currentAmount) ? currentAmount : 0,
		});
		toast.success("Meta criada.");
	}

	async function submit(event: FormEvent) {
		event.preventDefault();
		const targetAmount = parseMonthlySpendingGoalInput(target);
		if (!name.trim()) return;
		if (!(targetAmount > 0)) {
			toast.error("Informe um valor maior que zero.");
			return;
		}
		try {
			await save(targetAmount);
			onDone();
		} catch {
			// The global mutation handler shows the error.
		}
	}

	return (
		<form className="grid gap-4" onSubmit={submit}>
			<Field
				label="Nome"
				maxLength={128}
				onChange={(event) => setName(event.target.value)}
				placeholder="Ex.: Viagem"
				required
				value={name}
			/>
			<Field
				inputMode="decimal"
				label="Valor da meta"
				onChange={(event) => setTarget(maskMonthlySpendingGoalInput(event.target.value))}
				placeholder="R$ 0,00"
				required
				value={target}
			/>
			{goal ? null : (
				<Field
					inputMode="decimal"
					label="Já guardado (opcional)"
					onChange={(event) => setCurrent(maskMonthlySpendingGoalInput(event.target.value))}
					placeholder="R$ 0,00"
					value={current}
				/>
			)}
			<Field
				hint="Com um prazo, dá para saber quanto guardar por mês."
				label="Prazo (opcional)"
				onChange={(event) => setTargetDate(event.target.value)}
				type="date"
				value={targetDate}
			/>
			<Field
				label="Link (opcional)"
				onChange={(event) => setUrl(event.target.value)}
				placeholder="https://..."
				type="url"
				value={url}
			/>
			<Button className="h-[50px]" disabled={isSaving} type="submit">
				{isSaving ? "Salvando..." : "Salvar"}
			</Button>
		</form>
	);
}

type ContributionKind = GoalContribution["kind"];

const KIND_OPTIONS: { value: ContributionKind; label: string }[] = [
	{ value: "deposit", label: "Aporte" },
	{ value: "withdrawal", label: "Retirada" },
];

export function ContributionForm({ goal }: { goal: Goal }) {
	const add = useAddGoalContribution();
	const [kind, setKind] = useState<ContributionKind>("deposit");
	const [amount, setAmount] = useState("");
	const [date, setDate] = useState(getToday);
	const [note, setNote] = useState("");

	async function submit(event: FormEvent) {
		event.preventDefault();
		const value = parseMonthlySpendingGoalInput(amount);
		if (!(value > 0)) {
			toast.error("Informe um valor maior que zero.");
			return;
		}
		try {
			await add.mutateAsync({
				goalId: goal.id,
				amount: value,
				kind,
				date,
				note: note.trim() || undefined,
			});
			toast.success(kind === "deposit" ? "Aporte registrado." : "Retirada registrada.");
			setAmount("");
			setNote("");
		} catch {
			// The global mutation handler shows the error.
		}
	}

	return (
		<form className="grid gap-4" onSubmit={submit}>
			<SegmentedControl
				label="Tipo"
				onValueChange={setKind}
				options={KIND_OPTIONS}
				value={kind}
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
					label="Data"
					max={getToday()}
					onChange={(event) => setDate(event.target.value)}
					required
					type="date"
					value={date}
				/>
			</div>
			<Field
				label="Nota (opcional)"
				maxLength={280}
				onChange={(event) => setNote(event.target.value)}
				value={note}
			/>
			<Button className="h-[50px]" disabled={add.isPending} type="submit">
				{add.isPending ? "Registrando..." : "Registrar"}
			</Button>
		</form>
	);
}
