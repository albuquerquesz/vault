import { cn } from "@vault/ui/lib/utils";

function SymbolEye() {
	return (
		<>
			<path
				className="fill-(--symbol-eyelid)"
				d="M3.29 36.5A22.5 22.5 0 0 1 45.71 36.5Z"
			/>
			<path
				className="fill-(--symbol-eye)"
				d="M2.2 41.5H46.8A22.5 22.5 0 1 1 2.2 41.5Z"
			/>
			<path
				className="fill-(--symbol-pupil)"
				d="M19.5 41V41.5A10 10 0 1 0 39.5 41.5V41Z"
			/>
		</>
	);
}

/** Owl face used as the product mark. Decorative: the name is always nearby. */
export function AppSymbol({ className }: { className?: string }) {
	return (
		<svg
			aria-hidden="true"
			className={cn("size-[34px] shrink-0", className)}
			focusable="false"
			viewBox="0 0 96 96"
		>
			<SymbolEye />
			<g transform="translate(96 0) scale(-1 1)">
				<SymbolEye />
			</g>
			<path
				className="fill-brand"
				d="M48 57C52 62 56.5 65 56.5 70.5C56.5 77 51 81 48 87.5C45 81 39.5 77 39.5 70.5C39.5 65 44 62 48 57Z"
			/>
		</svg>
	);
}
