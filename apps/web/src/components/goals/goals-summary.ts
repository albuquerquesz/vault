import type { GoalPlan } from "@/features/finance/goals-sdk";
import type { Goal } from "@/features/finance/sdk";

type GoalAmounts = Pick<Goal, "targetAmount" | "currentAmount" | "isCompleted">;

export function getGoalPercent({
	targetAmount,
	currentAmount,
}: Pick<Goal, "targetAmount" | "currentAmount">) {
	if (targetAmount <= 0) return 0;
	return Math.min(Math.max((currentAmount / targetAmount) * 100, 0), 100);
}

export function getGoalRemaining({
	targetAmount,
	currentAmount,
}: Pick<Goal, "targetAmount" | "currentAmount">) {
	return Math.max(Math.round((targetAmount - currentAmount) * 100), 0) / 100;
}

/** Reached the amount, or was marked as completed by hand. */
export function isGoalDone(goal: GoalAmounts) {
	return goal.isCompleted || getGoalRemaining(goal) === 0;
}

/** What to put aside each month to meet every deadline still ahead. */
export function sumPerMonth(plans: Pick<GoalPlan, "perMonth" | "isPastDue" | "isComplete">[]) {
	const cents = plans
		.filter((plan) => !plan.isPastDue && !plan.isComplete)
		.reduce((sum, plan) => sum + Math.round((plan.perMonth ?? 0) * 100), 0);
	return cents / 100;
}
