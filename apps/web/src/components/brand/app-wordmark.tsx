import { APP_NAME } from "@vault/config/brand.js";
import { cn } from "@vault/ui/lib/utils";

/**
 * The name as a drawing: the "a" repeats the owl's eye. It does not follow
 * `APP_NAME`; a new name needs a new drawing here.
 */
export function AppWordmark({ className }: { className?: string }) {
	return (
		<svg
			aria-label={APP_NAME}
			className={cn("h-[26px] w-auto shrink-0 fill-current", className)}
			role="img"
			viewBox="0 8 231 92"
		>
			<path d="M0 36H22V43C27 37 34 34 44 35V57C29 55 22 62 22 74V100H0Z" />
			<path
				d="M117 36V100H95V96A33.5 33.5 0 1 1 95 40V36ZM61 66H97A18 18 0 0 1 61 66Z"
				fillRule="evenodd"
			/>
			<path d="M129 36H151V67A12 12 0 0 0 175 67V36H197V67A34 34 0 0 1 129 67Z" />
			<path d="M209 8H231V100H209Z" />
		</svg>
	);
}
