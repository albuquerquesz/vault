"use client";

import { Button } from "@vault/ui/components/button";
import { cn } from "@vault/ui/lib/utils";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import {
	addMonths,
	capitalize,
	formatMonthName,
	formatMonthWithYear,
	getMonthOf,
	getToday,
} from "@/components/shared/finance-dates";

/** How far back the screens go, the current month included. */
const MONTHS_AVAILABLE = 12;

export function MonthStepper({
	month,
	onMonthChange,
	isLong = false,
	className,
}: {
	month: string;
	onMonthChange: (month: string) => void;
	isLong?: boolean;
	className?: string;
}) {
	const currentMonth = getMonthOf(getToday());
	const firstMonth = addMonths(currentMonth, 1 - MONTHS_AVAILABLE);
	const isCurrentYear = month.slice(0, 4) === currentMonth.slice(0, 4);
	const label =
		isLong || !isCurrentYear ? formatMonthWithYear(month) : formatMonthName(month);

	return (
		<div className={cn("flex items-center font-semibold", className)}>
			<Button
				aria-label="Mês anterior"
				disabled={month <= firstMonth}
				onClick={() => onMonthChange(addMonths(month, -1))}
				size="icon"
				variant="ghost"
			>
				<ChevronLeftIcon className="size-5" />
			</Button>
			<span aria-live="polite" className="whitespace-nowrap">
				{capitalize(label)}
			</span>
			<Button
				aria-label="Próximo mês"
				disabled={month >= currentMonth}
				onClick={() => onMonthChange(addMonths(month, 1))}
				size="icon"
				variant="ghost"
			>
				<ChevronRightIcon className="size-5" />
			</Button>
		</div>
	);
}
