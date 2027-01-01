import { type ErrorComponentProps, Link } from "@tanstack/react-router";
import { APP_NAME } from "@vault/config/brand.js";
import { Button } from "@vault/ui/components/button";
import { FullScreenMessage } from "@/components/brand/full-screen-message";

export function RouteErrorScreen({ reset }: ErrorComponentProps) {
	return (
		<FullScreenMessage
			description={`O ${APP_NAME} não conseguiu abrir esta tela. Seus dados continuam salvos.`}
			moment="error"
			title="Algo deu errado por aqui"
		>
			<Button className="mt-6 w-full" onClick={reset}>
				Tentar de novo
			</Button>
		</FullScreenMessage>
	);
}

export function NotFoundScreen() {
	return (
		<FullScreenMessage
			description="O endereço pode ter mudado ou estar incompleto."
			moment="warning"
			title="Esta tela não existe"
		>
			<Button className="mt-6 w-full" nativeButton={false} render={<Link to="/" />}>
				Voltar ao início
			</Button>
		</FullScreenMessage>
	);
}
