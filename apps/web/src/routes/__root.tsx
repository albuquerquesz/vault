import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { APP_NAME } from "@vault/config/brand.js";
import { Toaster } from "@vault/ui/components/sonner";
import { TooltipProvider } from "@vault/ui/components/tooltip";
import { AppShell } from "@/components/app-shell";
import { ThemeProvider } from "@/components/theme-provider";
import { isAlwaysDarkPath, isStandaloneAuthPath } from "@/lib/auth-paths";

import "../index.css";

export interface RouterAppContext {
	queryClient: import("@tanstack/react-query").QueryClient;
}

export const Route = createRootRouteWithContext<RouterAppContext>()({
	component: RootComponent,
	head: () => ({
		meta: [
			{
				title: APP_NAME,
			},
			{
				name: "description",
				content: "Controle financeiro pessoal com clareza.",
			},
		],
		links: [
			{
				rel: "icon",
				href: "/favicon.ico",
			},
		],
	}),
});

function RootComponent() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});

	return (
		<>
			<HeadContent />
			<ThemeProvider
				attribute="class"
				defaultTheme="dark"
				disableTransitionOnChange
				forcedTheme={isAlwaysDarkPath(pathname) ? "dark" : undefined}
				storageKey="vite-ui-theme"
			>
				<TooltipProvider delay={800}>
					{isStandaloneAuthPath(pathname) ? (
						<div className="flex h-svh min-h-0 w-full flex-col overflow-hidden">
							<Outlet />
						</div>
					) : (
						<AppShell>
							<Outlet />
						</AppShell>
					)}
					<Toaster richColors />
				</TooltipProvider>
			</ThemeProvider>
		</>
	);
}
