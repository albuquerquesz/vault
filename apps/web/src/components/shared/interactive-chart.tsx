"use client";

import { type KeyboardEvent, type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import useMeasure from "react-use-measure";
import { useMonetaryVisibility } from "@/components/monetary-visibility";
import {
	findNearestIndex,
	getAreaPath,
	getRulerLabels,
	type ChartPoint,
} from "@/components/shared/chart-geometry";
import { useIsDesktop } from "@/hooks/use-media-query";

/** Room under the baseline for the ruler and its labels. */
const RULER_HEIGHT = 42;
const TAG_GAP = 14;

type ChartFrame = {
	width: number;
	height: number;
	/** Vertical position of the zero line. */
	baseline: number;
	top: number;
	/** Chosen item. */
	index: number;
	/** Nobody is pointing at the chart. */
	isIdle: boolean;
};

type ChartDrawing = {
	plot: ReactNode;
	/** Horizontal position of each item, used to find the one being pointed. */
	positions: number[];
	tag: {
		content: ReactNode;
		anchor: ChartPoint;
		placement: "above" | "beside";
	};
};

const KEY_STEPS: Record<string, number> = {
	ArrowLeft: -1,
	ArrowDown: -1,
	ArrowRight: 1,
	ArrowUp: 1,
};

function clamp(value: number, min: number, max: number) {
	return Math.max(min, Math.min(max, value));
}

/** Chart whose tag follows the finger, the mouse or the arrow keys. */
export function InteractiveChart({
	label,
	height: mobileHeight,
	desktopHeight,
	itemCount,
	defaultIndex,
	describe,
	draw,
}: {
	label: string;
	height: number;
	desktopHeight: number;
	itemCount: number;
	defaultIndex: number;
	describe: (index: number) => string;
	draw: (frame: ChartFrame) => ChartDrawing;
}) {
	const [containerRef, { width }] = useMeasure();
	const tagRef = useRef<HTMLDivElement>(null);
	const [chosenIndex, setChosenIndex] = useState<number | null>(null);
	const { isVisible } = useMonetaryVisibility();
	const isDesktop = useIsDesktop();
	const height = isDesktop ? desktopHeight : mobileHeight;
	const index = clamp(chosenIndex ?? defaultIndex, 0, itemCount - 1);
	const baseline = height - RULER_HEIGHT;
	const drawing =
		width > 0
			? draw({
					width,
					height,
					baseline,
					top: isDesktop ? 16 : 10,
					index,
					isIdle: chosenIndex === null,
				})
			: null;

	// The tag depends on its own size to stay inside the chart.
	useLayoutEffect(() => {
		const tag = tagRef.current;
		if (!tag || !drawing) return;
		const { anchor, placement } = drawing.tag;
		const maxLeft = Math.max(0, width - tag.offsetWidth);

		if (placement === "above") {
			tag.style.left = `${clamp(anchor.x - tag.offsetWidth / 2, 0, maxLeft)}px`;
			tag.style.top = `${Math.max(0, anchor.y - tag.offsetHeight - TAG_GAP)}px`;
			return;
		}

		const fitsAfter = anchor.x + TAG_GAP + tag.offsetWidth <= width + 4;
		const left = fitsAfter
			? anchor.x + TAG_GAP
			: anchor.x - TAG_GAP - tag.offsetWidth;
		const middle = anchor.y + (baseline - anchor.y) / 2 - tag.offsetHeight / 2;
		const beside = fitsAfter ? middle : anchor.y - tag.offsetHeight - 12;
		tag.style.left = `${clamp(left, 0, maxLeft)}px`;
		tag.style.top = `${clamp(beside, 0, baseline - tag.offsetHeight - 4)}px`;
	});

	function choosePointed(event: PointerEvent<HTMLDivElement>) {
		if (!drawing) return;
		const isHover = event.pointerType === "mouse";
		if (event.type === "pointermove" && !isHover && event.buttons === 0) return;
		const { left } = event.currentTarget.getBoundingClientRect();
		setChosenIndex(findNearestIndex(drawing.positions, event.clientX - left));
	}

	function chooseWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
		const next = getKeyboardIndex(event.key, index, itemCount);
		if (next === null) return;
		event.preventDefault();
		setChosenIndex(next);
	}

	return (
		<div
			aria-label={label}
			aria-valuemax={itemCount}
			aria-valuemin={1}
			aria-valuenow={index + 1}
			aria-valuetext={isVisible ? describe(index) : "Valores ocultos"}
			className="relative mt-3 cursor-pointer touch-pan-y rounded-lg select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
			onKeyDown={chooseWithKeyboard}
			onPointerDown={choosePointed}
			onPointerLeave={(event) => {
				if (event.pointerType === "mouse") setChosenIndex(null);
			}}
			onPointerMove={choosePointed}
			ref={containerRef}
			role="slider"
			style={{ height }}
			tabIndex={0}
		>
			{drawing ? (
				<>
					<svg
						aria-hidden="true"
						className="absolute inset-0 overflow-visible"
						height={height}
						width={width}
					>
						{drawing.plot}
					</svg>
					<div
						className="pointer-events-none absolute rounded-[10px] bg-tag px-3 py-1.5 text-[0.84375rem] leading-snug whitespace-nowrap text-tag-foreground"
						ref={tagRef}
					>
						{drawing.tag.content}
					</div>
				</>
			) : null}
		</div>
	);
}

function getKeyboardIndex(key: string, index: number, itemCount: number) {
	if (key === "Home") return 0;
	if (key === "End") return itemCount - 1;
	const step = KEY_STEPS[key];
	if (!step) return null;
	return clamp(index + step, 0, itemCount - 1);
}

export function getDayPosition(day: number, days: number, width: number) {
	return 2 + (day / days) * (width - 7);
}

function Tick({ x, y, isPast }: { x: number; y: number; isPast: boolean }) {
	return (
		<line
			className={isPast ? "stroke-foreground" : "stroke-tick"}
			strokeLinecap="round"
			strokeWidth="2"
			x1={x}
			x2={x}
			y1={y + 5}
			y2={y + 14}
		/>
	);
}

function getAnchor(isFirst: boolean, isLast: boolean) {
	if (isFirst) return "start";
	if (isLast) return "end";
	return "middle";
}

export function AxisLabel({
	x,
	y,
	edge,
	isStrong = false,
	children,
}: {
	x: number;
	y: number;
	edge?: "first" | "last";
	isStrong?: boolean;
	children: ReactNode;
}) {
	return (
		<text
			className={
				isStrong
					? "fill-foreground text-[13px] font-bold"
					: "fill-muted-foreground text-[13px]"
			}
			textAnchor={getAnchor(edge === "first", edge === "last")}
			x={x}
			y={y}
		>
			{children}
		</text>
	);
}

/** One tick per day of the month; the ones already lived are darker. */
export function MonthRuler({
	width,
	height,
	baseline,
	days,
	elapsedDays,
	selectedDay,
	isCurrentMonth,
}: {
	width: number;
	height: number;
	baseline: number;
	days: number;
	elapsedDays: number;
	/** Null while the month has not started. */
	selectedDay: number | null;
	isCurrentMonth: boolean;
}) {
	const isToday = isCurrentMonth && selectedDay === elapsedDays;
	const labels = getRulerLabels({
		days,
		selectedDay,
		dayWidth: width / days,
		clearance: isToday ? 30 : 20,
	});

	return (
		<>
			{Array.from({ length: days }, (_, index) => index + 1).map((day) => (
				<Tick
					isPast={day <= elapsedDays}
					key={day}
					x={getDayPosition(day, days, width)}
					y={baseline}
				/>
			))}
			{labels.map((day) => (
				<AxisLabel
					edge={day === days ? "last" : undefined}
					key={day}
					x={getDayPosition(day, days, width) + (day === days ? 5 : 0)}
					y={height - 4}
				>
					{day}
				</AxisLabel>
			))}
			{selectedDay === null ? null : (
				<>
					<line
						className="stroke-foreground"
						strokeLinecap="round"
						strokeWidth="3.5"
						x1={getDayPosition(selectedDay, days, width)}
						x2={getDayPosition(selectedDay, days, width)}
						y1={baseline + 3}
						y2={baseline + 15}
					/>
					<AxisLabel
						edge={selectedDay === days ? "last" : undefined}
						isStrong
						x={getDayPosition(selectedDay, days, width) + (selectedDay === days ? 5 : 0)}
						y={height - 4}
					>
						{isToday ? "hoje" : selectedDay}
					</AxisLabel>
				</>
			)}
		</>
	);
}

/** Labels under a chart with one point per month. */
export function PointRuler({
	points,
	labels,
	index,
	height,
	baseline,
	isFuture,
}: {
	points: ChartPoint[];
	labels: string[];
	index: number;
	height: number;
	baseline: number;
	isFuture: (index: number) => boolean;
}) {
	// Every label needs about 40 px; the chosen one always stays.
	const spacing = points.length > 1 ? points[1].x - points[0].x : 40;
	const every = Math.max(1, Math.ceil(40 / spacing));

	return (
		<>
			{points.map((point, pointIndex) => (
				<g key={labels[pointIndex]}>
					<Tick isPast={!isFuture(pointIndex)} x={point.x} y={baseline} />
					{pointIndex === index ||
					(pointIndex % every === 0 && Math.abs(pointIndex - index) >= every) ? (
						<AxisLabel
							edge={getEdge(pointIndex, points.length)}
							isStrong={pointIndex === index}
							x={getLabelPosition(point.x, pointIndex, points.length)}
							y={height - 4}
						>
							{labels[pointIndex]}
						</AxisLabel>
					) : null}
				</g>
			))}
		</>
	);
}

function getEdge(index: number, count: number) {
	if (index === 0) return "first";
	if (index === count - 1) return "last";
	return undefined;
}

function getLabelPosition(x: number, index: number, count: number) {
	if (index === 0) return x - 4;
	if (index === count - 1) return x + 12;
	return x;
}

export function ChartLine({ path }: { path: string }) {
	return (
		<path
			className="fill-none stroke-brand-line"
			d={path}
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="3.4"
		/>
	);
}

export function ChartArea({
	path,
	points,
	baseline,
}: {
	path: string;
	points: ChartPoint[];
	baseline: number;
}) {
	return <path className="fill-brand-area" d={getAreaPath(path, points, baseline)} />;
}

/** Ring on the chosen point, with a stem down to the ruler. */
export function ChartMarker({ point, baseline }: { point: ChartPoint; baseline: number }) {
	return (
		<>
			<line
				className="stroke-foreground"
				strokeWidth="1.5"
				x1={point.x}
				x2={point.x}
				y1={point.y}
				y2={baseline + 5}
			/>
			<circle
				className="fill-card stroke-brand-line"
				cx={point.x}
				cy={point.y}
				r="5.5"
				strokeWidth="4"
			/>
		</>
	);
}
