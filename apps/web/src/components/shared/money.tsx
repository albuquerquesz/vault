"use client";

import { cn } from "@vault/ui/lib/utils";
import { useMonetaryVisibility } from "@/components/monetary-visibility";

const amountFormat = new Intl.NumberFormat("pt-BR", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

const MINOR_CLASS = "text-[0.79em] font-medium opacity-85";

/**
 * Amount in reais with the integer part in evidence. Hidden when the person
 * chose to hide values.
 */
export function Money({
	value,
	sign,
	className,
}: {
	value: number;
	/** Shown before the amount, such as "+" for money in. */
	sign?: string;
	className?: string;
}) {
	const { isVisible } = useMonetaryVisibility();
	const [integer, cents] = amountFormat.format(Math.abs(value)).split(",");
	const shownSign = sign ?? (value < 0 ? "−" : undefined);

	if (!isVisible) {
		return (
			<span className={cn("whitespace-nowrap", className)}>
				<span className={MINOR_CLASS}>R$ </span>
				<span aria-hidden="true" className="font-[750]">
					••••
				</span>
				<span className="sr-only">valor oculto</span>
			</span>
		);
	}

	return (
		<span className={cn("whitespace-nowrap tabular-nums", className)}>
			{shownSign ? `${shownSign} ` : null}
			<span className={MINOR_CLASS}>R$ </span>
			<span className="font-[750]">{integer}</span>
			<span className={MINOR_CLASS}>,{cents}</span>
		</span>
	);
}

/** The single large amount of a screen. */
export function HeroMoney({
	value,
	className,
}: {
	value: number;
	className?: string;
}) {
	const { isVisible } = useMonetaryVisibility();
	const [integer, cents] = amountFormat.format(Math.abs(value)).split(",");
	const minor = "text-[0.45em] font-medium tracking-[-0.015em] text-muted-foreground";

	return (
		<p
			className={cn(
				"text-[clamp(2.625rem,13.4vw,3.25rem)] leading-[1.1] tracking-[-0.035em] whitespace-nowrap lg:text-[4.375rem]",
				className,
			)}
		>
			<span className={minor}>{value < 0 ? "− R$ " : "R$ "}</span>
			{isVisible ? (
				<>
					<span className="font-[750]">{integer}</span>
					<span className={minor}>,{cents}</span>
				</>
			) : (
				<>
					<span aria-hidden="true" className="font-[750]">
						••••
					</span>
					<span className="sr-only">valor oculto</span>
				</>
			)}
		</p>
	);
}

export function formatAmount(value: number) {
	return `R$ ${amountFormat.format(value)}`;
}
