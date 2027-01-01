import { createFileRoute, redirect } from "@tanstack/react-router";
import { MonthlySpendingGoalPage } from "@/components/monthly-spending-goal-page";
import { getMonthValue } from "@/features/finance/sdk";
import { parseMonthSearch } from "@/lib/month-search";
import { authClient } from "@/lib/auth-client";
import { isDevAuthBypassEnabled } from "@/lib/dev-auth";

export const Route = createFileRoute("/spending-goal")({
	validateSearch: (search): { month?: string } => ({
		month: parseMonthSearch(search.month),
	}),
	beforeLoad: async () => {
		if (isDevAuthBypassEnabled()) return;

		const session = await authClient.getSession();
		if (!session?.data) {
			throw redirect({ to: "/login", replace: true });
		}
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { month } = Route.useSearch();
	return <MonthlySpendingGoalPage initialMonth={month ?? getMonthValue()} />;
}
