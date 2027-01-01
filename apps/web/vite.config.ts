import { readFileSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { APP_NAME } from "@vault/config/brand.js";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/** Fills the product name in the static pages, which cannot import it. */
function brandPages(): Plugin {
	const fillName = (html: string) => html.replaceAll("%APP_NAME%", APP_NAME);

	return {
		name: "brand-pages",
		transformIndexHtml: fillName,
		generateBundle() {
			this.emitFile({
				type: "asset",
				fileName: "offline.html",
				source: fillName(
					readFileSync(path.resolve(__dirname, "offline.html"), "utf8"),
				),
			});
		},
	};
}

export default defineConfig({
	server: {
		port: 3001,
		proxy: {
			"/api": {
				target: "http://localhost:3000",
				changeOrigin: false,
			},
		},
	},
	build: {
		rollupOptions: {
			output: {
				manualChunks(id) {
					if (!id.includes("node_modules")) {
						return;
					}

					if (id.includes("/react-dom/") || id.includes("/react/")) {
						return "react-vendor";
					}

					if (id.includes("@tanstack")) {
						return "tanstack-vendor";
					}

					if (id.includes("@trpc")) {
						return "trpc-vendor";
					}

					if (id.includes("recharts")) {
						return "charts-vendor";
					}

					if (
						id.includes("@base-ui") ||
						id.includes("lucide-react") ||
						id.includes("motion") ||
						id.includes("next-themes") ||
						id.includes("sonner")
					) {
						return "ui-vendor";
					}
				},
			},
		},
	},
	resolve: {
		extensions: [".tsx", ".ts", ".jsx", ".js"],
		alias: {
			"@": path.resolve(__dirname, "./src"),
			"@vault/ui/globals.css": path.resolve(
				__dirname,
				"../../packages/ui/src/styles/globals.css",
			),
			"@vault/ui": path.resolve(__dirname, "../../packages/ui/src"),
		},
		tsconfigPaths: true,
	},
	plugins: [
		brandPages(),
		VitePWA({
			strategies: "injectManifest",
			srcDir: "src",
			filename: "sw.ts",
			manifest: {
				id: "/",
				name: APP_NAME,
				short_name: APP_NAME,
				description: "Controle financeiro pessoal com clareza.",
				lang: "pt-BR",
				start_url: "/",
				scope: "/",
				display: "standalone",
				orientation: "portrait-primary",
				theme_color: "#000000",
				background_color: "#000000",
				icons: ["192x192", "512x512"].map((sizes) => ({
					src: `/icons/app-${sizes.split("x")[0]}-v4.png`,
					sizes,
					type: "image/png",
					purpose: "any maskable",
				})),
			},
			injectRegister: false,
			registerType: "prompt",
			injectManifest: {
				globPatterns: ["**/*.{js,css,svg,png,ico,woff2,html}"],
				// The vault icon only serves workers installed before the rename.
				globIgnores: ["index.html", "icons/vault-*"],
			},
		}),
		tailwindcss(),
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
		}),
		react(),
	],
});
