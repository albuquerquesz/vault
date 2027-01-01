import { useEffect, useRef } from "react";
import "./perched-owl.css";

export type OwlMood = "idle" | "attentive";

export interface PerchedOwlProps {
	mood: OwlMood;
	/** Where the feet hold the wire, in CSS lengths of the positioned parent. */
	feet: { x: string; y: string };
	/** Side of the square artboard, as a CSS length. */
	size: string;
}

/** Height of the grip inside the artboard, from 0 (top) to 100 (bottom). */
const GRIP_Y = 91.456;
const GAZE_REST_MS = 2600;
const EYES = [
	{ id: "owl-eye-left", x: 374, pupilX: 402 },
	{ id: "owl-eye-right", x: 626, pupilX: 598 },
];
const MIRROR = "translate(1000 0) scale(-1 1)";
const BODY_PATH =
	"M500 110C680 110 776 212 776 372C776 470 752 540 752 640C752 800 640 904 500 904C360 904 248 800 248 640C248 540 224 470 224 372C224 212 320 110 500 110Z";
const WING_PATH = "M240 500C186 590 196 744 300 846C350 740 340 590 240 500Z";
const CHEST_PATH = [
	[404, 606],
	[476, 606],
	[548, 606],
	[368, 674],
	[440, 674],
	[512, 674],
	[584, 674],
	[404, 742],
	[476, 742],
	[548, 742],
	[440, 810],
	[512, 810],
]
	.map(([x, y]) => `M${x} ${y}v10a24 24 0 0 0 48 0v-10`)
	.join("");

function limit(value: number, max: number) {
	return Math.max(-max, Math.min(max, value));
}

/** Pupils follow the pointer and rest a moment after it stops. */
function useGaze() {
	const ref = useRef<SVGSVGElement>(null);

	useEffect(() => {
		const owl = ref.current;
		if (!owl) return;

		const pupils = owl.querySelectorAll<SVGGElement>("[data-gaze]");
		const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
		let frame = 0;
		let rest = 0;

		const look = (x: number, y: number) => {
			for (const pupil of pupils) {
				pupil.style.transform = `translate(${x}px, ${y}px)`;
			}
		};
		const lookAhead = () => look(0, 0);
		const handlePointerMove = ({ clientX, clientY }: PointerEvent) => {
			if (reducedMotion.matches) return;

			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const box = owl.getBoundingClientRect();
				const x = (clientX - box.left - box.width / 2) / window.innerWidth;
				const y = (clientY - box.top - box.height * 0.35) / window.innerHeight;
				look(limit(x * 90, 38), limit(y * 50, 24));
			});
			window.clearTimeout(rest);
			rest = window.setTimeout(lookAhead, GAZE_REST_MS);
		};

		window.addEventListener("pointermove", handlePointerMove, {
			passive: true,
		});
		reducedMotion.addEventListener("change", lookAhead);

		return () => {
			window.removeEventListener("pointermove", handlePointerMove);
			reducedMotion.removeEventListener("change", lookAhead);
			cancelAnimationFrame(frame);
			window.clearTimeout(rest);
		};
	}, []);

	return ref;
}

/**
 * The owl of the login scene. Temporary drawing: a Rive file will replace the
 * inside of this component. The scene only knows `PerchedOwlProps`, so keep the
 * grip at `GRIP_Y` of a square artboard and nothing else has to change.
 */
export function PerchedOwl({ mood, feet, size }: PerchedOwlProps) {
	const ref = useGaze();

	return (
		<svg
			aria-hidden="true"
			className="perched-owl"
			data-mood={mood}
			focusable="false"
			ref={ref}
			style={{
				left: feet.x,
				top: feet.y,
				width: size,
				transform: `translate(-50%, -${GRIP_Y}%)`,
			}}
			viewBox="0 0 1000 1000"
		>
			<defs>
				{EYES.map(({ id, x }) => (
					<clipPath id={id} key={id}>
						<circle cx={x} cy="354.4" r="119" />
					</clipPath>
				))}
				<clipPath id="owl-body">
					<path d={BODY_PATH} />
				</clipPath>
				<clipPath id="owl-wing">
					<path d={WING_PATH} />
				</clipPath>
				<clipPath id="owl-wing-mirrored">
					<path d={WING_PATH} transform={MIRROR} />
				</clipPath>
				<linearGradient
					gradientUnits="userSpaceOnUse"
					id="owl-rim"
					x1="860"
					x2="420"
					y1="700"
					y2="420"
				>
					<stop stopColor="#ffc3a4" stopOpacity=".75" />
					<stop offset="1" stopColor="#ffc3a4" stopOpacity="0" />
				</linearGradient>
				<linearGradient id="owl-shade" x1="0" x2="0" y1="0" y2="1">
					<stop offset=".55" stopColor="#0b0b0c" stopOpacity="0" />
					<stop offset="1" stopColor="#0b0b0c" stopOpacity=".5" />
				</linearGradient>
			</defs>
			<path
				d="M370 900H474A52 52 0 0 1 370 900ZM526 900H630A52 52 0 0 1 526 900Z"
				fill="#ffad85"
			/>
			<g className="perched-owl-breath">
				<path d={BODY_PATH} fill="#303037" />
				<path
					d={CHEST_PATH}
					fill="none"
					stroke="#5b5b66"
					strokeLinecap="round"
					strokeWidth="11"
				/>
				<path d={BODY_PATH} fill="url(#owl-shade)" />
				<g clipPath="url(#owl-body)" fill="none" stroke="url(#owl-rim)">
					<path d={BODY_PATH} opacity=".28" strokeWidth="64" />
					<path d={BODY_PATH} opacity=".8" strokeWidth="20" />
				</g>
				<g fill="#464650">
					<path d={WING_PATH} />
					<path d={WING_PATH} transform={MIRROR} />
				</g>
				<g
					fill="none"
					opacity=".85"
					stroke="url(#owl-rim)"
					strokeWidth="17"
				>
					<path clipPath="url(#owl-wing)" d={WING_PATH} />
					<g clipPath="url(#owl-wing-mirrored)">
						<path d={WING_PATH} transform={MIRROR} />
					</g>
				</g>
				{EYES.map(({ id, x, pupilX }) => (
					// The opacity flattens the eye before clipping, so no white leaks at the lid.
					<g clipPath={`url(#${id})`} key={id} opacity=".999">
						<rect
							fill="#faf7f5"
							height="250"
							width="260"
							x={x - 130}
							y="230"
						/>
						<g className="perched-owl-gaze" data-gaze>
							<circle
								className="perched-owl-glance"
								cx={pupilX}
								cy="356.2"
								r="53"
							/>
						</g>
						<g className="perched-owl-eyelid">
							<rect
								className="perched-owl-blink"
								fill="#5b5b66"
								height="288"
								width="260"
								x={x - 130}
								y="60"
							/>
						</g>
					</g>
				))}
				<path
					d="M500 414C520 440 544 458 544 488C544 522 516 544 500 580C484 544 456 522 456 488C456 458 480 440 500 414Z"
					fill="#ffad85"
				/>
			</g>
		</svg>
	);
}
