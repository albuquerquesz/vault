"use client";

import {
	formatMonthName,
	getDayOf,
	getDaysInMonth,
	getToday,
} from "@/components/shared/finance-dates";
import {
	getDayPosition,
	InteractiveChart,
	MonthRuler,
} from "@/components/shared/interactive-chart";
import { formatAmount, Money } from "@/components/shared/money";
import { HeroCard, InfoTile, Strong } from "@/components/shared/panels";
import type { RecurringMonth, RecurringSummary } from "@/features/finance/recurring-sdk";
import { type DueDay, groupBillsByDay } from "./recurring-status";

const PIN_HEIGHT = 38;

function getPinName({ names }: DueDay) {
	return names.length === 1 ? names[0] : `${names.length} contas`;
}

/** One pin per due day: filled when paid, hollow while pending. */
function DueDaysChart({ month, dueDays }: { month: string; dueDays: DueDay[] }) {
	const days = getDaysInMonth(month);
	const today = getDayOf(getToday());
	const nextPending = dueDays.findIndex((dueDay) => dueDay.isPending);

	return (
		<InteractiveChart
			defaultIndex={Math.max(nextPending, 0)}
			describe={(index) => {
				const { day, names, amount, isPending } = dueDays[index];
				return `Dia ${day}: ${names.join(", ")}, ${formatAmount(amount)}, ${isPending ? "a pagar" : "pago"}`;
			}}
			desktopHeight={136}
			draw={({ width, height, baseline, index }) => {
				const pinTop = baseline - PIN_HEIGHT;
				const positions = dueDays.map(({ day }) => getDayPosition(day, days, width));

				return {
					positions,
					plot: (
						<>
							<MonthRuler
								baseline={baseline}
								days={days}
								elapsedDays={today}
								height={height}
								isCurrentMonth
								selectedDay={today}
								width={width}
							/>
							{dueDays.map(({ day, isPending }, pinIndex) => (
								<g key={day}>
									<line
										className="stroke-brand-line"
										strokeWidth="2"
										x1={positions[pinIndex]}
										x2={positions[pinIndex]}
										y1={pinTop}
										y2={baseline}
									/>
									<circle
										className={
											isPending
												? "fill-card stroke-brand-line"
												: "fill-brand-line stroke-brand-line"
										}
										cx={positions[pinIndex]}
										cy={pinTop}
										r="5.5"
										strokeWidth="4"
									/>
								</g>
							))}
						</>
					),
					tag: {
						anchor: { x: positions[index], y: pinTop },
						placement: "above",
						content: (
							<>
								{getPinName(dueDays[index])} <Money value={dueDays[index].amount} />
							</>
						),
					},
				};
			}}
			height={126}
			itemCount={dueDays.length}
			label="Dias de vencimento"
		/>
	);
}

export function IncomeTiles({ summary }: { summary: RecurringSummary }) {
	return (
		<>
			<InfoTile label="Receitas previstas">
				<Money value={summary.incomePlanned} />
			</InfoTile>
			<InfoTile label="Ainda a receber">
				<Money value={summary.incomePending} />
			</InfoTile>
		</>
	);
}

export function RecurringHero({ data }: { data: RecurringMonth }) {
	const { month, items, summary } = data;
	const dueDays = groupBillsByDay(items);
	const monthName = formatMonthName(month);

	return (
		<HeroCard
			aside={
				<div className="grid w-[400px] max-w-full grid-cols-2 gap-2 self-center max-xl:hidden">
					<IncomeTiles summary={summary} />
				</div>
			}
			description={
				summary.billsPending > 0 ? (
					<>
						<Strong>
							<Money value={summary.billsPending} />
						</Strong>{" "}
						ainda a pagar em {monthName}
					</>
				) : (
					`Nada mais a pagar em ${monthName}`
				)
			}
			label="Sai por mês"
			value={summary.billsPlanned}
		>
			{dueDays.length > 0 ? <DueDaysChart dueDays={dueDays} month={month} /> : null}
		</HeroCard>
	);
}
