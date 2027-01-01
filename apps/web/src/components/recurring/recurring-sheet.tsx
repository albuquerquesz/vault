"use client";

import { toast } from "sonner";
import { addMonths, formatMonthWithYear } from "@/components/shared/finance-dates";
import { ConfirmActions, SheetOption, TaskSheet } from "@/components/shared/task-sheet";
import {
	type RecurringItem,
	type RecurringOccurrence,
	useDeleteRecurring,
	useSetRecurringPaid,
	useUpdateRecurring,
} from "@/features/finance/recurring-sdk";
import { RecurringForm } from "./recurring-form";

export type RecurringSheetView =
	| { kind: "create" }
	| { kind: "options" | "edit" | "end" | "remove"; item: RecurringItem };

function getHeading(view: RecurringSheetView, month: string) {
	if (view.kind === "create") return { title: "Nova recorrência" };
	const { item } = view;
	if (view.kind === "edit") return { title: `Editar ${item.name}` };
	if (view.kind === "end") {
		return {
			title: `Encerrar ${item.name}?`,
			description: `Deixa de valer a partir de ${formatMonthWithYear(month)}. O histórico fica guardado.`,
		};
	}
	if (view.kind === "remove") {
		return {
			title: `Apagar ${item.name}?`,
			description: "O item é removido de vez, com o histórico dele.",
		};
	}
	const until = item.endMonth ? ` até ${formatMonthWithYear(item.endMonth)}` : "";
	return {
		title: item.name,
		description: `Desde ${formatMonthWithYear(item.startMonth)}${until}`,
	};
}

export function RecurringSheet({
	view,
	month,
	occurrence,
	isOpen,
	onOpenChange,
	onShow,
}: {
	view: RecurringSheetView;
	month: string;
	occurrence?: RecurringOccurrence;
	isOpen: boolean;
	onOpenChange: (open: boolean) => void;
	onShow: (view: RecurringSheetView) => void;
}) {
	return (
		<TaskSheet {...getHeading(view, month)} onOpenChange={onOpenChange} open={isOpen}>
			<SheetBody
				month={month}
				occurrence={occurrence}
				onClose={() => onOpenChange(false)}
				onShow={onShow}
				view={view}
			/>
		</TaskSheet>
	);
}

function SheetBody({
	view,
	month,
	occurrence,
	onClose,
	onShow,
}: {
	view: RecurringSheetView;
	month: string;
	occurrence?: RecurringOccurrence;
	onClose: () => void;
	onShow: (view: RecurringSheetView) => void;
}) {
	const update = useUpdateRecurring();
	const remove = useDeleteRecurring();
	const setPaid = useSetRecurringPaid();

	async function run(action: Promise<object>, message: string) {
		try {
			await action;
			toast.success(message);
			onClose();
		} catch {
			// The global mutation handler shows the error.
		}
	}

	if (view.kind === "create") return <RecurringForm month={month} onDone={onClose} />;

	const { item } = view;
	if (view.kind === "edit") {
		return <RecurringForm item={item} month={month} onDone={onClose} />;
	}
	if (view.kind === "end") {
		return (
			<ConfirmActions
				confirmLabel="Encerrar"
				isPending={update.isPending}
				onCancel={onClose}
				onConfirm={() =>
					// Ending from this month on: the last valid month is the one before.
					run(
						update.mutateAsync({ id: item.id, endMonth: addMonths(month, -1) }),
						"Item encerrado. O histórico foi mantido.",
					)
				}
			/>
		);
	}
	if (view.kind === "remove") {
		return (
			<ConfirmActions
				confirmLabel="Apagar"
				isDestructive
				isPending={remove.isPending}
				onCancel={onClose}
				onConfirm={() => run(remove.mutateAsync(item.id), "Item apagado.")}
			/>
		);
	}

	const isEnded = item.endMonth !== null && item.endMonth < month;
	return (
		<div>
			{isEnded ? (
				<SheetOption
					disabled={update.isPending}
					onClick={() =>
						run(update.mutateAsync({ id: item.id, endMonth: null }), "Item reativado.")
					}
				>
					Reativar
				</SheetOption>
			) : (
				<>
					{occurrence?.status === "paid_manual" ? (
						<SheetOption
							disabled={setPaid.isPending}
							onClick={() =>
								setPaid.mutate({ id: item.id, month, paid: false }, { onSuccess: onClose })
							}
						>
							Desfazer marcação
						</SheetOption>
					) : null}
					<SheetOption onClick={() => onShow({ kind: "edit", item })}>Editar</SheetOption>
					<SheetOption
						onClick={() => {
							if (item.startMonth >= month) {
								toast.error("Este item começa neste mês. Apague-o ou edite o período.");
								return;
							}
							onShow({ kind: "end", item });
						}}
					>
						Encerrar
					</SheetOption>
				</>
			)}
			<SheetOption onClick={() => onShow({ kind: "remove", item })} tone="danger">
				Apagar
			</SheetOption>
		</div>
	);
}
