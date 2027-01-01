/** Scene units match the approved drawing; the panel only scales them. */
const FRAMES = {
	wide: { width: 688, minHeight: 720, maxScale: Number.POSITIVE_INFINITY },
	compact: { width: 390, minHeight: 330, maxScale: 1.25 },
};

/** Below this height the compact scene shares its top with the headline. */
const SHORT_HEIGHT = 420;
const OWL_BODY_HEIGHT = 842;
/** Owl drawing units between the grip on the wire and the tip of the toes. */
const TOES_BELOW_GRIP = 52 * 0.72;

export interface PanelSize {
	width: number;
	height: number;
	compact: boolean;
}

export function round(value: number) {
	return Number(value.toFixed(2));
}

export function times(count: number) {
	return Array.from({ length: count }, (_, index) => index);
}

/** Seeded generator (mulberry32): the neighborhood is the same on every visit. */
export function createRandom(seed: number) {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let hash = Math.imul(state ^ (state >>> 15), 1 | state);
		hash = (hash + Math.imul(hash ^ (hash >>> 7), 61 | hash)) ^ hash;
		return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
	};
}

function getSceneSize({ width, height, compact }: PanelSize) {
	const frame = compact ? FRAMES.compact : FRAMES.wide;
	const scale = Math.min(
		width / frame.width,
		height / frame.minHeight,
		frame.maxScale,
	);
	return {
		width: Math.round(width / scale),
		height: Math.round(height / scale),
	};
}

function createWire(width: number, height: number, compact: boolean) {
	const postX = compact ? 62 : 150;
	const startX = postX + (compact ? 35 : 62);
	const endX = width + (compact ? 60 : 90);
	const y = height - (compact ? 184 : 366);
	const sag = compact ? 26 : 56;
	const heightAt = (x: number) => {
		const progress = (x - startX) / (endX - startX);
		return y + 4 * sag * progress * (1 - progress);
	};
	const line = (offset: number) =>
		times(41)
			.map((step) => {
				const x = startX + ((endX - startX) * step) / 40;
				return `${step ? "L" : "M"}${round(x)} ${round(heightAt(x) + offset)}`;
			})
			.join("");

	return { postX, endX, y, heightAt, line };
}

function createOwl(
	width: number,
	height: number,
	compact: boolean,
	heightAt: (x: number) => number,
) {
	const isShort = height < SHORT_HEIGHT;
	const compactX = (isShort ? 290 : 268) / FRAMES.compact.width;
	const x = width * (compact ? compactX : 474 / FRAMES.wide.width);
	const y = heightAt(x);
	const compactTop = isShort ? 56 : 126;
	const scale = Math.min(
		compact ? 0.27 : 0.42,
		(y - (compact ? compactTop : 180)) / OWL_BODY_HEIGHT,
	);
	return { x, y, scale, toesY: y + TOES_BELOW_GRIP * scale };
}

function createNeighborhood(
	random: () => number,
	width: number,
	horizon: number,
	unit: number,
	bottom: number,
) {
	const windows: { x: number; y: number }[] = [];
	const rows = times(4).map((row) => {
		const houses: string[] = [];
		for (let x = -12; x < width + 12; ) {
			const houseWidth = (18 + random() * 26) * unit * (1 + row * 0.16);
			const hill =
				Math.sin((x / width) * 3.3 + 0.3) * 46 * unit +
				Math.sin((x / width) * 9) * 7 * unit;
			const y =
				horizon + 44 * unit - hill + row * 27 * unit - random() * 12 * unit;
			const roof = random();
			const top =
				roof < 0.3
					? `l${round(houseWidth / 2)} ${round(-8 * unit)}l${round(houseWidth / 2)} ${round(8 * unit)}`
					: `h${round(houseWidth)}`;
			houses.push(`M${round(x)} ${round(y)}${top}V${bottom}H${round(x)}Z`);
			if (roof > 0.72) {
				houses.push(
					`M${round(x + houseWidth * 0.3)} ${round(y)}v${round(-7 * unit)}h${round(9 * unit)}v${round(7 * unit)}z`,
				);
			}
			if (random() < 0.5) {
				windows.push({
					x: round(x + houseWidth * (0.2 + random() * 0.4)),
					y: round(y + 7 * unit + random() * 5 * unit),
				});
			}
			x += houseWidth * 0.96;
		}
		return houses.join("");
	});
	return {
		rows,
		windows,
		windowSize: {
			width: round(3.6 * unit + 0.5),
			height: round(4.4 * unit + 0.5),
		},
	};
}

export function getSaggingLine(
	startX: number,
	startY: number,
	endX: number,
	endY: number,
	sag: number,
) {
	return `M${round(startX)} ${round(startY)}Q${round((startX + endX) / 2)} ${round((startY + endY) / 2 + sag * 2)} ${round(endX)} ${round(endY)}`;
}

function createTangle(
	random: () => number,
	postX: number,
	wireY: number,
	unit: number,
) {
	const loose = times(15).map((index) => {
		const y = wireY + (34 + index * 7.5) * unit;
		const endY = y + (-46 + random() * 84) * unit;
		return getSaggingLine(postX, y, -20, endY, (12 + random() * 40) * unit);
	});
	const loops = times(7).map(() => {
		const y = wireY + (36 + random() * 90) * unit;
		const firstX = postX - 70 * unit - random() * 30 * unit;
		const secondX = postX - (20 + random() * 50) * unit;
		const secondY = y + (90 + random() * 40) * unit;
		const endY = y + (50 + random() * 60) * unit;
		return `M${postX} ${round(y)}C${round(firstX)} ${round(y + 70 * unit)} ${round(secondX)} ${round(secondY)} ${postX} ${round(endY)}`;
	});
	const createCoil = (x: number, y: number, radius: number) =>
		times(6).map((index) => ({
			cx: round(x + (random() - 0.5) * 5 * unit),
			cy: round(y + (random() - 0.5) * 6 * unit),
			rx: round((radius - index * 2.1) * unit * 0.8),
			ry: round((radius - index * 1.4) * unit),
			transform: `rotate(${round((random() - 0.5) * 16)} ${x} ${y})`,
		}));
	const coils = [
		createCoil(postX - 32 * unit, wireY + 148 * unit, 34),
		createCoil(postX + 2 * unit, wireY + 120 * unit, 24),
	].flat();

	return { cables: [...loose, ...loops], coils };
}

/** Everything the scene needs to draw itself in a panel of the given size. */
export function createWireLayout(panel: PanelSize) {
	const { compact } = panel;
	const { width, height } = getSceneSize(panel);
	const random = createRandom(7);
	const unit = compact ? 0.6 : 1;
	const horizon = height - (compact ? 96 : 176);
	const wire = createWire(width, height, compact);

	return {
		width,
		height,
		compact,
		unit,
		horizon,
		wire,
		owl: createOwl(width, height, compact, wire.heightAt),
		neighborhood: createNeighborhood(random, width, horizon, unit, height),
		tangle: createTangle(random, wire.postX, wire.y, unit),
	};
}

export type WireLayout = ReturnType<typeof createWireLayout>;
