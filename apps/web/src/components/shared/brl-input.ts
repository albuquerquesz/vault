const currencyFormat = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});

/** Integer amount in cents as BRL (4000 → "R$ 40,00"). */
export function formatBrlFromCents(cents: number) {
	return currencyFormat.format(cents / 100);
}

/** Digits-only mask: typed digits are treated as cents ("4000" → "R$ 40,00"). */
export function maskBrlInput(raw: string) {
	const digits = raw.replace(/\D/g, "");
	return digits ? formatBrlFromCents(Number.parseInt(digits, 10)) : "";
}

/** Masked BRL text back to cents ("R$ 40,00" → 4000), NaN when empty. */
export function parseBrlInputToCents(formatted: string) {
	return Number.parseInt(formatted.replace(/\D/g, ""), 10);
}
