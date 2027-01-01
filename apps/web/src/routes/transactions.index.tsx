import { createFileRoute } from "@tanstack/react-router";
import { TransactionsPage } from "@/components/transactions-page/transactions-page";

export const Route = createFileRoute("/transactions/")({
	component: TransactionsPage,
});
