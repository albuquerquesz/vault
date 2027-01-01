/** Calendar helpers on local dates. Months are `AAAA-MM`, days are `AAAA-MM-DD`. */

function pad(value: number) {
	return String(value).padStart(2, "0");
}

export function toDateKey(date: Date) {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getToday() {
	return toDateKey(new Date());
}

export function getMonthOf(date: string) {
	return date.slice(0, 7);
}

export function getDayOf(date: string) {
	return Number(date.slice(8, 10));
}

function parseMonth(month: string) {
	const [year, monthNumber] = month.split("-").map(Number);
	return new Date(year, monthNumber - 1, 1);
}

export function addMonths(month: string, delta: number) {
	const date = parseMonth(month);
	date.setMonth(date.getMonth() + delta);
	return getMonthOf(toDateKey(date));
}

export function getDaysInMonth(month: string) {
	const [year, monthNumber] = month.split("-").map(Number);
	return new Date(year, monthNumber, 0).getDate();
}

/** Days of the month already started; 0 for a future month, all for a past one. */
export function getElapsedDays(month: string, today: string) {
	const currentMonth = getMonthOf(today);
	if (month > currentMonth) return 0;
	if (month < currentMonth) return getDaysInMonth(month);
	return getDayOf(today);
}

export function getDaysBetween(from: string, to: string) {
	const day = 24 * 60 * 60 * 1000;
	return Math.round((Date.parse(to) - Date.parse(from)) / day);
}

export function capitalize(text: string) {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "dezembro" */
export function formatMonthName(month: string) {
	return parseMonth(month).toLocaleDateString("pt-BR", { month: "long" });
}

/** "dez" */
export function formatShortMonthName(month: string) {
	return parseMonth(month)
		.toLocaleDateString("pt-BR", { month: "short" })
		.replace(".", "");
}

/** "dezembro de 2026" */
export function formatMonthWithYear(month: string) {
	return parseMonth(month).toLocaleDateString("pt-BR", {
		month: "long",
		year: "numeric",
	});
}

/** "18/12/2026" */
export function formatFullDate(date: string) {
	const [year, month, day] = date.slice(0, 10).split("-");
	return `${day}/${month}/${year}`;
}

function getDayBefore(date: string) {
	const previous = new Date(`${date}T12:00:00`);
	previous.setDate(previous.getDate() - 1);
	return toDateKey(previous);
}

/** "Hoje", "Ontem" or "Quarta, 16 de dezembro". */
export function formatDayHeading(date: string, today = getToday()) {
	if (date === today) return "Hoje";
	if (date === getDayBefore(today)) return "Ontem";

	const weekday = new Date(`${date}T12:00:00`)
		.toLocaleDateString("pt-BR", { weekday: "long" })
		.replace("-feira", "");
	return `${capitalize(weekday)}, ${getDayOf(date)} de ${formatMonthName(getMonthOf(date))}`;
}

/** "Hoje", "Ontem" or "16 de dez". */
export function formatRecentDay(date: string, today = getToday()) {
	if (date === today) return "Hoje";
	if (date === getDayBefore(today)) return "Ontem";
	return `${getDayOf(date)} de ${formatShortMonthName(getMonthOf(date))}`;
}
