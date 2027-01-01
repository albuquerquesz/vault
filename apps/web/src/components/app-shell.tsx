import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { MonetaryVisibilityProvider } from "@/components/monetary-visibility";
import { HeaderSlotsProvider, useHeaderSlots } from "@/components/page-header";

export function AppShell({ children }: { children: ReactNode }) {
	const { slots, setTitle, setAction } = useHeaderSlots();

	return (
		<MonetaryVisibilityProvider>
			<HeaderSlotsProvider slots={slots}>
				<div className="mx-auto flex min-h-svh w-full max-w-[1600px] flex-col pt-[env(safe-area-inset-top,0px)]">
					<AppHeader actionRef={setAction} titleRef={setTitle} />
					<main className="flex min-w-0 flex-1 flex-col px-4 pt-1.5 pb-[calc(112px+env(safe-area-inset-bottom,0px))] lg:px-9 lg:pt-0 lg:pb-7">
						{children}
					</main>
				</div>
				<MobileTabBar />
			</HeaderSlotsProvider>
		</MonetaryVisibilityProvider>
	);
}
