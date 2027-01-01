import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { McpScope } from "./scopes.js";

/** Sends a request to the Vault API in-process, as the current MCP user. */
export type ApiDispatch = (
	method: "GET" | "POST" | "PATCH" | "DELETE",
	path: string,
	body?: unknown,
) => Promise<Response>;

const month = z
	.string()
	.regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato AAAA-MM")
	.describe("Mês no formato AAAA-MM, por exemplo 2026-10");

const ids = z
	.array(z.string().uuid())
	.min(1)
	.max(100)
	.describe("IDs das transações, como retornados por list_transactions");

const ruleCandidate = z.object({
	matchType: z
		.enum(["contains", "starts_with", "equals"])
		.describe("contains = a descrição contém o texto, starts_with = começa com, equals = é igual"),
	pattern: z.string().trim().min(1).max(100).describe("Texto a procurar na descrição"),
	category: z.string().trim().min(1).max(64).optional().describe("Categoria de destino, para contar só o que mudaria"),
});

const readOnly = {
	readOnlyHint: true,
	destructiveHint: false,
	openWorldHint: false,
};
const write = {
	readOnlyHint: false,
	destructiveHint: false,
	openWorldHint: false,
};

async function toToolResult(response: Response) {
	const text = await response.text();
	if (!response.ok) {
		// Coded API errors ({ error, code }) are already user-facing text.
		let message = text;
		try {
			const body = JSON.parse(text) as { error?: string; code?: string };
			message = body.code
				? `${body.error} (${body.code})`
				: (body.error ?? text);
		} catch {}
		return {
			content: [{ type: "text" as const, text: message }],
			isError: true,
		};
	}
	return { content: [{ type: "text" as const, text: text || "ok" }] };
}

/** One MCP server per request (stateless); tools map 1:1 to API routes. */
export function createVaultMcpServer(
	dispatch: ApiDispatch,
	options: { scopes: ReadonlySet<McpScope> },
) {
	const { scopes } = options;
	const server = new McpServer({ name: "vault", version: "1.0.0" });
	const call = async (...args: Parameters<ApiDispatch>) =>
		toToolResult(await dispatch(...args));
	const q = (value: string) => encodeURIComponent(value);

	server.registerTool(
		"get_financial_overview",
		{
			title: "Resumo financeiro",
			description: "Orçamento, renda, gastos e saldo do mês informado.",
			inputSchema: z.object({ month }),
			annotations: readOnly,
		},
		({ month }) => call("GET", `/api/finance/overview?month=${q(month)}`),
	);

	server.registerTool(
		"get_spending_insights",
		{
			title: "Receita, gasto e saldo do mês",
			description:
				"Receita, gasto e resultado do mês (mesmos números do dashboard). Transferências entre contas próprias, investimentos e pagamento de fatura não contam.",
			inputSchema: z.object({ month }),
			annotations: readOnly,
		},
		({ month }) => call("GET", `/api/finance/partial-result?month=${q(month)}`),
	);

	server.registerTool(
		"list_transactions",
		{
			title: "Listar transações",
			description:
				"Transações bancárias e manuais do mês, com id, data, valor (negativo = gasto), isRefund (estorno: entra como valor positivo e abate o gasto, não é receita), categoria, conta e tags.",
			inputSchema: z.object({
				month,
				tag: z.string().uuid().optional().describe("ID de uma tag (list_tags): devolve só as transações marcadas com ela"),
			}),
			annotations: readOnly,
		},
		({ month, tag }) =>
			call("GET", `/api/finance/transactions?month=${q(month)}${tag ? `&tag=${q(tag)}` : ""}`),
	);

	server.registerTool(
		"get_monthly_bills",
		{
			title: "Faturas do mês",
			description:
				"Faturas de cartão e contas do mês informado. Cada item traz name, totalAmount, paidAmount e paidSource (bank ou manual), pluggyBillId, dueDate (AAAA-MM-DD, o vencimento), closingDate (fechamento, nulo quando o banco não informa) e minimumPaymentAmount (pagamento mínimo, nulo quando o banco não informa). A Pluggy só devolve faturas já fechadas, então um mês cuja fatura ainda não fechou vem vazio.",
			inputSchema: z.object({ month }),
			annotations: readOnly,
		},
		({ month }) => call("GET", `/api/finance/monthly-bills?month=${q(month)}`),
	);

	server.registerTool(
		"list_goals",
		{
			title: "Listar metas",
			description: "Metas financeiras do usuário, com valor alvo e atual.",
			annotations: readOnly,
		},
		() => call("GET", "/api/finance/goals"),
	);

	server.registerTool(
		"list_subscriptions",
		{
			title: "Assinaturas atuais",
			description:
				"Assinaturas e cobranças mensais recorrentes ainda ativas, com valor, última cobrança e próxima data esperada. Não há cadastro de assinaturas: são detectadas no histórico de gastos (mesmo estabelecimento, cobrança a cada ~30 dias, valor estável, última cobrança nos últimos 45 dias). Parcelas ficam de fora.",
			annotations: readOnly,
		},
		() => call("GET", "/api/finance/subscriptions"),
	);

	server.registerTool(
		"list_categories",
		{
			title: "Listar categorias",
			description:
				"Categorias já usadas e as criadas à mão, com contagem (0 = criada e ainda sem uso), id (nulo quando a categoria só existe porque transações a usam) e archived. Arquivadas sem uso ficam de fora, a menos que archived=true. Use antes de recategorizar ou criar transações para reaproveitar nomes existentes.",
			inputSchema: z.object({
				archived: z.boolean().optional().describe("true para incluir as arquivadas sem uso"),
			}),
			annotations: readOnly,
		},
		({ archived }) => call("GET", `/api/finance/categories${archived ? "?archived=true" : ""}`),
	);

	server.registerTool(
		"list_category_rules",
		{
			title: "Regras de categoria",
			description:
				"Regras automáticas de categoria, da prioridade mais alta (número menor) para a mais baixa: texto da descrição que casa (contains, starts_with ou equals, sem diferenciar maiúsculas nem acentos) e a categoria que passa a ser exibida nas transações bancárias. Categoria manual vence a regra; a regra vence a categoria do banco.",
			annotations: readOnly,
		},
		() => call("GET", "/api/finance/category-rules"),
	);

	server.registerTool(
		"preview_category_rule",
		{
			title: "Pré-visualizar uma regra",
			description:
				"Mostra quantas transações bancárias uma regra candidata mudaria e até 20 exemplos, sem gravar nada. Transações com categoria manual e movimentos que não contam como gasto ou receita ficam de fora.",
			inputSchema: ruleCandidate,
			annotations: readOnly,
		},
		(input) => call("POST", "/api/finance/category-rules/preview", input),
	);

	server.registerTool(
		"list_tags",
		{
			title: "Listar tags",
			description: "Tags do usuário, com id, nome e quantas transações têm cada uma.",
			annotations: readOnly,
		},
		() => call("GET", "/api/finance/tags"),
	);

	server.registerTool(
		"get_tag_total",
		{
			title: "Total gasto de uma tag",
			description:
				"Quanto foi gasto nas transações de uma tag no período (no máximo 24 meses). Estornos com a mesma tag são abatidos (mesma regra do gráfico por categoria); receita não conta.",
			inputSchema: z.object({
				id: z.string().uuid().describe("ID da tag, como retornado por list_tags"),
				from: z.iso.date().describe("Data inicial AAAA-MM-DD"),
				to: z.iso.date().describe("Data final AAAA-MM-DD"),
			}),
			annotations: readOnly,
		},
		({ id, from, to }) =>
			call("GET", `/api/finance/tags/${q(id)}/total?from=${q(from)}&to=${q(to)}`),
	);

	server.registerTool(
		"get_spending_goal",
		{
			title: "Teto de gasto do mês",
			description:
				"Teto de gasto do mês, quanto já foi e o ritmo diário (mesma conta do dashboard). Dia opcional para o ritmo.",
			inputSchema: z.object({
				month,
				today: z.iso
					.date()
					.optional()
					.describe("Dia AAAA-MM-DD usado no ritmo diário"),
			}),
			annotations: readOnly,
		},
		({ month, today }) =>
			call(
				"GET",
				`/api/finance/spending-goal?month=${q(month)}${today ? `&today=${q(today)}` : ""}`,
			),
	);

	server.registerTool(
		"get_savings_target",
		{
			title: "Percentual de poupança do mês",
			description:
				"Percentual de poupança do mês. savingsPercentage nulo = não definido (não é zero).",
			inputSchema: z.object({ month }),
			annotations: readOnly,
		},
		({ month }) => call("GET", `/api/finance/savings-target?month=${q(month)}`),
	);

	server.registerTool(
		"search_transactions",
		{
			title: "Buscar transações",
			description:
				"Busca transações bancárias e manuais por texto (descrição ou categoria, sem diferenciar maiúsculas nem acentos), valor, categoria, tipo e período. Sem período, olha os últimos 3 meses; o máximo é 24 meses. Valores mínimo e máximo são em reais, sem sinal. isRefund marca estorno: vem com valor positivo e kind income, mas abate o gasto da categoria e não é receita; com kind=income os estornos vêm junto, então não some os que têm isRefund true como receita. Paginado: use nextCursor para a próxima página.",
			inputSchema: z.object({
				q: z.string().trim().min(1).max(100).optional(),
				from: z.iso.date().optional().describe("Data inicial AAAA-MM-DD"),
				to: z.iso.date().optional().describe("Data final AAAA-MM-DD"),
				minAmount: z.number().min(0).optional(),
				maxAmount: z.number().min(0).optional(),
				category: z.string().trim().min(1).max(64).optional(),
				kind: z.enum(["income", "expense"]).optional(),
				limit: z.number().int().min(1).max(200).optional(),
				cursor: z.string().max(12).optional(),
			}),
			annotations: readOnly,
		},
		(input) => {
			const params = new URLSearchParams();
			for (const [key, value] of Object.entries(input))
				if (value !== undefined) params.set(key, String(value));
			return call("GET", `/api/finance/transactions/search?${params.toString()}`);
		},
	);

	server.registerTool(
		"get_category_limits",
		{
			title: "Limites por categoria",
			description:
				"Limites de gasto por categoria no mês, com quanto já foi, quanto resta, o percentual usado e se passou do limite. O gasto já vem com os estornos da categoria abatidos, como no teto do mês, e fica negativo quando eles passam das compras (aí o usado é 0% e resta o limite inteiro); receita, investimento, transferência para si e pagamento de fatura ficam de fora.",
			inputSchema: z.object({ month }),
			annotations: readOnly,
		},
		({ month }) => call("GET", `/api/finance/category-limits?month=${q(month)}`),
	);

	server.registerTool(
		"get_goal_plan",
		{
			title: "Plano de uma meta",
			description:
				"Quanto falta para a meta e, se ela tem prazo, quanto guardar por mês até lá (sem juros). Informa se o prazo já passou.",
			inputSchema: z.object({
				id: z.string().uuid().describe("ID da meta, como retornado por list_goals"),
			}),
			annotations: readOnly,
		},
		({ id }) => call("GET", `/api/finance/goals/${q(id)}/plan`),
	);

	server.registerTool(
		"list_goal_contributions",
		{
			title: "Aportes de uma meta",
			description: "Histórico de aportes e retiradas de uma meta, do mais recente para o mais antigo.",
			inputSchema: z.object({
				id: z.string().uuid().describe("ID da meta, como retornado por list_goals"),
			}),
			annotations: readOnly,
		},
		({ id }) => call("GET", `/api/finance/goals/${q(id)}/contributions`),
	);

	server.registerTool(
		"get_chart",
		{
			title: "Gráfico",
			description:
				"Gráfico pronto de uma métrica. metric: spending_by_category (gastos por categoria do mês, rosca ou barras; as menores viram Outras; estornos já abatidos; categoria com mais estorno que compra não é desenhada e vem em credits, com valor negativo; total é o gasto do mês, o mesmo do teto), monthly_result (receita e gasto dos últimos months meses, barras agrupadas), spending_by_day (gasto por dia do mês, linha; estornos abatidos no dia em que entram, e o dia pode ficar negativo) ou upcoming_installments (parcelas de cartão que ainda vão cair, mês a mês, barras) ou balance_projection (saldo projetado das contas bancárias dia a dia no month, linha; do mês atual a 11 meses à frente; é ESTIMATIVA, e a resposta traz projection.assumptions com o que é fato, cadastrado ou estimado) ou portfolio_allocation (carteira de investimentos por tipo, rosca ou barras; vazio sem investimentos sincronizados). Os números são os mesmos do dashboard. Devolve: data (a tabela de pontos), vegaLite (especificação Vega-Lite 5 para quem renderiza) e svg (o desenho completo, pronto para colar numa página ou numa resposta; texto em português e valores em reais). Se o cliente não desenha gráfico, use data como tabela.",
			inputSchema: z.object({
				metric: z.enum(["spending_by_category", "monthly_result", "spending_by_day", "upcoming_installments", "balance_projection", "portfolio_allocation"]),
				month: month.optional().describe("Mês AAAA-MM; padrão o atual. Em monthly_result é o último mês do período; em balance_projection é o mês desenhado."),
				months: z.number().int().min(1).max(12).optional().describe("Quantos meses em monthly_result e upcoming_installments; padrão 6"),
				type: z.enum(["donut", "bar", "line"]).optional().describe("donut ou bar para spending_by_category e portfolio_allocation; os outros têm um tipo só"),
			}),
			annotations: readOnly,
		},
		(input) => {
			const params = new URLSearchParams();
			for (const [key, value] of Object.entries(input))
				if (value !== undefined) params.set(key, String(value));
			return call("GET", `/api/finance/chart?${params.toString()}`);
		},
	);

	server.registerTool(
		"get_balance_projection",
		{
			title: "Projeção de saldo",
			description:
				"Saldo projetado das contas bancárias ao fim de cada um dos próximos months meses (1 a 12, padrão 6; o primeiro é o mês atual). É uma ESTIMATIVA, não uma previsão: parte do saldo atual das contas (cartões não entram) e soma receitas recorrentes cadastradas (só elas; renda avulsa não entra), contas fixas cadastradas, faturas de cartão já fechadas e ainda não pagas (fato do banco), a fatura em aberto (estimada), parcelas que faltam (inferidas) e a média de gasto variável dos 3 últimos meses fechados. Cada mês traz income, fixedBills, closedCardBills, openCardBill, installments, cardSpending, variable, endBalance e lowestBalance; events lista os itens datados com certainty (fact, registered ou estimate); assumptions diz o que foi suposto; firstNegativeMonth e firstNegativeDate avisam quando o saldo fica negativo. Sem conta bancária conectada, startBalance é null e months vem vazio. Para ver o desenho dia a dia use get_chart com metric balance_projection.",
			inputSchema: z.object({
				months: z.number().int().min(1).max(12).optional().describe("Quantos meses à frente, de 1 a 12; padrão 6"),
			}),
			annotations: readOnly,
		},
		({ months }) =>
			call("GET", months === undefined ? "/api/finance/projection" : `/api/finance/projection?months=${months}`),
	);

	server.registerTool(
		"list_investments",
		{
			title: "Carteira de investimentos",
			description:
				"Carteira sincronizada da Pluggy: totalBalance (valor atual, só posições em reais e não resgatadas), byType (valor, percentual da carteira e quantidade por tipo: renda fixa, ações e FIIs, ETFs, fundos, previdência, COE, outros) e positions (cada investimento com nome, instituição, tipo, valor aplicado, valor atual, rentabilidade e percentual da carteira). Rentabilidade = (atual - aplicado) / aplicado e só existe quando o banco informa o valor aplicado (returnAmount e returnPercent vêm nulos senão). Sem investimentos sincronizados (ou com o produto desligado na Pluggy) volta a carteira vazia. Não é recomendação de investimento.",
			annotations: readOnly,
		},
		() => call("GET", "/api/finance/investments"),
	);

	server.registerTool(
		"list_credit_cards",
		{
			title: "Cartões de crédito",
			description:
				"Cada cartão com o limite (total, disponível, usado e percentual), o que o cartão informa da última fatura fechada (vencimento, mínimo) e a última fatura (vencimento, fechamento, total, mínimo, pago). Traz também openBill: a fatura em aberto ESTIMADA, que a Pluggy não envia. O total é a soma das compras do cartão que nenhuma fatura fechada levou ainda e as datas são as da última fatura somadas a um mês; isEstimate é sempre true. Fechamento e vencimento podem vir nulos quando o banco não informa.",
			annotations: readOnly,
		},
		() => call("GET", "/api/finance/credit-cards"),
	);

	server.registerTool(
		"list_installments",
		{
			title: "Compras parceladas no cartão",
			description:
				"Compras parceladas em andamento nos cartões de crédito: de cada uma, o comerciante, o cartão, o valor da parcela, a última parcela vista (n de total), quantas faltam, quanto falta pagar e a data estimada da próxima. Em upcoming soma as parcelas que ainda vão cair mês a mês (o atual incluído), até months meses (padrão 6, máximo 12). A Pluggy não envia parcelas futuras: elas são projetadas a partir da última parcela, com a mesma data um mês depois e o valor da última, então as datas e os centavos são estimativas. Planos concluídos e os parados há mais de dois meses ficam de fora. Compras parceladas aparecem aqui, não em list_subscriptions.",
			inputSchema: z.object({
				months: z.number().int().min(1).max(12).optional().describe("Quantos meses à frente somar; padrão 6"),
			}),
			annotations: readOnly,
		},
		({ months }) =>
			call("GET", `/api/finance/installments${months ? `?months=${months}` : ""}`),
	);

	server.registerTool(
		"list_recurring_items",
		{
			title: "Contas fixas e receitas recorrentes",
			description:
				"Contas fixas e receitas recorrentes cadastradas à mão, no mês (o atual se omitir). Cada item vem com o dia de vencimento, o valor e o status: expected (esperado), realized (uma transação real casou com ele) ou paid_manual (marcado como pago à mão). O resumo traz o planejado e o que ainda está pendente. Com all=true devolve todos os itens, inclusive os já encerrados, para achar o id de um item antigo.",
			inputSchema: z.object({
				month: month.optional(),
				all: z.boolean().optional().describe("true para listar todos os itens, sem filtro de mês"),
			}),
			annotations: readOnly,
		},
		({ month, all }) => {
			const params = new URLSearchParams();
			if (month) params.set("month", month);
			if (all) params.set("all", "true");
			const suffix = params.toString();
			return call("GET", `/api/finance/recurring${suffix ? `?${suffix}` : ""}`);
		},
	);

	// Write tools are registered only for the scopes the token carries. The
	// static vlt_mcp_ key carries `mcp:read` alone, so it never sees them.

	if (scopes.has("mcp:transactions:write")) {
		server.registerTool(
			"create_manual_transaction",
			{
				title: "Registrar transação manual",
				description: "Registra um gasto ou uma receita em dinheiro/manual.",
				inputSchema: z.object({
					kind: z
						.enum(["expense", "income"])
						.describe("expense = gasto, income = receita"),
					date: z.iso.date().describe("Data AAAA-MM-DD"),
					amount: z.number().positive().describe("Valor positivo em reais"),
					category: z.string().trim().min(1).max(64),
					note: z.string().trim().max(280).optional(),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/transactions/manual", input),
		);

		server.registerTool(
			"update_manual_transaction",
			{
				title: "Editar transação manual",
				description:
					"Edita valor, data, categoria ou nota de uma transação criada à mão. Lançamentos vindos do banco não podem ter valor nem data editados (o banco é a fonte); para eles use recategorize_transactions.",
				inputSchema: z
					.object({
						id: z.string().uuid().describe("ID da transação, como retornado por list_transactions"),
						date: z.iso.date().optional().describe("Data AAAA-MM-DD"),
						amount: z.number().positive().optional().describe("Valor positivo em reais"),
						category: z.string().trim().min(1).max(64).optional(),
						note: z.string().trim().max(280).nullable().optional(),
					})
					.refine(
						({ id: _id, ...rest }) => Object.values(rest).some((v) => v !== undefined),
						{ message: "Informe ao menos um campo para editar." },
					),
				annotations: write,
			},
			({ id, ...patch }) =>
				call("PATCH", `/api/finance/transactions/manual/${q(id)}`, patch),
		);

		server.registerTool(
			"hide_transactions",
			{
				title: "Ocultar transações",
				description:
					"Oculta gastos bancários do dashboard (por exemplo duplicados). Só gastos podem ser ocultados. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({ ids }),
				annotations: { ...write, destructiveHint: true },
			},
			(input) => call("POST", "/api/finance/transactions/hide", input),
		);

		server.registerTool(
			"delete_manual_transactions",
			{
				title: "Apagar transações manuais",
				description:
					"Apaga transações criadas à mão (até 100). Lançamentos do banco são ignorados; a resposta traz a contagem apagada. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({ ids }),
				annotations: { ...write, destructiveHint: true },
			},
			(input) => call("DELETE", "/api/finance/expenses", input),
		);

	}

	if (scopes.has("mcp:categories:write")) {
		server.registerTool(
			"recategorize_transactions",
			{
				title: "Recategorizar transações",
				description:
					"Muda a categoria exibida de transações. Não altera se elas contam como gasto ou receita.",
				inputSchema: z.object({
					ids,
					category: z.string().trim().min(1).max(64),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/transactions/recategorize", input),
		);

		server.registerTool(
			"create_category",
			{
				title: "Criar categoria",
				description:
					"Cria uma categoria antes de usá-la. Nomes que só diferem em maiúsculas, acentos ou espaços são a mesma categoria e a segunda é recusada.",
				inputSchema: z.object({ name: z.string().trim().min(1).max(64) }),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/categories", input),
		);

		server.registerTool(
			"rename_category",
			{
				title: "Renomear categoria",
				description:
					"Renomeia uma categoria em tudo que a usa: transações manuais e bancárias, regras, limites por categoria e contas fixas, de uma vez só (tudo ou nada). Se o novo nome já existe, use merge_categories. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					name: z.string().trim().min(1).max(64).describe("Nome atual"),
					newName: z.string().trim().min(1).max(64),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			(input) => call("POST", "/api/finance/categories/rename", input),
		);

		server.registerTool(
			"merge_categories",
			{
				title: "Juntar categorias",
				description:
					"Move tudo de uma categoria para outra e tira a primeira do catálogo. Se os dois meses têm limite para as duas, vale o limite da categoria de destino. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					from: z.string().trim().min(1).max(64).describe("Categoria que deixa de existir"),
					into: z.string().trim().min(1).max(64).describe("Categoria que fica"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			(input) => call("POST", "/api/finance/categories/merge", input),
		);

		server.registerTool(
			"archive_category",
			{
				title: "Arquivar categoria",
				description:
					"Arquiva (ou volta a mostrar) uma categoria, para ela sair das sugestões de list_categories. Não mexe em nenhuma transação.",
				inputSchema: z.object({
					name: z.string().trim().min(1).max(64),
					archived: z.boolean().describe("true arquiva, false desarquiva"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/categories/archive", input),
		);

		server.registerTool(
			"delete_category",
			{
				title: "Apagar categoria",
				description:
					"Apaga uma categoria. Em uso, exige moveTo (a categoria que fica com as transações, regras e limites); sem moveTo a chamada falha e nada muda. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					name: z.string().trim().min(1).max(64),
					moveTo: z.string().trim().min(1).max(64).optional().describe("Obrigatório quando a categoria está em uso"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			(input) => call("DELETE", "/api/finance/categories", input),
		);

		server.registerTool(
			"create_category_rule",
			{
				title: "Criar regra de categoria",
				description:
					"Cria uma regra: transações bancárias cuja descrição casa com o texto passam a ser exibidas na categoria. Vale para as novas e para o histórico, na hora (use preview_category_rule antes para ver o efeito). Não muda se algo conta como gasto ou receita, não mexe em transação com categoria manual nem em lançamento manual. priority menor vence; omitida, a regra fica por último.",
				inputSchema: ruleCandidate
					.extend({
						category: z.string().trim().min(1).max(64),
						priority: z.number().int().min(0).max(100000).optional(),
						enabled: z.boolean().optional(),
					}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/category-rules", input),
		);

		server.registerTool(
			"update_category_rule",
			{
				title: "Editar regra de categoria",
				description:
					"Edita uma regra: texto, tipo de casamento, categoria, prioridade ou enabled (false desativa sem apagar).",
				inputSchema: z
					.object({
						id: z.string().uuid().describe("ID da regra, como retornado por list_category_rules"),
						matchType: z.enum(["contains", "starts_with", "equals"]).optional(),
						pattern: z.string().trim().min(1).max(100).optional(),
						category: z.string().trim().min(1).max(64).optional(),
						priority: z.number().int().min(0).max(100000).optional(),
						enabled: z.boolean().optional(),
					})
					.refine(({ id: _id, ...rest }) => Object.values(rest).some((v) => v !== undefined), {
						message: "Informe ao menos um campo para editar.",
					}),
				annotations: write,
			},
			({ id, ...patch }) => call("PATCH", `/api/finance/category-rules/${q(id)}`, patch),
		);

		server.registerTool(
			"delete_category_rule",
			{
				title: "Apagar regra de categoria",
				description:
					"Apaga uma regra; as transações que ela mudava voltam à categoria do banco. Para só pausar, use update_category_rule com enabled=false. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID da regra, como retornado por list_category_rules"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ id }) => call("DELETE", `/api/finance/category-rules/${q(id)}`),
		);

		server.registerTool(
			"apply_category_rules",
			{
				title: "Reaplicar regras de categoria",
				description:
					"Recalcula as categorias guardadas das transações bancárias com as regras de agora e diz quantas transações vêm de regra. Criar, editar e apagar regras já faz isso; use só se algo parecer fora de sincronia.",
				annotations: write,
			},
			() => call("POST", "/api/finance/category-rules/apply", {}),
		);

		server.registerTool(
			"create_tag",
			{
				title: "Criar tag",
				description:
					"Cria uma tag (rótulo livre, por exemplo \"Viagem Lisboa\"). Uma transação pode ter várias tags e uma só categoria. Nomes que só diferem em maiúsculas ou acentos são a mesma tag.",
				inputSchema: z.object({ name: z.string().trim().min(1).max(48) }),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/tags", input),
		);

		server.registerTool(
			"tag_transactions",
			{
				title: "Marcar transações com uma tag",
				description:
					"Aplica uma tag a até 100 transações (bancárias ou manuais; ids de list_transactions). Não muda a categoria. Repetir não duplica.",
				inputSchema: z.object({
					ids,
					tagId: z.string().uuid().describe("ID da tag, como retornado por list_tags"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/transactions/tag", input),
		);

		server.registerTool(
			"untag_transactions",
			{
				title: "Tirar a tag de transações",
				description: "Remove a tag de até 100 transações, sem apagar a tag.",
				inputSchema: z.object({
					ids,
					tagId: z.string().uuid().describe("ID da tag, como retornado por list_tags"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/transactions/untag", input),
		);

		server.registerTool(
			"delete_tag",
			{
				title: "Apagar tag",
				description:
					"Apaga a tag e a tira de todas as transações; as transações e as categorias não mudam. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID da tag, como retornado por list_tags"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ id }) => call("DELETE", `/api/finance/tags/${q(id)}`),
		);

	}

	if (scopes.has("mcp:budgets:write")) {
		server.registerTool(
			"set_budget_income",
			{
				title: "Gravar renda orçada",
				description:
					"Grava a renda orçada do mês. Se o mês já tem renda, substitui o valor.",
				inputSchema: z.object({
					month,
					income: z.number().positive().describe("Valor positivo em reais"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/budget", input),
		);

		server.registerTool(
			"set_spending_goal",
			{
				title: "Gravar teto de gasto",
				description:
					"Grava o teto de gasto do mês. Se o mês já tem teto, substitui o valor.",
				inputSchema: z.object({
					month,
					targetAmount: z.number().positive().describe("Valor positivo em reais"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/spending-goal", input),
		);

		server.registerTool(
			"set_savings_target",
			{
				title: "Gravar percentual de poupança",
				description:
					"Grava o percentual de poupança do mês (0 a 100). Se o mês já tem, substitui.",
				inputSchema: z.object({
					month,
					savingsPercentage: z.number().min(0).max(100),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/savings-target", input),
		);

		server.registerTool(
			"set_category_limit",
			{
				title: "Gravar limite por categoria",
				description:
					"Define o limite de gasto de uma categoria no mês. Se a categoria já tem limite nesse mês (maiúsculas e acentos não importam), substitui o valor.",
				inputSchema: z.object({
					month,
					category: z.string().trim().min(1).max(64),
					targetAmount: z.number().positive().describe("Valor positivo em reais"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/category-limits", input),
		);

		server.registerTool(
			"delete_category_limit",
			{
				title: "Apagar limite por categoria",
				description:
					"Remove o limite de uma categoria no mês. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					month,
					category: z.string().trim().min(1).max(64),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			(input) => call("DELETE", "/api/finance/category-limits", input),
		);

		server.registerTool(
			"copy_category_limits",
			{
				title: "Copiar limites para outro mês",
				description:
					"Copia os limites por categoria de um mês para outro. Limites que já existem no mês de destino são mantidos.",
				inputSchema: z.object({
					fromMonth: month.describe("Mês de origem AAAA-MM"),
					toMonth: month.describe("Mês de destino AAAA-MM"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/category-limits/copy", input),
		);

	}

	if (scopes.has("mcp:goals:write")) {
		server.registerTool(
			"create_goal",
			{
				title: "Criar meta",
				description: "Cria uma meta financeira.",
				inputSchema: z.object({
					name: z.string().trim().min(1).max(128),
					targetAmount: z.number().positive(),
					currentAmount: z.number().min(0).optional(),
					targetDate: z.iso.date().nullable().optional().describe("Prazo AAAA-MM-DD"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/goals", input),
		);

		server.registerTool(
			"update_goal",
			{
				title: "Atualizar meta",
				description: "Atualiza nome, valores ou conclusão de uma meta.",
				inputSchema: z.object({
					id: z.string().describe("ID da meta, como retornado por list_goals"),
					name: z.string().trim().min(1).max(128).optional(),
					targetAmount: z.number().positive().optional(),
					currentAmount: z.number().min(0).optional(),
					isCompleted: z.boolean().optional(),
					targetDate: z.iso.date().nullable().optional().describe("Prazo AAAA-MM-DD; null remove o prazo"),
				}),
				annotations: write,
			},
			({ id, ...patch }) => call("PATCH", `/api/finance/goals/${q(id)}`, patch),
		);

		server.registerTool(
			"delete_goal",
			{
				title: "Apagar meta",
				description:
					"Apaga uma meta financeira. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					id: z.string().describe("ID da meta, como retornado por list_goals"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ id }) => call("DELETE", `/api/finance/goals/${q(id)}`),
		);

		server.registerTool(
			"add_goal_contribution",
			{
				title: "Registrar aporte em uma meta",
				description:
					"Registra um aporte (ou uma retirada) em uma meta e atualiza o valor atual dela. A data padrão é hoje. Não vira transação nem entra no gasto do mês. Uma retirada maior que o valor atual é recusada.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID da meta, como retornado por list_goals"),
					amount: z.number().positive().describe("Valor positivo em reais"),
					kind: z.enum(["deposit", "withdrawal"]).optional().describe("deposit = aporte (padrão), withdrawal = retirada"),
					date: z.iso.date().optional().describe("Data AAAA-MM-DD"),
					note: z.string().trim().max(280).optional(),
				}),
				annotations: write,
			},
			({ id, ...body }) => call("POST", `/api/finance/goals/${q(id)}/contributions`, body),
		);

		server.registerTool(
			"delete_goal_contribution",
			{
				title: "Apagar aporte de uma meta",
				description:
					"Apaga um aporte ou retirada e desfaz o efeito no valor atual da meta. Use o id que list_goal_contributions devolveu. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID da meta"),
					contributionId: z.string().uuid().describe("ID do aporte, como retornado por list_goal_contributions"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ id, contributionId }) =>
				call("DELETE", `/api/finance/goals/${q(id)}/contributions/${q(contributionId)}`),
		);

	}

	if (scopes.has("mcp:bills:write")) {
		server.registerTool(
			"mark_bill_paid",
			{
				title: "Marcar fatura como paga",
				description:
					"Registra que uma fatura de cartão foi paga, para a tela e a projeção pararem de contá-la como pendente. Sem valor, marca a fatura inteira. Use o pluggyBillId que get_monthly_bills devolve. Quando o banco informar o pagamento, o valor do banco passa a valer.",
				inputSchema: z.object({
					pluggyBillId: z
						.string()
						.min(1)
						.describe("pluggyBillId da fatura, como retornado por get_monthly_bills"),
					paidAmount: z
						.number()
						.positive()
						.optional()
						.describe("Valor pago em reais; omita para marcar a fatura toda"),
				}),
				annotations: write,
			},
			({ pluggyBillId, paidAmount }) =>
				call(
					"POST",
					`/api/finance/bills/${q(pluggyBillId)}/paid`,
					paidAmount === undefined ? {} : { paidAmount },
				),
		);

		server.registerTool(
			"unmark_bill_paid",
			{
				title: "Desfazer fatura paga",
				description:
					"Remove a marcação manual de pagamento de uma fatura. O valor pago volta a ser o que o banco informou. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					pluggyBillId: z
						.string()
						.min(1)
						.describe("pluggyBillId da fatura, como retornado por get_monthly_bills"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ pluggyBillId }) =>
				call("DELETE", `/api/finance/bills/${q(pluggyBillId)}/paid`),
		);
	

		server.registerTool(
			"create_recurring_item",
			{
				title: "Cadastrar conta fixa ou receita recorrente",
				description:
					"Cadastra uma conta fixa (bill, dinheiro que sai) ou uma receita recorrente (income, dinheiro que entra) que o banco não informa antes, como aluguel pago por boleto ou salário em conta não conectada. Vale do mês inicial (o atual se omitir) até o mês final (sem fim se omitir). Dia 31 em mês curto cai no último dia. Quando chegar uma transação real parecida (mesmo mês, valor até 5% de diferença, descrição com o nome ou com matchText), o item passa a realized sozinho.",
				inputSchema: z.object({
					kind: z.enum(["bill", "income"]).describe("bill = conta fixa, income = receita recorrente"),
					name: z.string().trim().min(1).max(128),
					amount: z.number().positive().describe("Valor positivo em reais"),
					dayOfMonth: z.number().int().min(1).max(31),
					startMonth: month.optional().describe("Mês inicial AAAA-MM; padrão o mês atual"),
					endMonth: month.nullable().optional().describe("Mês final AAAA-MM, inclusive; omita para não ter fim"),
					category: z.string().trim().min(1).max(64),
					matchText: z
						.string()
						.trim()
						.min(1)
						.max(100)
						.nullable()
						.optional()
						.describe("Texto que identifica a transação real; padrão o nome do item"),
				}),
				annotations: write,
			},
			(input) => call("POST", "/api/finance/recurring", input),
		);

		server.registerTool(
			"update_recurring_item",
			{
				title: "Editar conta fixa ou receita recorrente",
				description:
					"Edita um item. Para mudar valor, dia, nome ou categoria daqui para a frente sem alterar os meses passados, informe effectiveFrom (AAAA-MM): o item antigo termina no mês anterior e um novo começa nesse mês. Sem effectiveFrom a edição vale para o item inteiro, como uma correção. Para encerrar um item sem apagar o histórico, informe endMonth (null remove o fim).",
				inputSchema: z
					.object({
						id: z.string().uuid().describe("ID do item, como retornado por list_recurring_items"),
						name: z.string().trim().min(1).max(128).optional(),
						amount: z.number().positive().optional(),
						dayOfMonth: z.number().int().min(1).max(31).optional(),
						category: z.string().trim().min(1).max(64).optional(),
						matchText: z.string().trim().min(1).max(100).nullable().optional(),
						endMonth: month.nullable().optional(),
						effectiveFrom: month.optional().describe("Mês a partir do qual a mudança vale, AAAA-MM"),
					})
					.refine(
						({ id: _id, effectiveFrom: _from, ...rest }) =>
							Object.values(rest).some((value) => value !== undefined),
						{ message: "Informe ao menos um campo para editar." },
					),
				annotations: write,
			},
			({ id, ...patch }) => call("PATCH", `/api/finance/recurring/${q(id)}`, patch),
		);

		server.registerTool(
			"delete_recurring_item",
			{
				title: "Apagar conta fixa ou receita recorrente",
				description:
					"Apaga o item e as marcações de pago dele. Para só parar de contá-lo daqui para a frente, prefira update_recurring_item com endMonth, que preserva o histórico. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID do item, como retornado por list_recurring_items"),
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ id }) => call("DELETE", `/api/finance/recurring/${q(id)}`),
		);

		server.registerTool(
			"mark_recurring_paid",
			{
				title: "Marcar conta fixa como paga (ou receita como recebida)",
				description:
					"Marca o item como pago, ou recebido, em um mês, quando o banco não informa. O item precisa valer nesse mês. Se depois chegar uma transação real que case com ele, ela passa a valer como realized.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID do item, como retornado por list_recurring_items"),
					month,
				}),
				annotations: write,
			},
			({ id, month }) => call("POST", `/api/finance/recurring/${q(id)}/paid`, { month }),
		);

		server.registerTool(
			"unmark_recurring_paid",
			{
				title: "Desfazer item pago",
				description:
					"Remove a marcação manual de pago, ou recebido, de um item em um mês. Destrutivo: confirme com a pessoa antes de chamar.",
				inputSchema: z.object({
					id: z.string().uuid().describe("ID do item"),
					month,
				}),
				annotations: { ...write, destructiveHint: true },
			},
			({ id, month }) => call("DELETE", `/api/finance/recurring/${q(id)}/paid`, { month }),
		);

	}

	return server;
}
