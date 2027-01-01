import { Loader2 } from "lucide-react";
import { AppSymbol } from "@/components/brand/app-symbol";

export default function Loader() {
	return (
		<div
			className="flex h-full min-h-60 flex-col items-center justify-center gap-4"
			role="status"
		>
			<AppSymbol className="size-16" />
			<Loader2
				aria-hidden="true"
				className="size-5 animate-spin text-muted-foreground"
			/>
			<span className="sr-only">Carregando</span>
		</div>
	);
}
