"use client";

import { useMonetaryVisibility } from "@/components/monetary-visibility";
import { getLinePath, getScale } from "@/components/shared/chart-geometry";
import {
	capitalize,
	formatMonthName,
	formatShortMonthName,
} from "@/components/shared/finance-dates";
import {
	AxisLabel,
	ChartLine,
	ChartMarker,
	InteractiveChart,
	PointRuler,
} from "@/components/shared/interactive-chart";
import { formatAmount, Money } from "@/components/shared/money";
import type { InvestmentSnapshot } from "@/features/finance/investments-sdk";
import { getChangePeriod } from "./change-period";

const SCALE_WIDTH = 66;

const compactFormat = new Intl.NumberFormat("pt-BR", {
	notation: "compact",
	maximumFractionDigits: 1,
});

/** One point per month, as recorded by the sync. */
export function InvestmentsChart({ snapshots }: { snapshots: InvestmentSnapshot[] }) {
	const { isVisible } = useMonetaryVisibility();
	const lastIndex = snapshots.length - 1;
	const scale = getScale(snapshots.map((snapshot) => snapshot.totalBalance));
	const lowest = scale[0];
	const highest = scale[scale.length - 1];
	const changePeriod = getChangePeriod(snapshots[lastIndex - 1].month, snapshots[lastIndex].month);
	const change = snapshots[lastIndex].totalBalance - snapshots[lastIndex - 1].totalBalance;

	return (
		<InteractiveChart
			defaultIndex={lastIndex}
			describe={(index) =>
				`${capitalize(formatMonthName(snapshots[index].month))}: ${formatAmount(snapshots[index].totalBalance)}`
			}
			desktopHeight={232}
			draw={({ width, height, baseline, top, index }) => {
				const bottom = baseline - 8;
				// Room for the tag above the highest point.
				const ceiling = top + 34;
				const getY = (amount: number) =>
					bottom - ((amount - lowest) / (highest - lowest)) * (bottom - ceiling);
				const points = snapshots.map((snapshot, pointIndex) => ({
					x: SCALE_WIDTH + (pointIndex / lastIndex) * (width - SCALE_WIDTH - 12),
					y: getY(snapshot.totalBalance),
				}));

				return {
					positions: points.map((point) => point.x),
					plot: (
						<>
							{scale.map((amount) => (
								<g key={amount}>
									<line
										className="stroke-border"
										x1={SCALE_WIDTH - 4}
										x2={width}
										y1={getY(amount)}
										y2={getY(amount)}
									/>
									<AxisLabel edge="last" x={SCALE_WIDTH - 12} y={getY(amount) + 4}>
										{isVisible ? compactFormat.format(amount) : "••"}
									</AxisLabel>
								</g>
							))}
							<ChartLine path={getLinePath(points)} />
							<PointRuler
								baseline={baseline}
								height={height}
								index={index}
								isFuture={() => false}
								labels={snapshots.map((snapshot) => formatShortMonthName(snapshot.month))}
								points={points}
							/>
							<ChartMarker baseline={baseline} point={points[index]} />
						</>
					),
					tag: {
						anchor: points[index],
						placement: "above",
						content:
							index === lastIndex ? (
								<>
									<Money value={change} /> <span className="font-bold">{changePeriod}</span>
								</>
							) : (
								<>
									{capitalize(formatMonthName(snapshots[index].month))}{" "}
									<Money value={snapshots[index].totalBalance} />
								</>
							),
					},
				};
			}}
			height={204}
			itemCount={snapshots.length}
			label="Patrimônio ao fim de cada mês"
		/>
	);
}
