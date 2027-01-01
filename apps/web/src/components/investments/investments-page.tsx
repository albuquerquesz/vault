"use client";

import { Link } from "@tanstack/react-router";
import { APP_NAME } from "@vault/config/brand.js";
import { Button } from "@vault/ui/components/button";
import { maskMonetaryText, useMonetaryVisibility } from "@/components/monetary-visibility";
import { PageHeader } from "@/components/page-header";
import { getToneColor } from "@/components/shared/category-visual";
import { EmptyPanel, ErrorPanel } from "@/components/shared/empty-panel";
import { formatMonthWithYear } from "@/components/shared/finance-dates";
import { Money } from "@/components/shared/money";
import { ListSkeleton } from "@/components/shared/page-state";
import {
	HeroCard,
	InfoTile,
	Panel,
	RowText,
	SegmentedBar,
	Strong,
} from "@/components/shared/panels";
import {
	type InvestmentPosition,
	type InvestmentSnapshot,
	type Portfolio,
	useInvestmentHistory,
	usePortfolio,
} from "@/features/finance/investments-sdk";
import { formatApiError } from "@/utils/api";
import { InvestmentsChart } from "./investments-chart";

const SUBTYPE_LABEL: Record<string, string> = {
	TREASURY: "Tesouro Direto",
	STOCK: "Ação",
	REAL_ESTATE_FUND: "Fundo imobiliário",
	RETIREMENT: "Previdência",
	PGBL: "PGBL",
	VGBL: "VGBL",
};

/** Order that keeps neighbouring segments easy to tell apart. */
const TYPE_TONES = [1, 2, 4, 6, 3, 5, 7, 8];

function formatPercent(value: number) {
	return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 2 }).replace("-", "−")}%`;
}

function GrowthText({ snapshots }: { snapshots: InvestmentSnapshot[] }) {
	const [first] = snapshots;
	const change = snapshots[snapshots.length - 1].totalBalance - first.totalBalance;
	return (
		<>
			<Strong>
				<Money sign="" value={change} />
			</Strong>{" "}
			a {change < 0 ? "menos" : "mais"} que em {formatMonthWithYear(first.month)}
		</>
	);
}

function ReturnTiles({ portfolio }: { portfolio: Portfolio }) {
	const { isVisible } = useMonetaryVisibility();
	const { returnAmount, returnPercent, totalInvested } = portfolio;
	const hasReturn = returnAmount !== null && returnPercent !== null;
	const isLoss = (returnAmount ?? 0) < 0;
	const returnClass = isLoss ? "text-destructive" : "text-positive";

	return (
		<>
			<div className="grid grid-cols-2 gap-2">
				<InfoTile label="Aplicado">
					{totalInvested > 0 ? <Money value={totalInvested} /> : "—"}
				</InfoTile>
				<InfoTile
					label={isLoss ? "Perdeu" : "Rendeu"}
					note={
						hasReturn ? (
							<span className={returnClass}>
								{maskMonetaryText(formatPercent(returnPercent), isVisible, "••", "")}
							</span>
						) : undefined
					}
				>
					{hasReturn ? <Money className={returnClass} sign="" value={returnAmount} /> : "—"}
				</InfoTile>
			</div>
			{hasReturn ? null : (
				<p className="mt-2 text-[0.8125rem] text-muted-foreground">
					Sem o valor aplicado não dá para calcular a rentabilidade. Algumas conexões não
					informam esse valor.
				</p>
			)}
		</>
	);
}

function TypesPanel({ byType }: { byType: Portfolio["byType"] }) {
	const types = byType.map((entry, index) => ({
		...entry,
		color: getToneColor(TYPE_TONES[index % TYPE_TONES.length]),
	}));

	return (
		<Panel title="Por tipo">
			<SegmentedBar
				className="mt-3.5 mb-1"
				segments={types.map(({ label, balance, color }) => ({
					label,
					value: balance,
					color,
				}))}
			/>
			<ul className="-mb-2 divide-y divide-border">
				{types.map(({ type, label, count, balance, percent, color }) => (
					<li className="flex min-h-[58px] items-center gap-3 py-1.5 lg:min-h-[72px]" key={type}>
						<span
							aria-hidden="true"
							className="size-3 shrink-0 rounded-[4px]"
							style={{ background: color }}
						/>
						<RowText detail={`${count} ${count === 1 ? "posição" : "posições"}`} title={label} />
						<span className="shrink-0 text-right">
							<Money value={balance} />
							<span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">
								{formatPercent(percent)}
							</span>
						</span>
					</li>
				))}
			</ul>
		</Panel>
	);
}

function getPositionDetail({ institution, subtype }: InvestmentPosition) {
	return [institution, subtype ? (SUBTYPE_LABEL[subtype] ?? subtype) : null]
		.filter(Boolean)
		.join(" · ");
}

function PercentText({ value, className }: { value: number | null; className?: string }) {
	const { isVisible } = useMonetaryVisibility();
	if (value === null) return <span className={className}>—</span>;
	return (
		<span className={className}>
			{maskMonetaryText(formatPercent(value), isVisible, "••", "")}
		</span>
	);
}

function PositionsPanel({ positions }: { positions: InvestmentPosition[] }) {
	return (
		<Panel title="Posições">
			<ul className="mt-1.5 -mb-2 divide-y divide-border lg:hidden">
				{positions.map((position) => (
					<li className="flex min-h-16 items-center gap-3 py-2.5" key={position.id}>
						<RowText
							detail={
								<>
									{getPositionDetail(position)}
									{position.amountInvested === null ? null : (
										<span className="block">
											Aplicado <Money value={position.amountInvested} />
										</span>
									)}
								</>
							}
							title={position.name}
							wrap
						/>
						<span className="shrink-0 text-right">
							<Money value={position.balance} />
							{position.returnPercent === null ? null : (
								<PercentText
									className="mt-0.5 block text-[0.8125rem] text-muted-foreground"
									value={position.returnPercent}
								/>
							)}
						</span>
					</li>
				))}
			</ul>
			<table className="mt-2 w-full max-lg:hidden">
				<thead>
					<tr className="border-b border-border text-[0.84375rem] text-muted-foreground [&>th]:py-2 [&>th]:font-medium">
						<th className="text-left" scope="col">
							Nome
						</th>
						<th className="text-right" scope="col">
							Aplicado
						</th>
						<th className="text-right" scope="col">
							Rentabilidade
						</th>
						<th className="text-right" scope="col">
							Valor atual
						</th>
					</tr>
				</thead>
				<tbody className="divide-y divide-border">
					{positions.map((position) => (
						<tr className="h-[60px] [&>td]:pl-3 [&>td]:text-right" key={position.id}>
							<th className="text-left font-normal" scope="row">
								<RowText detail={getPositionDetail(position)} title={position.name} wrap />
							</th>
							<td>
								{position.amountInvested === null ? "—" : <Money value={position.amountInvested} />}
							</td>
							<td className="text-[0.9375rem]">
								<PercentText value={position.returnPercent} />
							</td>
							<td>
								<Money value={position.balance} />
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</Panel>
	);
}

function getLeftOutText({
	otherCurrencyCount,
	redeemedCount,
}: Pick<Portfolio, "otherCurrencyCount" | "redeemedCount">) {
	const parts = [
		otherCurrencyCount > 0 ? `${otherCurrencyCount} em outra moeda` : null,
		redeemedCount > 0
			? `${redeemedCount} já ${redeemedCount === 1 ? "resgatado" : "resgatados"}`
			: null,
	].filter(Boolean);
	return parts.length > 0 ? `Fora do total: ${parts.join(", ")}. ` : "";
}

function PortfolioContent({ portfolio }: { portfolio: Portfolio }) {
	// The history is a bonus: a failure or a single record just hides it.
	const snapshots = useInvestmentHistory().data?.snapshots ?? [];
	const hasHistory = snapshots.length >= 2;

	return (
		<div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_404px] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-4">
			<HeroCard
				description={hasHistory ? <GrowthText snapshots={snapshots} /> : "em investimentos"}
				label="Você tem hoje"
				value={portfolio.totalBalance}
			>
				{hasHistory ? <InvestmentsChart snapshots={snapshots} /> : null}
				<div className="mt-3.5 mb-1.5 lg:hidden">
					<ReturnTiles portfolio={portfolio} />
				</div>
			</HeroCard>
			<div className="grid min-w-0 gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:gap-4">
				<Panel className="max-lg:hidden">
					<ReturnTiles portfolio={portfolio} />
				</Panel>
				<TypesPanel byType={portfolio.byType} />
			</div>
			<div className="grid min-w-0 gap-3 lg:col-start-1">
				<PositionsPanel positions={portfolio.positions} />
				<p className="px-1 text-[0.84375rem] text-pretty text-muted-foreground">
					{getLeftOutText(portfolio)}O {APP_NAME} não recomenda investimentos.
				</p>
			</div>
		</div>
	);
}

export function InvestmentsPage() {
	const query = usePortfolio();

	return (
		<>
			<PageHeader title="Patrimônio" />
			{query.isPending ? (
				<Panel className="rounded-3xl" title="Você tem hoje">
					<div className="mt-3">
						<ListSkeleton rows={5} />
					</div>
				</Panel>
			) : null}
			{query.isError ? (
				<ErrorPanel
					description={`O resto do ${APP_NAME} segue funcionando. ${formatApiError(query.error)}`}
					title="Não deu para abrir o patrimônio"
				>
					<Button onClick={() => query.refetch()}>Tentar de novo</Button>
				</ErrorPanel>
			) : null}
			{query.isSuccess && query.data.positions.length > 0 ? (
				<PortfolioContent portfolio={query.data} />
			) : null}
			{query.isSuccess && query.data.positions.length === 0 ? (
				<EmptyPanel
					description={
						<>
							<p>
								Isso não é um erro. O {APP_NAME} lê seus investimentos pela Pluggy, que só
								entrega esse dado quando o produto de investimentos (INVESTMENTS) está
								habilitado para o aplicativo e a conexão do banco ou da corretora inclui
								investimentos.
							</p>
							<p>
								Assim que a Pluggy liberar, os valores aparecem aqui depois da próxima
								sincronização, sem precisar reconectar.
							</p>
						</>
					}
					title="Nenhum investimento por aqui ainda"
				>
					<Button
						nativeButton={false}
						render={<Link search={{ section: "general" }} to="/settings" />}
						variant="outline"
					>
						Ver conexões
					</Button>
				</EmptyPanel>
			) : null}
		</>
	);
}
