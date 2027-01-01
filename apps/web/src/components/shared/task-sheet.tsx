"use client";

import { Button } from "@vault/ui/components/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@vault/ui/components/sheet";
import { cn } from "@vault/ui/lib/utils";
import { type ReactNode, useState } from "react";
import { useIsDesktop } from "@/hooks/use-media-query";

/** Forms and options: from the bottom on the phone, from the side on desktop. */
export function TaskSheet({
	open,
	onOpenChange,
	title,
	description,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: ReactNode;
	children: ReactNode;
}) {
	const isDesktop = useIsDesktop();

	return (
		<Sheet onOpenChange={onOpenChange} open={open}>
			<SheetContent
				className="data-[side=right]:inset-y-4 data-[side=right]:right-4 data-[side=right]:h-auto data-[side=right]:w-[460px] data-[side=right]:rounded-3xl data-[side=right]:border data-[side=right]:sm:max-w-none"
				side={isDesktop ? "right" : "bottom"}
			>
				<SheetHeader className="shrink-0 px-[18px] pt-5 pr-16 pb-3 lg:px-6 lg:pt-6">
					<SheetTitle>{title}</SheetTitle>
					{description ? <SheetDescription>{description}</SheetDescription> : null}
				</SheetHeader>
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[18px] pt-1 pb-[max(1.75rem,env(safe-area-inset-bottom,0px))] lg:px-6 lg:pb-6">
					{children}
				</div>
			</SheetContent>
		</Sheet>
	);
}

/** One line of an options sheet. */
export function SheetOption({
	tone,
	className,
	...props
}: React.ComponentProps<"button"> & { tone?: "danger" }) {
	return (
		<button
			className={cn(
				"flex min-h-[54px] w-full items-center border-t border-border text-left text-base font-semibold focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
				tone === "danger" && "text-destructive",
				className,
			)}
			type="button"
			{...props}
		/>
	);
}

/** Last step before something that removes or ends data. */
export function ConfirmActions({
	confirmLabel,
	isDestructive = false,
	isPending,
	onConfirm,
	onCancel,
}: {
	confirmLabel: string;
	isDestructive?: boolean;
	isPending: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}) {
	return (
		<div className="grid grid-cols-2 gap-2.5 pt-2">
			<Button className="h-[50px]" onClick={onCancel} variant="outline">
				Cancelar
			</Button>
			<Button
				className={cn(
					"h-[50px]",
					isDestructive &&
						"bg-destructive text-background hover:bg-destructive/85 dark:bg-destructive dark:hover:bg-destructive/85",
				)}
				disabled={isPending}
				onClick={onConfirm}
			>
				{confirmLabel}
			</Button>
		</div>
	);
}

/** What the sheet shows; kept while it closes so that the content does not vanish. */
export function useSheetView<View>(initialView: View) {
	const [view, setView] = useState(initialView);
	const [isOpen, setIsOpen] = useState(false);

	return {
		view,
		isOpen,
		setIsOpen,
		close: () => setIsOpen(false),
		show: (next: View) => {
			setView(next);
			setIsOpen(true);
		},
	};
}
