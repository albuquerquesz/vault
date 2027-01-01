"use client";

import { Link, type LinkProps } from "@tanstack/react-router";
import { cn } from "@vault/ui/lib/utils";
import { ChevronRightIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { HeroMoney } from "@/components/shared/money";

/** First card of a screen: one question, its large amount and a chart. */
export function HeroCard({
	label,
	value,
	valueClassName,
	description,
	aside,
	children,
	className,
}: {
	label: string;
	value: number;
	valueClassName?: string;
	description?: ReactNode;
	aside?: ReactNode;
	children?: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"min-w-0 rounded-3xl border border-border bg-card px-4 pt-[18px] pb-3 lg:px-[26px] lg:pt-5 lg:pb-3.5",
				className,
			)}
		>
			<div className="flex flex-wrap items-start justify-between gap-x-6">
				<div className="min-w-0">
					<h2 className="text-base font-medium text-muted-foreground lg:text-[1.0625rem]">
						{label}
					</h2>
					<HeroMoney className={cn("mt-0.5 mb-1", valueClassName)} value={value} />
					{description ? (
						<p className="text-base text-muted-foreground lg:text-[1.0625rem]">
							{description}
						</p>
					) : null}
				</div>
				{aside}
			</div>
			{children}
		</section>
	);
}

/** Emphasis inside the secondary line of a hero. */
export function Strong({ children }: { children: ReactNode }) {
	return <span className="text-foreground">{children}</span>;
}

export function Panel({
	title,
	action,
	children,
	className,
}: {
	title?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"min-w-0 rounded-2xl border border-border bg-card p-4 lg:px-5 lg:py-[18px]",
				className,
			)}
		>
			{title ? (
				<div className="flex min-h-6 items-center justify-between gap-3">
					<h2 className="min-w-0 text-[1.1875rem] leading-tight font-[750] tracking-[-0.02em]">
						{title}
					</h2>
					{action}
				</div>
			) : null}
			{children}
		</section>
	);
}

export function PanelLink({ children, ...link }: LinkProps & { children: string }) {
	return (
		<Link
			{...link}
			className="-my-2.5 -mr-1 inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-md pl-2 text-[0.9375rem] font-semibold text-brand-text focus-visible:outline-2 focus-visible:outline-ring"
		>
			{children}
			<ChevronRightIcon aria-hidden="true" className="size-[18px]" />
		</Link>
	);
}

/** Whole card that leads to another screen. */
export function LinkCard({
	icon: Icon,
	label,
	value,
	className,
	...link
}: LinkProps & {
	icon: LucideIcon;
	label: string;
	value?: ReactNode;
	className?: string;
}) {
	return (
		<Link
			{...link}
			className={cn(
				"flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 font-semibold transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring",
				className,
			)}
		>
			<IconTile icon={Icon} />
			<span className="min-w-0 flex-1">{label}</span>
			{value}
			<ChevronRightIcon
				aria-hidden="true"
				className="size-[18px] shrink-0 text-muted-foreground"
			/>
		</Link>
	);
}

export function IconTile({
	icon: Icon,
	className,
}: {
	icon: LucideIcon;
	className?: string;
}) {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"grid size-10 shrink-0 place-items-center rounded-[13px] bg-muted text-foreground",
				className,
			)}
		>
			<Icon className="size-5" />
		</span>
	);
}

export function InfoTile({
	label,
	note,
	icon,
	children,
	className,
}: {
	label: string;
	note?: ReactNode;
	icon?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("min-w-0 rounded-lg bg-muted px-3 py-2.5", className)}>
			<p className="mb-0.5 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
				{icon}
				{label}
				{note ? <span className="ml-auto">{note}</span> : null}
			</p>
			<p className="text-lg font-semibold min-[380px]:text-xl">{children}</p>
		</div>
	);
}

/** Day and month of a due date. */
export function DateTile({ day, month }: { day: number; month: string }) {
	return (
		<span className="grid size-11 shrink-0 content-center rounded-sm bg-muted text-center leading-[1.08]">
			<span className="text-[1.0625rem] font-bold">
				{String(day).padStart(2, "0")}
			</span>
			<span className="text-xs font-medium text-muted-foreground">{month}</span>
		</span>
	);
}

/** Two lines of text that take the free width of a list row. */
export function RowText({
	title,
	detail,
	detailClassName,
	wrap = false,
}: {
	title: ReactNode;
	detail?: ReactNode;
	detailClassName?: string;
	wrap?: boolean;
}) {
	return (
		<span className="min-w-0 flex-1">
			<span
				className={cn(
					"block text-base leading-tight font-semibold",
					wrap ? "break-words" : "truncate",
				)}
			>
				{title}
			</span>
			{detail ? (
				<span
					className={cn(
						"mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground",
						detailClassName,
					)}
				>
					{detail}
				</span>
			) : null}
		</span>
	);
}

export type BarSegment = { label: string; value: number; color: string };

/** One bar split by share. The list next to it carries the same numbers. */
export function SegmentedBar({
	segments,
	hasPercent = true,
	className,
}: {
	segments: BarSegment[];
	/** False when the parts do not add up to the total shown next to the bar. */
	hasPercent?: boolean;
	className?: string;
}) {
	const total = segments.reduce((sum, segment) => sum + segment.value, 0);
	if (total <= 0) return null;

	return (
		<div
			aria-label={segments
				.map(({ label, value }) =>
					hasPercent ? `${label} ${Math.round((value / total) * 100)}%` : label,
				)
				.join(", ")}
			className={cn("flex h-3.5 gap-[3px]", className)}
			role="img"
		>
			{segments.map((segment) => (
				<span
					className="min-w-[7px] rounded-[4px] first:rounded-l-[7px] last:rounded-r-[7px]"
					key={segment.label}
					style={{ flex: `${segment.value} 0 0`, background: segment.color }}
				/>
			))}
		</div>
	);
}
