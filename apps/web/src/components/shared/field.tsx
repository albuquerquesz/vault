"use client";

import { Input } from "@vault/ui/components/input";
import { Label } from "@vault/ui/components/label";
import { cn } from "@vault/ui/lib/utils";
import { type ReactNode, useId } from "react";

/** Labelled input of a sheet form. */
export function Field({
	label,
	hint,
	className,
	...input
}: React.ComponentProps<typeof Input> & { label: string; hint?: ReactNode }) {
	const id = useId();
	const hintId = `${id}-hint`;

	return (
		<div className="min-w-0 space-y-1.5">
			<Label htmlFor={id}>{label}</Label>
			<Input
				aria-describedby={hint ? hintId : undefined}
				className={cn("h-12", className)}
				id={id}
				{...input}
			/>
			{hint ? (
				<p className="text-[0.8125rem] text-muted-foreground" id={hintId}>
					{hint}
				</p>
			) : null}
		</div>
	);
}
