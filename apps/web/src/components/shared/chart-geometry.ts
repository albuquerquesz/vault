export type ChartPoint = { x: number; y: number };

function round(value: number) {
	return Math.round(value * 10) / 10;
}

function toCoordinates({ x, y }: ChartPoint) {
	return `${round(x)} ${round(y)}`;
}

export function getLinePath(points: ChartPoint[]) {
	if (points.length === 0) return "";
	return `M${points.map(toCoordinates).join("L")}`;
}

/** Slope at each point, flat at peaks so the curve never overshoots the data. */
function getTangents(points: ChartPoint[]) {
	const slopes = points
		.slice(1)
		.map((point, index) => (point.y - points[index].y) / (point.x - points[index].x));

	return points.map((_, index) => {
		if (index === 0) return slopes[0];
		if (index === points.length - 1) return slopes[index - 1];
		const before = slopes[index - 1];
		const after = slopes[index];
		if (before * after <= 0) return 0;
		return (2 * before * after) / (before + after);
	});
}

/** Smooth path that goes through every point and keeps rising data rising. */
export function getSmoothPath(points: ChartPoint[]) {
	if (points.length < 3) return getLinePath(points);

	const tangents = getTangents(points);
	const curves = points.slice(1).map((point, index) => {
		const previous = points[index];
		const third = (point.x - previous.x) / 3;
		const leaving = { x: previous.x + third, y: previous.y + tangents[index] * third };
		const arriving = { x: point.x - third, y: point.y - tangents[index + 1] * third };
		return `C${[leaving, arriving, point].map(toCoordinates).join(" ")}`;
	});
	return `M${toCoordinates(points[0])}${curves.join("")}`;
}

/** Same line closed down to the baseline. */
export function getAreaPath(linePath: string, points: ChartPoint[], baseline: number) {
	if (points.length === 0) return "";
	const first = { x: points[0].x, y: baseline };
	const last = { x: points[points.length - 1].x, y: baseline };
	return `${linePath}L${toCoordinates(last)}L${toCoordinates(first)}Z`;
}

export function findNearestIndex(positions: number[], x: number) {
	return positions.reduce(
		(nearest, position, index) =>
			Math.abs(position - x) < Math.abs(positions[nearest] - x) ? index : nearest,
		0,
	);
}

/** Days written under the ruler, without the ones too close to the chosen day. */
export function getRulerLabels({
	days,
	selectedDay,
	dayWidth,
	clearance,
}: {
	days: number;
	selectedDay: number | null;
	dayWidth: number;
	clearance: number;
}) {
	return [1, 5, 10, 15, 20, 25, days].filter(
		(day) => selectedDay === null || Math.abs(day - selectedDay) * dayWidth > clearance,
	);
}

/** Round numbers that cover the values, for the side labels of a chart. */
export function getScale(values: number[], intervals = 2) {
	const lowest = Math.min(...values);
	const highest = Math.max(...values);
	const roughStep = (highest - lowest || Math.abs(highest) || 1) / intervals;
	const magnitude = 10 ** Math.floor(Math.log10(roughStep));
	const factor = [1, 2, 2.5, 3, 5, 10].find((option) => option * magnitude >= roughStep);
	const step = (factor ?? 10) * magnitude;
	const start = Math.floor(lowest / step) * step;
	const count = Math.max(1, Math.ceil((highest - start) / step));
	return Array.from({ length: count + 1 }, (_, index) => start + index * step);
}
