import type { ReactNode } from "react";
import { Mascot } from "@/components/brand/mascot";
import {
	getMascotExpression,
	type MascotMoment,
} from "@/components/brand/mascot-expression";

/** Message that takes the whole screen: errors, missing pages and warnings. */
export function FullScreenMessage({
	moment,
	title,
	description,
	children,
}: {
	moment: MascotMoment;
	title: string;
	description: ReactNode;
	children?: ReactNode;
}) {
	return (
		<section className="flex min-h-full w-full flex-1 flex-col items-center justify-center bg-background px-5 py-10 text-foreground">
			<div className="w-full max-w-md">
				<Mascot
					className="mx-auto size-36"
					crop="perched"
					expression={getMascotExpression(moment)}
				/>
				<div className="rounded-3xl border border-border bg-card p-6 text-center">
					<h1 className="text-2xl leading-tight font-[750] tracking-[-0.025em] text-balance">
						{title}
					</h1>
					<div className="mt-2 text-base leading-relaxed text-pretty text-muted-foreground">
						{description}
					</div>
					{children}
				</div>
			</div>
		</section>
	);
}
