import { APP_NAME } from "@vault/config/brand.js";
import { cn } from "@vault/ui/lib/utils";
import { AppSymbol } from "@/components/brand/app-symbol";

/** Product mark followed by the product name. */
export function AppLogo({
	className,
	symbolClassName,
}: {
	className?: string;
	symbolClassName?: string;
}) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-2.5 text-[1.75rem] leading-none font-extrabold tracking-[-0.045em] text-foreground",
				className,
			)}
		>
			<AppSymbol className={symbolClassName} />
			{APP_NAME}
		</span>
	);
}
