import { linkOptions, useLocation } from "@tanstack/react-router";
import {
	ArrowRightLeftIcon,
	CalendarDaysIcon,
	CreditCardIcon,
	HouseIcon,
	LandmarkIcon,
	LayersIcon,
	PlugIcon,
	RepeatIcon,
	Settings2Icon,
	TagsIcon,
	TargetIcon,
	TrendingUpIcon,
	WalletIcon,
} from "lucide-react";

/** Every screen of the app. Menus are made from the lists below. */
const SCREENS = {
	home: {
		label: "Início",
		icon: HouseIcon,
		link: linkOptions({ to: "/" }),
	},
	transactions: {
		label: "Transações",
		icon: ArrowRightLeftIcon,
		link: linkOptions({ to: "/transactions" }),
	},
	recurring: {
		label: "Recorrências",
		icon: RepeatIcon,
		link: linkOptions({ to: "/recurring" }),
	},
	installments: {
		label: "Parcelas",
		icon: LayersIcon,
		link: linkOptions({ to: "/cards", search: { section: "installments" } }),
	},
	goals: {
		label: "Metas",
		icon: TargetIcon,
		link: linkOptions({ to: "/goals" }),
	},
	investments: {
		label: "Patrimônio",
		icon: LandmarkIcon,
		link: linkOptions({ to: "/investments" }),
	},
	cards: {
		label: "Cartões",
		icon: CreditCardIcon,
		link: linkOptions({ to: "/cards" }),
	},
	projection: {
		label: "Projeção",
		icon: TrendingUpIcon,
		link: linkOptions({ to: "/projection" }),
	},
	categories: {
		label: "Categorias",
		icon: TagsIcon,
		link: linkOptions({ to: "/categories" }),
	},
	spendingGoal: {
		label: "Meta de gastos",
		icon: WalletIcon,
		link: linkOptions({ to: "/spending-goal" }),
	},
	dailyExpenses: {
		label: "Despesas diárias",
		icon: CalendarDaysIcon,
		link: linkOptions({ to: "/dashboard/daily-expenses" }),
	},
	connections: {
		label: "Conexões",
		icon: PlugIcon,
		link: linkOptions({ to: "/settings", search: { section: "general" } }),
	},
	settings: {
		label: "Configurações",
		icon: Settings2Icon,
		link: linkOptions({ to: "/settings" }),
	},
};

export type ScreenId = keyof typeof SCREENS;

function getScreens(ids: ScreenId[]) {
	return ids.map((id) => ({ id, ...SCREENS[id] }));
}

export const HEADER_SCREENS = getScreens([
	"home",
	"transactions",
	"recurring",
	"installments",
	"goals",
	"investments",
]);

export const TAB_SCREENS = getScreens(["home", "transactions", "recurring", "goals"]);

export const MORE_SCREENS = getScreens([
	"cards",
	"projection",
	"categories",
	"spendingGoal",
	"dailyExpenses",
	"connections",
	"settings",
]);

export const INSTALLMENTS_SCREEN = SCREENS.installments;
export const INVESTMENTS_SCREEN = SCREENS.investments;

/** Longer paths first, so "/" only matches itself. */
const SCREEN_BY_PATH: [string, ScreenId][] = [
	["/transactions", "transactions"],
	["/recurring", "recurring"],
	["/goals", "goals"],
	["/investments", "investments"],
	["/projection", "projection"],
	["/categories", "categories"],
	["/spending-goal", "spendingGoal"],
	["/dashboard/daily-expenses", "dailyExpenses"],
	["/settings", "settings"],
];

/** Screen a path belongs to; `section` tells Parcelas from Cartões. */
export function getActiveScreen(pathname: string, section?: string): ScreenId | null {
	if (pathname === "/") return "home";
	if (pathname.startsWith("/cards")) {
		return section === "installments" ? "installments" : "cards";
	}
	const match = SCREEN_BY_PATH.find(([path]) => pathname.startsWith(path));
	return match ? match[1] : null;
}

export function useActiveScreen() {
	return useLocation({
		select: ({ pathname, search }) => getActiveScreen(pathname, search.section),
	});
}
