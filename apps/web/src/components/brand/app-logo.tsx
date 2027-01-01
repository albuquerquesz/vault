import { cn } from "@vault/ui/lib/utils";
import { AppSymbol } from "@/components/brand/app-symbol";
import { AppWordmark } from "@/components/brand/app-wordmark";

/** Product mark followed by the drawn name. */
export function AppLogo({ className }: { className?: string }) {
	return (
		<span className={cn("inline-flex items-center gap-2.5 text-foreground", className)}>
			<AppSymbol />
			<AppWordmark />
		</span>
	);
}
