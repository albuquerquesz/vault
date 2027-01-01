"use client";

import { Button } from "@vault/ui/components/button";
import { PlusIcon } from "lucide-react";
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { MonthStepper } from "@/components/shared/month-stepper";

type HeaderSlots = {
	title: HTMLElement | null;
	action: HTMLElement | null;
};

const HeaderSlotsContext = createContext<HeaderSlots>({ title: null, action: null });

/** Lets each page fill the title and the action of the app header. */
export function useHeaderSlots() {
	const [title, setTitle] = useState<HTMLElement | null>(null);
	const [action, setAction] = useState<HTMLElement | null>(null);
	const slots = useMemo(() => ({ title, action }), [title, action]);
	return { slots, setTitle, setAction };
}

export function HeaderSlotsProvider({
	slots,
	children,
}: {
	slots: HeaderSlots;
	children: ReactNode;
}) {
	return (
		<HeaderSlotsContext.Provider value={slots}>{children}</HeaderSlotsContext.Provider>
	);
}

/**
 * Title and main action of a page, shown in the app header. On desktop the
 * menu already names the page, so the title stays for screen readers only.
 */
export function PageHeader({
	title,
	month,
	onMonthChange,
	action,
}: {
	title: string;
	/** Shown in place of the title on the phone. */
	month?: string;
	onMonthChange?: (month: string) => void;
	action?: { label: string; onClick: () => void };
}) {
	const slots = useContext(HeaderSlotsContext);
	const hasMonth = month !== undefined && onMonthChange !== undefined;

	return (
		<>
			<h1 className="sr-only">{title}</h1>
			{slots.title
				? createPortal(
						hasMonth ? (
							<MonthStepper month={month} onMonthChange={onMonthChange} />
						) : (
							<span
								aria-hidden="true"
								className="text-lg font-semibold tracking-[-0.02em]"
							>
								{title}
							</span>
						),
						slots.title,
					)
				: null}
			{action && slots.action
				? createPortal(
						<>
							<Button
								aria-label={action.label}
								className="lg:hidden"
								onClick={action.onClick}
								size="icon"
								variant="ghost"
							>
								<PlusIcon className="size-[22px]" />
							</Button>
							<Button className="max-lg:hidden" onClick={action.onClick}>
								<PlusIcon className="size-5" data-icon="inline-start" />
								{action.label}
							</Button>
						</>,
						slots.action,
					)
				: null}
		</>
	);
}
