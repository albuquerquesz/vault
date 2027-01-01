"use client";

import { cn } from "@vault/ui/lib/utils";

/** Choice between a few exclusive options, all visible. */
export function SegmentedControl<Value extends string>({
	label,
	options,
	value,
	onValueChange,
	className,
}: {
	label: string;
	options: readonly { value: Value; label: string }[];
	value: Value;
	onValueChange: (value: Value) => void;
	className?: string;
}) {
	return (
		<div
			aria-label={label}
			className={cn(
				"grid auto-cols-fr grid-flow-col rounded-[15px] bg-muted p-1",
				className,
			)}
			role="group"
		>
			{options.map((option) => (
				<button
					aria-pressed={option.value === value}
					className="h-11 rounded-[11px] px-3 text-[0.9375rem] font-semibold text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm dark:aria-pressed:bg-[#48484d]"
					key={option.value}
					onClick={() => onValueChange(option.value)}
					type="button"
				>
					{option.label}
				</button>
			))}
		</div>
	);
}
