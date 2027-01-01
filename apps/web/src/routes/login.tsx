import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Button } from "@vault/ui/components/button";
import { AppLogo } from "@/components/brand/app-logo";
import { Mascot } from "@/components/brand/mascot";
import { getMascotExpression } from "@/components/brand/mascot-expression";
import { GoogleIcon } from "@/components/google-icon";
import { authClient } from "@/lib/auth-client";
import { isDevAuthBypassEnabled } from "@/lib/dev-auth";

/** True when an MCP/OAuth client sent the user here to sign in (signed query). */
function isOAuthAuthorizeFlow() {
	const search = new URLSearchParams(window.location.search);
	return search.has("client_id") && search.has("sig");
}

export const Route = createFileRoute("/login")({
	beforeLoad: async () => {
		if (isDevAuthBypassEnabled()) {
			throw redirect({ to: "/", replace: true });
		}

		// Keep the page during an OAuth authorize flow: signing in here resumes it.
		if (isOAuthAuthorizeFlow()) return;

		const session = await authClient.getSession();
		if (session?.data) {
			throw redirect({ to: "/", replace: true });
		}
	},
	component: RouteComponent,
});

function RouteComponent() {
	const navigate = useNavigate();

	async function handleGoogleSignIn() {
		try {
			const result = await authClient.signIn.social({
				provider: "google",
				callbackURL: `${window.location.origin}/`,
				errorCallbackURL: `${window.location.origin}/auth/error`,
			});

			if (result.error) {
				throw new Error(result.error.message);
			}
		} catch (error) {
			navigate({
				to: "/auth/error",
				search: {
					error: "please_restart_the_process",
					error_description:
						error instanceof Error ? error.message : undefined,
					state: undefined,
				},
			});
		}
	}

	return (
		<main
			data-testid="login-page"
			className="flex min-h-0 w-full flex-1 overflow-y-auto bg-background pb-[env(safe-area-inset-bottom,0px)] text-foreground"
		>
			<section
				data-testid="login-auth-column"
				className="flex min-h-full w-full flex-col items-center justify-center px-5 py-10 lg:w-1/2"
			>
				<div className="w-full max-w-sm">
					<Mascot
						className="mx-auto size-40 lg:hidden"
						crop="perched"
						expression={getMascotExpression("daily")}
					/>
					<div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
						<AppLogo />
						<h1 className="mt-7 text-[2rem] leading-[1.1] font-[750] tracking-[-0.03em]">
							Bem-vindo de volta
						</h1>
						<p className="mt-2 text-[1.0625rem] leading-snug text-muted-foreground">
							Entre para continuar de onde parou ou crie sua conta agora.
						</p>
						<Button
							className="mt-7 h-13 w-full gap-3 text-base"
							onClick={handleGoogleSignIn}
							type="button"
						>
							<span className="grid size-7 place-items-center rounded-full bg-white">
								<GoogleIcon className="size-4.5" />
							</span>
							Continuar com o Google
						</Button>
					</div>
				</div>
			</section>

			<section
				data-testid="login-promo-column"
				className="hidden min-h-0 w-1/2 flex-col p-4 lg:flex"
			>
				<div className="dark flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card px-12 pt-12 text-foreground">
					<p className="max-w-[13ch] text-[3.25rem] leading-[1.05] font-[750] tracking-[-0.035em] text-balance">
						Seu dinheiro, sem barulho.
					</p>
					<Mascot
						className="mx-auto h-[min(58vh,34rem)] w-auto"
						crop="perched"
						expression={getMascotExpression("daily")}
					/>
				</div>
			</section>
		</main>
	);
}
