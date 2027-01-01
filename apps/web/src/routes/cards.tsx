import { createFileRoute, redirect } from "@tanstack/react-router";
import { CreditCardsPage } from "@/components/cards/credit-cards-page";
import { InstallmentsPage } from "@/components/cards/installments-page";
import { getMonthValue } from "@/features/finance/sdk";
import { parseMonthSearch } from "@/lib/month-search";
import { authClient } from "@/lib/auth-client";
import { isDevAuthBypassEnabled } from "@/lib/dev-auth";

type CardsSearch = { month?: string; section?: "installments" };

export const Route = createFileRoute("/cards")({
	validateSearch: (search): CardsSearch => ({
		month: parseMonthSearch(search.month),
		section: search.section === "installments" ? "installments" : undefined,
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
	const { month, section } = Route.useSearch();
	if (section === "installments") return <InstallmentsPage />;
	return <CreditCardsPage initialMonth={month ?? getMonthValue()} />;
}
