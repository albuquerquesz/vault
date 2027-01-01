import type { ReactNode } from "react";
import { Mascot } from "@/components/brand/mascot";
import {
	getMascotExpression,
	type MascotMoment,
} from "@/components/brand/mascot-expression";

/** Card for a screen with nothing to list, or whose main data failed. */
export function EmptyPanel({
	title,
	description,
	mascot,
	children,
}: {
	title: string;
	description?: ReactNode;
	mascot?: MascotMoment;
	children?: ReactNode;
}) {
	return (
		<section className="grid justify-items-center rounded-2xl border border-border bg-card px-5 py-8 text-center">
			{mascot ? (
				<Mascot className="mb-4 h-32" expression={getMascotExpression(mascot)} />
			) : null}
			<h2 className="text-[1.1875rem] leading-tight font-[750] tracking-[-0.02em] text-balance">
				{title}
			</h2>
			{description ? (
				<div className="mt-1.5 max-w-[52ch] space-y-2 text-[0.9375rem] text-pretty text-muted-foreground">
					{description}
				</div>
			) : null}
			{children ? <div className="mt-4">{children}</div> : null}
		</section>
	);
}

/** Whole screen without its main data: the owl looks up and offers a retry. */
export function ErrorPanel({
	title,
	description,
	children,
}: {
	title: string;
	description: ReactNode;
	children: ReactNode;
}) {
	return (
		<div role="alert">
			<EmptyPanel description={description} mascot="error" title={title}>
				{children}
			</EmptyPanel>
		</div>
	);
}
