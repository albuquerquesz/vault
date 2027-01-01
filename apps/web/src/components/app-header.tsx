"use client";

import { Link } from "@tanstack/react-router";
import { APP_NAME } from "@vault/config/brand.js";
import { Button } from "@vault/ui/components/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@vault/ui/components/dropdown-menu";
import { cn } from "@vault/ui/lib/utils";
import { EllipsisIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import type { Ref } from "react";
import { HEADER_SCREENS, MORE_SCREENS, useActiveScreen } from "@/components/app-navigation";
import { AppLogo } from "@/components/brand/app-logo";
import { AppSymbol } from "@/components/brand/app-symbol";
import { useMonetaryVisibility } from "@/components/monetary-visibility";
import { IconTile } from "@/components/shared/panels";

const NAV_ITEM_CLASS =
	"inline-flex h-11 items-center gap-2 rounded-full px-3 text-[0.9375rem] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring xl:px-3.5";
const NAV_ACTIVE_CLASS =
	"bg-brand-soft text-brand-text hover:bg-brand-soft hover:text-brand-text";

function VisibilityToggle() {
	const { isVisible, toggle } = useMonetaryVisibility();
	const Icon = isVisible ? EyeIcon : EyeOffIcon;

	return (
		<Button
			aria-label="Ocultar valores"
			aria-pressed={!isVisible}
			onClick={toggle}
			size="icon"
			variant="ghost"
		>
			<Icon className="size-[21px]" />
		</Button>
	);
}

function DesktopNavigation() {
	const activeScreen = useActiveScreen();
	const isMoreActive = MORE_SCREENS.some((screen) => screen.id === activeScreen);

	return (
		<nav
			aria-label="Principal"
			className="hidden items-center gap-0.5 rounded-full border border-border bg-bar p-1.5 lg:flex"
		>
			{HEADER_SCREENS.map(({ id, label, icon: Icon, link }) => (
				<Link
					{...link}
					aria-current={id === activeScreen ? "page" : undefined}
					className={cn(NAV_ITEM_CLASS, id === activeScreen && NAV_ACTIVE_CLASS)}
					key={id}
					title={label}
				>
					<Icon aria-hidden="true" className="size-5" />
					<span className={cn(id !== activeScreen && "max-xl:sr-only")}>{label}</span>
				</Link>
			))}
			<DropdownMenu>
				<DropdownMenuTrigger
					className={cn(
						NAV_ITEM_CLASS,
						"aria-expanded:bg-muted aria-expanded:text-foreground",
						isMoreActive && NAV_ACTIVE_CLASS,
					)}
				>
					<EllipsisIcon aria-hidden="true" className="size-5" />
					Mais
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align="end"
					className="w-[268px] rounded-2xl border border-border p-2 ring-0"
					sideOffset={14}
				>
					{MORE_SCREENS.map(({ id, label, icon, link }) => (
						<DropdownMenuItem
							aria-current={id === activeScreen ? "page" : undefined}
							className="min-h-[52px] gap-3 rounded-lg font-semibold"
							key={id}
							render={<Link {...link} />}
						>
							<IconTile className="size-9" icon={icon} />
							{label}
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		</nav>
	);
}

export function AppHeader({
	titleRef,
	actionRef,
}: {
	titleRef: Ref<HTMLDivElement>;
	actionRef: Ref<HTMLDivElement>;
}) {
	return (
		<header className="grid h-[52px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1 pr-1.5 pl-5 lg:h-[84px] lg:gap-4 lg:px-9">
			<Link
				aria-label={`${APP_NAME}, ir para o Início`}
				className="-my-2 inline-flex min-h-11 min-w-11 items-center justify-self-start rounded-md focus-visible:outline-2 focus-visible:outline-ring"
				to="/"
			>
				<AppSymbol className="lg:hidden" />
				<AppLogo className="max-lg:hidden" />
			</Link>
			<div className="flex min-w-0 justify-center">
				<div className="lg:hidden" ref={titleRef} />
				<DesktopNavigation />
			</div>
			<div className="flex items-center justify-self-end lg:gap-2">
				<VisibilityToggle />
				<div className="contents" ref={actionRef} />
			</div>
		</header>
	);
}
