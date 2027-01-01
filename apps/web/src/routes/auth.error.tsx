import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { APP_NAME } from "@vault/config/brand.js";
import { Button } from "@vault/ui/components/button";
import { FullScreenMessage } from "@/components/brand/full-screen-message";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
	state_mismatch:
		"A autenticação do Google expirou ou perdeu o estado esperado. Reinicie o login.",
	state_not_found:
		"A autenticação do Google voltou sem o estado esperado. Reinicie o login.",
	please_restart_the_process:
		"A autenticação não conseguiu ser validada. Reinicie o login.",
	access_denied: "O login com Google foi cancelado antes da conclusão.",
	invalid_callback_request:
		"O retorno do provedor veio incompleto. Tente novamente.",
	invalid_code: "O código retornado pelo Google não pode mais ser usado.",
	no_code: "O Google não devolveu o código de autenticação esperado.",
};

export const Route = createFileRoute("/auth/error")({
	validateSearch: (search) => ({
		error: typeof search.error === "string" ? search.error : undefined,
		error_description:
			typeof search.error_description === "string"
				? search.error_description
				: undefined,
		state: typeof search.state === "string" ? search.state : undefined,
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const navigate = useNavigate();
	const { error, error_description, state } = Route.useSearch();
	const errorCode = error ?? state;
	const title = "Não deu para entrar com o Google";
	const description =
		(errorCode && OAUTH_ERROR_MESSAGES[errorCode]) ||
		error_description ||
		`O ${APP_NAME} recebeu uma falha na volta do Google. Tente entrar de novo.`;

	return (
		<main className="dark flex min-h-0 flex-1 overflow-y-auto">
			<FullScreenMessage description={description} moment="error" title={title}>
				{errorCode ? (
					<p className="mt-4 rounded-lg bg-muted px-3 py-2 font-mono text-sm break-all text-muted-foreground">
						{errorCode}
					</p>
				) : null}
				<div className="mt-6 flex flex-col gap-2 sm:flex-row">
					<Button className="sm:flex-1" onClick={() => navigate({ to: "/login" })}>
						Tentar de novo
					</Button>
					<Button
						className="sm:flex-1"
						onClick={() => navigate({ to: "/" })}
						variant="outline"
					>
						Ir para o app
					</Button>
				</div>
			</FullScreenMessage>
		</main>
	);
}
