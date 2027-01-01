import type { InstallmentsResult } from "@/features/finance/cards-sdk";
import { addMonths } from "@/components/shared/finance-dates";

/** What is left to pay today and after each coming month. */
export function getRemainingByMonth({
	summary,
	upcoming,
}: Pick<InstallmentsResult, "summary" | "upcoming">) {
	return upcoming.reduce(
		(points, { month, total }) => {
			const cents = Math.round(points[points.length - 1].remaining * 100 - total * 100);
			return [...points, { month, remaining: Math.max(cents, 0) / 100 }];
		},
		[{ month: "", remaining: summary.remainingAmount }],
	);
}

/** Month of the last installment; null without a date to start from. */
export function getLastInstallmentMonth(plans: InstallmentsResult["plans"]) {
	const months = plans.flatMap((plan) =>
		plan.nextExpectedDate && plan.remainingInstallments > 0
			? [addMonths(plan.nextExpectedDate.slice(0, 7), plan.remainingInstallments - 1)]
			: [],
	);
	return months.sort().at(-1) ?? null;
}
