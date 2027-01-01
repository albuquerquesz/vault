import type { ReactNode } from "react";
import { round, type WireLayout } from "./wire-layout";

const STARS = [
	{ x: 0.9, y: 0.22, radius: 1.5, opacity: 0.85 },
	{ x: 0.62, y: 0.3, radius: 1, opacity: 0.4 },
	{ x: 0.8, y: 0.42, radius: 1, opacity: 0.4 },
	{ x: 0.12, y: 0.36, radius: 1.1, opacity: 0.4 },
	{ x: 0.45, y: 0.27, radius: 0.9, opacity: 0.4 },
	{ x: 0.96, y: 0.34, radius: 0.9, opacity: 0.4 },
];
const HOUSE_COLORS = ["#332b31", "#2a242a", "#211d22", "#1a181c"];
const LAUNDRY = [
	{ x: 14, width: 26, height: 42, color: "#5a4c50" },
	{ x: 46, width: 34, height: 30, color: "#86695f" },
	{ x: 86, width: 22, height: 46, color: "#473f46" },
	{ x: 114, width: 38, height: 34, color: "#6b5754" },
];

/** One sheet of the scene, stretched over the whole panel. */
export function Layer({
	layout,
	className = "",
	children,
}: {
	layout: WireLayout;
	className?: string;
	children: ReactNode;
}) {
	return (
		<svg
			aria-hidden="true"
			className={`wire-layer ${className}`}
			focusable="false"
			preserveAspectRatio="none"
			viewBox={`0 0 ${layout.width} ${layout.height}`}
		>
			{children}
		</svg>
	);
}

function Sky({ layout }: { layout: WireLayout }) {
	const { width, height, horizon, unit } = layout;
	return (
		<Layer layout={layout}>
			<defs>
				<linearGradient id="wire-sky" x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#0b0b0c" />
					<stop offset=".3" stopColor="#121216" />
					<stop offset=".58" stopColor="#25222a" />
					<stop offset=".78" stopColor="#4a3a40" />
					<stop offset=".9" stopColor="#7c594f" />
					<stop offset="1" stopColor="#96695a" />
				</linearGradient>
				<radialGradient id="wire-glow">
					<stop offset="0" stopColor="#ffad85" stopOpacity=".5" />
					<stop offset=".45" stopColor="#ffad85" stopOpacity=".16" />
					<stop offset="1" stopColor="#ffad85" stopOpacity="0" />
				</radialGradient>
			</defs>
			<rect fill="url(#wire-sky)" height={horizon + 30} width={width} />
			<ellipse
				cx={width * 0.72}
				cy={horizon + 10}
				fill="url(#wire-glow)"
				rx={width * 0.62}
				ry={170 * unit}
			/>
			{STARS.map(({ x, y, radius, opacity }) => (
				<circle
					cx={round(width * x)}
					cy={round(height * y)}
					fill="#faf7f5"
					key={x}
					opacity={opacity}
					r={radius}
				/>
			))}
		</Layer>
	);
}

function Plane({ layout }: { layout: WireLayout }) {
	const { width, height, compact } = layout;
	const x = width * 0.93;
	const y = height * 0.285;
	return (
		<Layer className="wire-plane" layout={layout}>
			<circle cx={x} cy={y} fill="#faf7f5" r={compact ? 1.2 : 1.7} />
			<circle
				className="wire-plane-light"
				cx={x + (compact ? 3.5 : 5)}
				cy={y - 0.6}
				fill="#ffad85"
				r={compact ? 1 : 1.4}
			/>
		</Layer>
	);
}

/** Thin blade of cloud, lit from below. */
function Cloud({
	x,
	y,
	width: w,
	height: h,
	opacity,
}: {
	x: number;
	y: number;
	width: number;
	height: number;
	opacity: number;
}) {
	return (
		<g opacity={opacity}>
			<path
				d={`M${x} ${y}c${w * 0.12} ${-h * 0.5} ${w * 0.2} ${-h * 0.3} ${w * 0.3} ${-h * 0.55}c${w * 0.1} ${-h * 0.6} ${w * 0.24} ${-h * 0.5} ${w * 0.32} ${-h * 0.1}c${w * 0.12} ${-h * 0.2} ${w * 0.26} ${h * 0.2} ${w * 0.38} ${h * 0.65}z`}
				fill="#57454a"
			/>
			<path
				d={`M${x + w * 0.1} ${y}h${w * 0.84}c${-w * 0.14} ${h * 0.3} ${-w * 0.3} ${h * 0.12} ${-w * 0.42} ${h * 0.24}c${-w * 0.1} ${h * 0.1} ${-w * 0.3} 0 ${-w * 0.42} ${-h * 0.24}z`}
				fill="#c18a74"
				opacity=".5"
			/>
		</g>
	);
}

function Clouds({ layout }: { layout: WireLayout }) {
	const { width, horizon, unit } = layout;
	return (
		<>
			<Layer className="wire-clouds-far" layout={layout}>
				<Cloud
					height={18 * unit}
					opacity={0.34}
					width={width * 0.34}
					x={width * 0.16}
					y={horizon - 205 * unit}
				/>
				<Cloud
					height={15 * unit}
					opacity={0.75}
					width={width * 0.4}
					x={width * 0.66}
					y={horizon - 78 * unit}
				/>
			</Layer>
			<Layer className="wire-clouds-near" layout={layout}>
				<Cloud
					height={26 * unit}
					opacity={0.62}
					width={width * 0.44}
					x={width * 0.5}
					y={horizon - 150 * unit}
				/>
				<Cloud
					height={20 * unit}
					opacity={0.5}
					width={width * 0.42}
					x={-width * 0.06}
					y={horizon - 112 * unit}
				/>
			</Layer>
		</>
	);
}

function Hills({ layout }: { layout: WireLayout }) {
	const { width, height, horizon, unit } = layout;
	const point = (x: number, rise: number) =>
		`${round(width * x)} ${round(horizon - rise * unit)}`;
	return (
		<Layer layout={layout}>
			<defs>
				<linearGradient id="wire-hill-far" x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#74594f" />
					<stop offset="1" stopColor="#5e4a4b" />
				</linearGradient>
				<linearGradient id="wire-hill-near" x1="0" x2="0" y1="0" y2="1">
					<stop offset="0" stopColor="#54434a" />
					<stop offset="1" stopColor="#3a3036" />
				</linearGradient>
			</defs>
			<path
				d={`M${point(0, 74)}C${point(0.08, 98)} ${point(0.14, 60)} ${point(0.25, 58)}S${point(0.37, 104)} ${point(0.45, 100)}S${point(0.56, 56)} ${point(0.66, 58)}S${point(0.84, 80)} ${point(0.9, 92)}S${point(1, 70)} ${point(1, 70)}V${height}H0Z`}
				fill="url(#wire-hill-far)"
			/>
			<path
				d={`M${point(0, 30)}C${point(0.1, 62)} ${point(0.17, 70)} ${point(0.26, 44)}S${point(0.4, 22)} ${point(0.52, 40)}C${point(0.6, 54)} ${point(0.64, 88)} ${point(0.71, 88)}S${point(0.82, 40)} ${point(0.9, 36)}S${point(1, 50)} ${point(1, 50)}V${height}H0Z`}
				fill="url(#wire-hill-near)"
			/>
		</Layer>
	);
}

function Neighborhood({ layout }: { layout: WireLayout }) {
	const { rows, windows, windowSize } = layout.neighborhood;
	return (
		<Layer layout={layout}>
			{rows.map((path, row) => (
				<path d={path} fill={HOUSE_COLORS[row]} key={HOUSE_COLORS[row]} />
			))}
			{windows.map(({ x, y }, index) => {
				const blinks = index % 4 === 0;
				return (
					<rect
						className={blinks ? "wire-window" : undefined}
						fill={index % 5 === 0 ? "#ffad85" : "#e3cdbe"}
						key={`${x}-${y}`}
						opacity={blinks ? 0.9 : 0.42}
						style={
							blinks ? { animationDelay: `${(index % 3) * -4.32}s` } : undefined
						}
						x={x}
						y={y}
						{...windowSize}
					/>
				);
			})}
		</Layer>
	);
}

function Rooftop({ layout }: { layout: WireLayout }) {
	const { width, height, compact } = layout;
	const scale = compact ? 0.52 : 1;
	const floor = height - (compact ? 50 : 52);
	const lineY = floor - 74 * scale;
	const lineX = width * (compact ? 0.33 : 0.365);
	const lineEnd = lineX + 170 * scale;
	return (
		<Layer layout={layout}>
			<path d={`M0 ${floor}H${width}V${height}H0Z`} fill="#0f0f11" />
			<path
				d={`M0 ${floor}H${width}v1.5H0z`}
				fill="#8d6354"
				opacity=".35"
			/>
			{compact ? null : (
				<path
					d="M0 4v-112M-30 -98h60M-22 -84h44M-16 -70h32M-30 -104v12M30 -104v12M0 -50l-20 54M0 -50l20 54"
					fill="none"
					stroke="#0f0f11"
					strokeWidth="3"
					transform={`translate(${width * 0.645} ${floor})`}
				/>
			)}
			<path
				d={`M${lineX} ${floor + 4}v${-82 * scale}M${lineEnd} ${floor + 4}v${-82 * scale}`}
				stroke="#0f0f11"
				strokeWidth={4 * scale}
			/>
			<path
				d={`M${lineX} ${lineY}H${lineEnd}`}
				stroke="#17161a"
				strokeWidth="1.5"
			/>
			{LAUNDRY.map((piece, index) => {
				const x = lineX + piece.x * scale;
				const w = piece.width * scale;
				const h = piece.height * scale;
				return (
					<path
						className="wire-laundry"
						d={`M${x} ${lineY}h${w}l${w * 0.04} ${h}q${-w * 0.5} ${h * 0.1} ${-w * 1.08} 0z`}
						fill={piece.color}
						key={piece.color}
						style={{
							transformOrigin: `${x + w / 2}px ${lineY}px`,
							animationDelay: `${index * -0.55}s`,
						}}
					/>
				);
			})}
			<g transform={`translate(${width * 0.72} ${floor}) scale(${scale})`}>
				<path d="M-10 0h150v-26h-150z" fill="#0f0f11" />
				<path d="M12 -26l7 -54h92l7 54z" fill="#1b1a1e" />
				<path d="M12 -86q53 -22 106 0v8H12z" fill="#26242a" />
				<path
					d="M12 -86q53 -22 106 0l-2 1q-51 -18 -102 0z"
					fill="#b07a66"
					opacity=".5"
				/>
				<path d="M17 -60h96M15 -42h100" stroke="#131215" strokeWidth="2" />
			</g>
		</Layer>
	);
}

/** Everything behind the wire: dusk, hills, houses and the rooftop. */
export function WireBackdrop({ layout }: { layout: WireLayout }) {
	return (
		<>
			<Sky layout={layout} />
			<Plane layout={layout} />
			<Clouds layout={layout} />
			<Hills layout={layout} />
			<Neighborhood layout={layout} />
			<Rooftop layout={layout} />
		</>
	);
}
