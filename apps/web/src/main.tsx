import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";

import Loader from "./components/loader";
import { NotFoundScreen, RouteErrorScreen } from "./components/route-messages";
import { routeTree } from "./routeTree.gen";
import { queryClient } from "./utils/api";
import { registerPwa } from "./lib/pwa";
import { reconcilePushOwner } from "./lib/push";

const router = createRouter({
	routeTree,
	defaultPreload: "intent",
	scrollRestoration: true,
	defaultPendingComponent: () => <Loader />,
	defaultErrorComponent: RouteErrorScreen,
	defaultNotFoundComponent: NotFoundScreen,
	context: { queryClient },
	Wrap: function WrapComponent({ children }: { children: React.ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);
	},
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}

const rootElement = document.getElementById("app");

if (!rootElement) throw new Error("Root element not found");

if (!rootElement.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	root.render(<RouterProvider router={router} />);
}

registerPwa();
void reconcilePushOwner();
