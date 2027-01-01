"use client";

import { Button } from "@vault/ui/components/button";
import { PageHeader } from "@/components/page-header";
import { EmptyPanel, ErrorPanel } from "@/components/shared/empty-panel";
import { ListSkeleton } from "@/components/shared/page-state";
import { Panel } from "@/components/shared/panels";
import { useSheetView } from "@/components/shared/task-sheet";
import { type Goal, useGoals } from "@/features/finance/sdk";
import { formatApiError } from "@/utils/api";
import { GoalCard } from "./goal-card";
import { GoalSheet, type GoalSheetView } from "./goal-sheet";
import { GoalsHero, SpendingGoalLink } from "./goals-hero";
import { isGoalDone } from "./goals-summary";

function GoalsContent({
	goals,
	onShow,
}: {
	goals: Goal[];
	onShow: (view: GoalSheetView) => void;
}) {
	const ongoing = goals.filter((goal) => !isGoalDone(goal));
	const done = goals.filter(isGoalDone);

	if (goals.length === 0) {
		return (
			<>
				<EmptyPanel
					description="Crie uma com valor e prazo para ver quanto guardar por mês."
					title="Nenhuma meta ainda"
				>
					<Button onClick={() => onShow({ kind: "create" })}>Nova meta</Button>
				</EmptyPanel>
				<SpendingGoalLink />
			</>
		);
	}

	return (
		<>
			{ongoing.length > 0 ? (
				<GoalsHero goals={ongoing} />
			) : (
				<EmptyPanel
					description="Você guardou tudo o que planejou."
					mascot="goal-completed"
					title="Todas as metas concluídas"
				/>
			)}
			<div className="grid min-w-0 items-start gap-3 lg:grid-cols-2 lg:gap-4">
				{[...ongoing, ...done].map((goal) => (
					<GoalCard goal={goal} key={goal.id} onShow={onShow} />
				))}
			</div>
			<SpendingGoalLink className={ongoing.length > 0 ? "lg:hidden" : undefined} />
		</>
	);
}

export function GoalsPage() {
	const query = useGoals();
	const sheet = useSheetView<GoalSheetView>({ kind: "create" });

	return (
		<>
			<PageHeader
				action={{ label: "Nova meta", onClick: () => sheet.show({ kind: "create" }) }}
				title="Metas"
			/>
			<GoalSheet
				isOpen={sheet.isOpen}
				onOpenChange={sheet.setIsOpen}
				onShow={sheet.show}
				view={sheet.view}
			/>
			<div className="grid min-w-0 gap-3 lg:gap-4">
				{query.isPending ? (
					<Panel className="rounded-3xl" title="Falta guardar">
						<div className="mt-3">
							<ListSkeleton rows={4} />
						</div>
					</Panel>
				) : null}
				{query.isError ? (
					<ErrorPanel
						description={formatApiError(query.error)}
						title="Não deu para abrir as metas"
					>
						<Button onClick={() => query.refetch()}>Tentar de novo</Button>
					</ErrorPanel>
				) : null}
				{query.isSuccess ? <GoalsContent goals={query.data} onShow={sheet.show} /> : null}
			</div>
		</>
	);
}
