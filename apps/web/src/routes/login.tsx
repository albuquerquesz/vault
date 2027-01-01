import {
	CatchBoundary,
	createFileRoute,
	redirect,
	useNavigate,
} from "@tanstack/react-router";
import { Button } from "@vault/ui/components/button";
import { lazy, Suspense, useState } from "react";
import { AppSymbol } from "@/components/brand/app-symbol";
import { AppWordmark } from "@/components/brand/app-wordmark";
import { GoogleIcon } from "@/components/google-icon";
import { authClient } from "@/lib/auth-client";
import { isDevAuthBypassEnabled } from "@/lib/dev-auth";

/** Decoration only: the form never waits for it, nor breaks if it fails. */
const WireScene = lazy(() => import("@/components/login/wire-scene"));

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
	const [isButtonActive, setIsButtonActive] = useState(false);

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
			className="dark flex min-h-0 w-full flex-1 flex-col overflow-y-auto bg-background text-foreground lg:flex-row"
		>
			<section
				data-testid="login-promo-column"
				className="h-[clamp(210px,min(58svh,100svh-292px),520px)] w-full shrink-0 sideways:hidden lg:h-auto lg:min-h-full lg:w-1/2 lg:p-4"
			>
				<div className="relative isolate size-full overflow-hidden lg:rounded-3xl lg:bg-card">
					<CatchBoundary
						errorComponent={() => null}
						getResetKey={() => "scene"}
					>
						<Suspense>
							<WireScene owlMood={isButtonActive ? "attentive" : "idle"} />
						</Suspense>
					</CatchBoundary>
					<p className="pointer-events-none absolute top-[max(44px,env(safe-area-inset-top))] left-6 max-w-[13ch] text-3xl leading-[1.05] font-[750] tracking-[-0.035em] text-balance text-white shorter:top-[max(22px,env(safe-area-inset-top))] shorter:text-2xl lg:top-12 lg:left-12 lg:text-[clamp(2.5rem,3.6vw,3.25rem)]">
						Seu dinheiro, sem barulho.
					</p>
					<div className="pointer-events-none absolute inset-x-0 -bottom-px h-21 bg-linear-to-b from-transparent via-background/62 via-55% to-background lg:hidden" />
					<div className="pointer-events-none absolute inset-0 hidden rounded-[inherit] border border-white/8 lg:block" />
				</div>
			</section>

			<section
				data-testid="login-auth-column"
				className="relative -mt-3 flex w-full flex-1 flex-col items-center justify-center px-5 pb-[max(16px,env(safe-area-inset-bottom))] sideways:mt-0 sideways:pt-4 lg:mt-0 lg:w-1/2 lg:py-10"
			>
				<div className="flex w-full max-w-86 flex-col items-center text-center">
					{/* The symbol artboard has empty space above and below the face. */}
					<AppSymbol className="-mt-4 -mb-1.5 size-22 [--symbol-eyelid:var(--mascot-eyelid)] short:-mt-3.5 short:size-19 lg:-mt-5 lg:-mb-2 lg:size-28" />
					<AppWordmark className="mt-3 h-auto w-18.5 overflow-visible short:mt-2.5 short:w-16 lg:mt-4 lg:w-23.5" />
					<h1 className="mt-6 text-3xl leading-[1.1] font-[750] tracking-[-0.03em] short:mt-4 lg:mt-9.5 lg:text-[2rem]">
						Bem-vindo de volta
					</h1>
					<p className="mt-2 text-base leading-snug text-balance text-muted-foreground lg:mt-2.5 lg:text-[1.0625rem]">
						Entre para continuar de onde parou ou crie sua conta agora.
					</p>
					<Button
						className="mt-5.5 h-13 w-full gap-3 border-0 text-base short:mt-4.5 lg:mt-7.5"
						onBlur={() => setIsButtonActive(false)}
						onClick={handleGoogleSignIn}
						onFocus={() => setIsButtonActive(true)}
						onPointerEnter={() => setIsButtonActive(true)}
						onPointerLeave={() => setIsButtonActive(false)}
						type="button"
					>
						<span className="grid size-7 place-items-center rounded-full bg-white">
							<GoogleIcon className="size-4.5" />
						</span>
						Continuar com o Google
					</Button>
				</div>
			</section>
		</main>
	);
}
