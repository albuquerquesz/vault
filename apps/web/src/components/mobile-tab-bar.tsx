"use client";

import { Link, type LinkProps } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@vault/ui/components/sheet";
import { cn } from "@vault/ui/lib/utils";
import { ChevronRightIcon, EllipsisIcon, type LucideIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	INSTALLMENTS_SCREEN,
	INVESTMENTS_SCREEN,
	MORE_SCREENS,
	TAB_SCREENS,
	useActiveScreen,
} from "@/components/app-navigation";
import { Money } from "@/components/shared/money";
import { IconTile } from "@/components/shared/panels";
import { useInstallments } from "@/features/finance/cards-sdk";
import { usePortfolio } from "@/features/finance/investments-sdk";

const TAB_CLASS =
	"flex h-full min-w-11 flex-auto flex-col items-center justify-center gap-1 rounded-[22px] px-1 text-xs font-semibold text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";
const TAB_ACTIVE_CLASS = "bg-brand-soft text-brand-text";

function ShortcutTile({
	icon: Icon,
	label,
	children,
	isActive,
	...link
}: LinkProps & {
	icon: LucideIcon;
	label: string;
	children?: ReactNode;
	isActive: boolean;
	onClick: () => void;
}) {
	return (
		<Link
			{...link}
			aria-current={isActive ? "page" : undefined}
			className={cn(
				"grid min-w-0 content-start justify-items-start rounded-[18px] bg-muted px-3.5 py-[15px] text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring",
				isActive && "bg-brand-soft text-brand-text",
			)}
		>
			<Icon
				aria-hidden="true"
				className={cn("mb-2.5 size-6", !isActive && "text-foreground")}
			/>
			<span
				className={cn("text-[1.0625rem] font-semibold", !isActive && "text-foreground")}
			>
				{label}
			</span>
			<span className="min-h-5 text-sm">{children}</span>
		</Link>
	);
}

function MoreMenu({ onNavigate }: { onNavigate: () => void }) {
	const activeScreen = useActiveScreen();
	// The amounts are a bonus: without them the shortcuts still work.
	const installments = useInstallments();
	const portfolio = usePortfolio();

	return (
		<nav aria-label="Mais telas" className="overflow-y-auto overscroll-contain px-[18px] pt-[18px] pb-[calc(112px+env(safe-area-inset-bottom,0px))]">
			<div className="mb-2 grid grid-cols-2 gap-2.5">
				<ShortcutTile
					{...INSTALLMENTS_SCREEN.link}
					icon={INSTALLMENTS_SCREEN.icon}
					isActive={activeScreen === "installments"}
					label={INSTALLMENTS_SCREEN.label}
					onClick={onNavigate}
				>
					{installments.data ? (
						<>
							Faltam <Money value={installments.data.summary.remainingAmount} />
						</>
					) : null}
				</ShortcutTile>
				<ShortcutTile
					{...INVESTMENTS_SCREEN.link}
					icon={INVESTMENTS_SCREEN.icon}
					isActive={activeScreen === "investments"}
					label={INVESTMENTS_SCREEN.label}
					onClick={onNavigate}
				>
					{portfolio.data ? <Money value={portfolio.data.totalBalance} /> : null}
				</ShortcutTile>
			</div>
			<ul className="divide-y divide-border">
				{MORE_SCREENS.map(({ id, label, icon, link }) => (
					<li key={id}>
						<Link
							{...link}
							aria-current={id === activeScreen ? "page" : undefined}
							className="flex min-h-[54px] items-center gap-3 font-semibold focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:text-brand-text"
							onClick={onNavigate}
						>
							<IconTile icon={icon} />
							<span className="flex-1">{label}</span>
							<ChevronRightIcon
								aria-hidden="true"
								className="size-[18px] text-muted-foreground"
							/>
						</Link>
					</li>
				))}
			</ul>
		</nav>
	);
}

/** Main navigation on the phone. The "Mais" sheet opens behind the bar. */
export function MobileTabBar() {
	const [isMoreOpen, setIsMoreOpen] = useState(false);
	const activeScreen = useActiveScreen();
	const activeTab = TAB_SCREENS.find((screen) => screen.id === activeScreen);
	const isMoreActive = isMoreOpen || !activeTab;

	return (
		<Sheet modal={false} onOpenChange={setIsMoreOpen} open={isMoreOpen}>
			<div className={cn("fixed inset-x-0 bottom-0 lg:hidden", isMoreOpen ? "z-[60]" : "z-40")}>
				{isMoreOpen ? null : (
					<div
						aria-hidden="true"
						className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-background from-35% to-transparent"
					/>
				)}
				<nav
					aria-label="Principal"
					className="relative mx-3 mb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex h-[72px] gap-0.5 rounded-[28px] border border-border bg-bar p-1.5 shadow-[0_8px_28px_rgb(0_0_0/0.12)]"
				>
					{TAB_SCREENS.map(({ id, label, icon: Icon, link }) => (
						<Link
							{...link}
							aria-current={id === activeScreen ? "page" : undefined}
							className={cn(
								TAB_CLASS,
								!isMoreActive && id === activeScreen && TAB_ACTIVE_CLASS,
							)}
							key={id}
							onClick={() => setIsMoreOpen(false)}
						>
							<Icon aria-hidden="true" className="size-6" />
							{label}
						</Link>
					))}
					<SheetTrigger className={cn(TAB_CLASS, isMoreActive && TAB_ACTIVE_CLASS)}>
						<EllipsisIcon aria-hidden="true" className="size-6" />
						Mais
					</SheetTrigger>
				</nav>
			</div>
			<SheetContent className="lg:hidden" showCloseButton={false} side="bottom">
				<SheetTitle className="sr-only">Mais telas</SheetTitle>
				<MoreMenu onNavigate={() => setIsMoreOpen(false)} />
			</SheetContent>
		</Sheet>
	);
}
