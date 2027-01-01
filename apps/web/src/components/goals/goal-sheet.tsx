"use client";

import { toast } from "sonner";
import { ConfirmActions, SheetOption, TaskSheet } from "@/components/shared/task-sheet";
import { type GoalContribution, useDeleteGoalContribution } from "@/features/finance/goals-sdk";
import { type Goal, useDeleteGoal, useUpdateGoal } from "@/features/finance/sdk";
import { CONTRIBUTION_LABEL, ContributionHistory } from "./contribution-history";
import { ContributionForm, GoalForm } from "./goal-forms";

export type GoalSheetView =
	| { kind: "create" }
	| { kind: "options" | "edit" | "contribute" | "remove"; goal: Goal }
	| { kind: "remove-contribution"; goal: Goal; contribution: GoalContribution };

function getHeading(view: GoalSheetView) {
	switch (view.kind) {
		case "create":
			return { title: "Nova meta" };
		case "edit":
			return { title: `Editar ${view.goal.name}` };
		case "contribute":
			return {
				title: view.goal.name,
				description: "O aporte soma ao valor guardado. Não conta como gasto do mês.",
			};
		case "remove":
			return {
				title: `Apagar ${view.goal.name}?`,
				description: "A meta e o histórico de aportes são removidos de vez.",
			};
		case "remove-contribution":
			return {
				title: `Apagar ${CONTRIBUTION_LABEL[view.contribution.kind].toLowerCase()}?`,
				description: "O valor da meta volta ao que era.",
			};
		case "options":
			return { title: view.goal.name };
	}
}

export function GoalSheet({
	view,
	isOpen,
	onOpenChange,
	onShow,
}: {
	view: GoalSheetView;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onShow: (view: GoalSheetView) => void;
}) {
	return (
		<TaskSheet {...getHeading(view)} onOpenChange={onOpenChange} open={isOpen}>
			<SheetBody onClose={() => onOpenChange(false)} onShow={onShow} view={view} />
		</TaskSheet>
	);
}

function SheetBody({
	view,
	onClose,
	onShow,
}: {
	view: GoalSheetView;
	onClose: () => void;
	onShow: (view: GoalSheetView) => void;
}) {
	const update = useUpdateGoal();
	const remove = useDeleteGoal();
	const removeContribution = useDeleteGoalContribution();

	if (view.kind === "create") return <GoalForm onDone={onClose} />;

	const { goal } = view;
	if (view.kind === "edit") return <GoalForm goal={goal} onDone={onClose} />;
	if (view.kind === "contribute") {
		return (
			<div className="space-y-5">
				<ContributionForm goal={goal} />
				<section>
					<h3 className="mb-1 text-[0.84375rem] font-semibold text-muted-foreground">
						Histórico
					</h3>
					<ContributionHistory
						goal={goal}
						onRemove={(contribution) =>
							onShow({ kind: "remove-contribution", goal, contribution })
						}
					/>
				</section>
			</div>
		);
	}
	if (view.kind === "remove") {
		return (
			<ConfirmActions
				confirmLabel="Apagar"
				isDestructive
				isPending={remove.isPending}
				onCancel={onClose}
				onConfirm={() =>
					remove.mutate(goal.id, {
						onSuccess: () => {
							toast.success("Meta apagada.");
							onClose();
						},
					})
				}
			/>
		);
	}
	if (view.kind === "remove-contribution") {
		return (
			<ConfirmActions
				confirmLabel="Apagar"
				isDestructive
				isPending={removeContribution.isPending}
				onCancel={onClose}
				onConfirm={() =>
					removeContribution.mutate(
						{ goalId: goal.id, contributionId: view.contribution.id },
						{
							onSuccess: () => {
								toast.success("Lançamento apagado.");
								onClose();
							},
						},
					)
				}
			/>
		);
	}

	return (
		<div>
			<SheetOption onClick={() => onShow({ kind: "edit", goal })}>Editar</SheetOption>
			<SheetOption
				disabled={update.isPending}
				onClick={() =>
					update.mutate(
						{ id: goal.id, isCompleted: !goal.isCompleted },
						{ onSuccess: onClose },
					)
				}
			>
				{goal.isCompleted ? "Reabrir" : "Concluir"}
			</SheetOption>
			<SheetOption onClick={() => onShow({ kind: "remove", goal })} tone="danger">
				Apagar
			</SheetOption>
		</div>
	);
}
