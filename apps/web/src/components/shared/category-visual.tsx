import { cn } from "@vault/ui/lib/utils";
import {
	ArrowDownLeftIcon,
	BanknoteIcon,
	CarIcon,
	CreditCardIcon,
	FuelIcon,
	GraduationCapIcon,
	HeartPulseIcon,
	HouseIcon,
	LandmarkIcon,
	type LucideIcon,
	PillIcon,
	PlaneIcon,
	ShoppingBagIcon,
	ShoppingCartIcon,
	TagIcon,
	TicketIcon,
	UtensilsIcon,
	WrenchIcon,
} from "lucide-react";

type CategoryStyle = { icon: LucideIcon; tone: number };

/** Colours follow the category, never its position in a list. */
const CATEGORY_STYLES: Record<string, CategoryStyle> = {
	// Manual entries (pt-BR)
	moradia: { icon: HouseIcon, tone: 1 },
	alimentação: { icon: UtensilsIcon, tone: 2 },
	compras: { icon: ShoppingBagIcon, tone: 3 },
	viagem: { icon: PlaneIcon, tone: 4 },
	transporte: { icon: CarIcon, tone: 5 },
	lazer: { icon: TicketIcon, tone: 6 },
	saúde: { icon: HeartPulseIcon, tone: 7 },
	educação: { icon: GraduationCapIcon, tone: 8 },
	outros: { icon: TagIcon, tone: 8 },
	dinheiro: { icon: BanknoteIcon, tone: 8 },

	// Bank categories sent by Pluggy (en)
	housing: { icon: HouseIcon, tone: 1 },
	"food delivery": { icon: UtensilsIcon, tone: 2 },
	restaurants: { icon: UtensilsIcon, tone: 2 },
	groceries: { icon: ShoppingCartIcon, tone: 2 },
	shopping: { icon: ShoppingBagIcon, tone: 3 },
	travel: { icon: PlaneIcon, tone: 4 },
	transport: { icon: CarIcon, tone: 5 },
	"gas stations": { icon: FuelIcon, tone: 5 },
	entertainment: { icon: TicketIcon, tone: 6 },
	healthcare: { icon: HeartPulseIcon, tone: 7 },
	pharmacy: { icon: PillIcon, tone: 7 },
	education: { icon: GraduationCapIcon, tone: 8 },
	services: { icon: WrenchIcon, tone: 8 },
	transfers: { icon: LandmarkIcon, tone: 8 },
	"credit card payment": { icon: CreditCardIcon, tone: 8 },
};

const TONE_COUNT = 8;

const TILE_CLASSES = [
	"bg-category-1-soft text-category-1-icon",
	"bg-category-2-soft text-category-2-icon",
	"bg-category-3-soft text-category-3-icon",
	"bg-category-4-soft text-category-4-icon",
	"bg-category-5-soft text-category-5-icon",
	"bg-category-6-soft text-category-6-icon",
	"bg-category-7-soft text-category-7-icon",
	"bg-category-8-soft text-category-8-icon",
];

/** Same unknown name, same colour. */
function getToneFromName(name: string) {
	const hash = Array.from(name).reduce(
		(sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0,
		0,
	);
	return (hash % TONE_COUNT) + 1;
}

export function getCategoryStyle(category: string): CategoryStyle {
	const name = category.trim().toLowerCase();
	return CATEGORY_STYLES[name] ?? { icon: TagIcon, tone: getToneFromName(name) };
}

export function getToneColor(tone: number) {
	return `var(--category-${tone})`;
}

export function CategoryTile({
	category,
	isIncome = false,
	className,
}: {
	category: string;
	isIncome?: boolean;
	className?: string;
}) {
	const { icon, tone } = getCategoryStyle(category);
	const Icon = isIncome ? ArrowDownLeftIcon : icon;

	return (
		<span
			aria-hidden="true"
			className={cn(
				"grid size-10 shrink-0 place-items-center rounded-[13px]",
				isIncome ? "bg-muted text-positive" : TILE_CLASSES[tone - 1],
				className,
			)}
		>
			<Icon className="size-5" />
		</span>
	);
}
