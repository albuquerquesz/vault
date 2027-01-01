import { memo, useEffect, useMemo, useRef, useState } from "react";
import { type OwlMood, PerchedOwl } from "./perched-owl";
import { Layer, WireBackdrop } from "./wire-backdrop";
import {
	createRandom,
	createWireLayout,
	getSaggingLine,
	type PanelSize,
	type WireLayout,
} from "./wire-layout";
import "./wire-scene.css";

const GRAIN_SIZE = 160;
const PLUCK_INTERVAL_MS = 1800;
/** Share of the panel height the wire moves when someone touches it. */
const PLUCK_FRAMES = [0, 0.7, -0.5, 0.34, -0.2, 0.1, 0].map((offset) => ({
	transform: `translateY(${offset}%)`,
}));
const INSULATORS = [-62, -34, 34, 62];

function toPercent(value: number, total: number) {
	return `${(value / total) * 100}%`;
}

/** Fixed grain that hides banding in the dark gradients. */
function createGrain() {
	const canvas = document.createElement("canvas");
	canvas.width = GRAIN_SIZE;
	canvas.height = GRAIN_SIZE;
	const context = canvas.getContext("2d");
	if (!context) return undefined;

	const random = createRandom(2);
	const image = context.createImageData(GRAIN_SIZE, GRAIN_SIZE);
	for (let index = 0; index < image.data.length; index += 4) {
		image.data.fill(random() * 255, index, index + 3);
		image.data[index + 3] = 255;
	}
	context.putImageData(image, 0, 0);
	return `url(${canvas.toDataURL()})`;
}

function usePanelSize() {
	const ref = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState<PanelSize>();

	useEffect(() => {
		const panel = ref.current;
		if (!panel) return;

		const wideScreen = window.matchMedia("(min-width: 64rem)");
		const observer = new ResizeObserver(() => {
			const { clientWidth: width, clientHeight: height } = panel;
			if (!width || !height) return;
			setSize({ width, height, compact: !wideScreen.matches });
		});
		observer.observe(panel);
		return () => observer.disconnect();
	}, []);

	return { ref, size };
}

function usePageHidden() {
	const [hidden, setHidden] = useState(document.hidden);

	useEffect(() => {
		const update = () => setHidden(document.hidden);
		document.addEventListener("visibilitychange", update);
		return () => document.removeEventListener("visibilitychange", update);
	}, []);

	return hidden;
}

function Wire({ layout }: { layout: WireLayout }) {
	const { wire, compact } = layout;
	return (
		<g
			className="wire-main"
			style={{ transformOrigin: `0 ${wire.y}px` }}
			fill="none"
		>
			<path d={wire.line(0)} stroke="#060607" strokeWidth={compact ? 2.6 : 4} />
			<path
				d={wire.line(compact ? -1.3 : -2)}
				stroke="#c08a74"
				strokeOpacity=".7"
			/>
		</g>
	);
}

function BackWire({ layout }: { layout: WireLayout }) {
	const { wire, unit, compact } = layout;
	const y = wire.y + 40 * unit;
	return (
		<Layer layout={layout}>
			<path
				className="wire-back"
				d={getSaggingLine(wire.postX, y, wire.endX, y, compact ? 30 : 62)}
				fill="none"
				stroke="#141316"
				strokeWidth={compact ? 1 : 1.6}
				style={{ transformOrigin: `0 ${y}px` }}
			/>
		</Layer>
	);
}

function Post({ layout }: { layout: WireLayout }) {
	const { wire, tangle, unit, compact, height } = layout;
	const { postX: x, y } = wire;
	const width = compact ? 15 : 28;
	const top = y - (compact ? 36 : 58);
	const armY = y + 16 * unit;
	return (
		<Layer layout={layout}>
			<defs>
				<linearGradient id="wire-post">
					<stop offset="0" stopColor="#0c0c0d" />
					<stop offset=".62" stopColor="#1a191c" />
					<stop offset=".9" stopColor="#3b2f30" />
					<stop offset="1" stopColor="#8a6254" />
				</linearGradient>
				<linearGradient id="wire-transformer">
					<stop offset="0" stopColor="#0d0d0e" />
					<stop offset=".6" stopColor="#201e22" />
					<stop offset=".92" stopColor="#43363a" />
					<stop offset="1" stopColor="#8a6254" />
				</linearGradient>
			</defs>
			<path
				d={`M${x - width * 0.42} ${top}h${width * 0.84}l${width * 0.16} ${height - top}h${-width * 1.16}z`}
				fill="url(#wire-post)"
			/>
			<path
				d={`M${x - 74 * unit} ${armY}h${148 * unit}v${11 * unit}h${-148 * unit}z`}
				fill="#141316"
			/>
			<path
				d={`M${x - 74 * unit} ${armY}h${148 * unit}v1.3h${-148 * unit}z`}
				fill="#8a6254"
				opacity=".5"
			/>
			{INSULATORS.map((offset) => (
				<path
					d="M-5 0l1.5 -8h-1.5v-5h10v5h-1.5l1.5 8z"
					fill="#5a4b4b"
					key={offset}
					transform={`translate(${x + offset * unit} ${armY}) scale(${unit})`}
				/>
			))}
			<g
				transform={`translate(${x + 10 * unit} ${y + 176 * unit}) scale(${unit})`}
			>
				<path d="M-4 8h26v8H-4zM-4 76h26v8H-4z" fill="#121113" />
				<rect
					fill="url(#wire-transformer)"
					height="94"
					rx="7"
					width="56"
					x="18"
				/>
				<path
					d="M30 12v70M40 12v70M50 12v70"
					stroke="#100f11"
					strokeWidth="3"
				/>
				<path d="M26 0v-13h9V0zM55 0v-13h9V0z" fill="#2c282c" />
			</g>
			<g
				className="wire-tangle"
				fill="none"
				style={{ transformOrigin: `${x}px ${y + 20 * unit}px` }}
			>
				<path
					d={tangle.cables.join("")}
					stroke="#09090a"
					strokeWidth={compact ? 1.3 : 2.1}
				/>
				<g stroke="#1d1b1e" strokeWidth={compact ? 1.1 : 1.8}>
					{tangle.coils.map((coil) => (
						<ellipse key={`${coil.cx}-${coil.cy}`} {...coil} />
					))}
				</g>
			</g>
		</Layer>
	);
}

const Backdrop = memo(WireBackdrop);
const Foreground = memo(Post);

/** Follows the wire: this box goes from the ends of the wire to the feet. */
function OwlOnWire({ layout, mood }: { layout: WireLayout; mood: OwlMood }) {
	const { owl, wire, width, height } = layout;
	const x = toPercent(owl.x, width);
	return (
		<div
			className="wire-ride"
			style={{
				top: toPercent(wire.y, height),
				height: toPercent(owl.y - wire.y, height),
			}}
		>
			<div className="wire-balance" style={{ transformOrigin: `${x} 100%` }}>
				<PerchedOwl
					feet={{ x, y: "100%" }}
					mood={mood}
					size={toPercent(owl.scale * 1000, width)}
				/>
			</div>
		</div>
	);
}

/** "O fio": the city's tangle on one side, a single quiet wire on the other. */
export default function WireScene({ owlMood }: { owlMood: OwlMood }) {
	const { ref, size } = usePanelSize();
	const hidden = usePageHidden();
	const layout = useMemo(() => size && createWireLayout(size), [size]);
	const grain = useMemo(createGrain, []);
	const wireRef = useRef<HTMLDivElement>(null);
	const owlRef = useRef<HTMLDivElement>(null);
	const pluckedAt = useRef(0);

	function pluckWire() {
		const now = Date.now();
		const isQuiet = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		if (isQuiet || now - pluckedAt.current < PLUCK_INTERVAL_MS) return;

		pluckedAt.current = now;
		for (const part of [wireRef.current, owlRef.current]) {
			part?.animate(PLUCK_FRAMES, { duration: 2600, easing: "ease-in-out" });
		}
	}

	return (
		<div
			aria-hidden="true"
			className="wire-scene"
			data-paused={hidden}
			data-testid="login-scene"
			onPointerDown={pluckWire}
			ref={ref}
		>
			{layout ? (
				<div className="wire-stage">
					<Backdrop layout={layout} />
					<BackWire layout={layout} />
					<div className="wire-layer" ref={wireRef}>
						<Layer layout={layout}>
							<Wire layout={layout} />
						</Layer>
					</div>
					<div className="wire-layer" ref={owlRef}>
						<OwlOnWire layout={layout} mood={owlMood} />
					</div>
					<Foreground layout={layout} />
					<div className="wire-grain" style={{ backgroundImage: grain }} />
				</div>
			) : null}
		</div>
	);
}
