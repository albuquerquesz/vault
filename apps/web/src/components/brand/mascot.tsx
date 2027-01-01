import { cn } from "@vault/ui/lib/utils";
import type { ReactNode } from "react";
import type { MascotExpression } from "@/components/brand/mascot-expression";

const VIEW_BOX = {
	full: "140 80 720 870",
	/** Cut below the chest, to rest on the top edge of a card. */
	perched: "196 60 608 608",
};

const CHEST_PATH = [
	"M404 606V616A24 24 0 0 0 452 616V606",
	"M476 606V616A24 24 0 0 0 524 616V606",
	"M548 606V616A24 24 0 0 0 596 616V606",
	"M368 674V684A24 24 0 0 0 416 684V674",
	"M440 674V684A24 24 0 0 0 488 684V674",
	"M512 674V684A24 24 0 0 0 560 684V674",
	"M584 674V684A24 24 0 0 0 632 684V674",
	"M404 742V752A24 24 0 0 0 452 752V742",
	"M476 742V752A24 24 0 0 0 524 752V742",
	"M548 742V752A24 24 0 0 0 596 752V742",
	"M440 810V820A24 24 0 0 0 488 820V810",
	"M512 810V820A24 24 0 0 0 560 820V810",
].join("");

const LEFT_EYE: Record<MascotExpression, ReactNode> = {
	calm: (
		<>
			<path
				className="fill-[#faf7f5]"
				d="M255.3 346H492.7A119 119 0 1 1 255.3 346Z"
			/>
			<path className="fill-black" d="M350 346H454A53 53 0 1 1 350 346Z" />
			<path
				className="fill-(--mascot-eyelid)"
				d="M255.3 346A119 119 0 0 1 492.7 346V348H255.3Z"
			/>
		</>
	),
	alert: (
		<>
			<path
				className="fill-[#faf7f5]"
				d="M283.6 277H464.4A119 119 0 1 1 283.6 277Z"
			/>
			<path
				className="fill-black"
				d="M334 356.2A53 53 0 1 1 440 356.2A53 53 0 1 1 334 356.2Z"
			/>
			<path
				className="fill-(--mascot-eyelid)"
				d="M283.3 278A119 119 0 0 1 464.7 278Z"
			/>
		</>
	),
	satisfied: (
		<>
			<path
				className="fill-(--mascot-eyelid)"
				d="M255 354.4A119 119 0 1 1 493 354.4A119 119 0 1 1 255 354.4Z"
			/>
			<path
				className="fill-none stroke-[#faf7f5]"
				d="M314 386C330 334 424 334 440 386"
				strokeLinecap="round"
				strokeWidth="20"
			/>
		</>
	),
};

/** Draws the left half of a pair and its mirror image. */
function Pair({ children }: { children: ReactNode }) {
	return (
		<>
			{children}
			<g transform="translate(1000 0) scale(-1 1)">{children}</g>
		</>
	);
}

/** The owl. Always decorative: whatever it reacts to is also written nearby. */
export function Mascot({
	expression,
	crop = "full",
	className,
}: {
	expression: MascotExpression;
	crop?: keyof typeof VIEW_BOX;
	className?: string;
}) {
	return (
		<svg
			aria-hidden="true"
			className={cn("block shrink-0", className)}
			data-expression={expression}
			focusable="false"
			viewBox={VIEW_BOX[crop]}
		>
			<Pair>
				<path
					className="fill-brand"
					d="M370 900H474A52 52 0 0 1 370 900Z"
				/>
			</Pair>
			<path
				className="fill-(--mascot-body)"
				d="M500 110C680 110 776 212 776 372C776 470 752 540 752 640C752 800 640 904 500 904C360 904 248 800 248 640C248 540 224 470 224 372C224 212 320 110 500 110Z"
			/>
			<path
				className="fill-none stroke-(--mascot-chest)"
				d={CHEST_PATH}
				strokeLinecap="round"
				strokeWidth="11"
			/>
			<Pair>
				<path
					className="fill-(--mascot-wing)"
					d="M240 500C186 590 196 744 300 846C350 740 340 590 240 500Z"
				/>
			</Pair>
			<Pair>{LEFT_EYE[expression]}</Pair>
			<path
				className="fill-brand"
				d="M500 414C520 440 544 458 544 488C544 522 516 544 500 580C484 544 456 522 456 488C456 458 480 440 500 414Z"
			/>
		</svg>
	);
}
