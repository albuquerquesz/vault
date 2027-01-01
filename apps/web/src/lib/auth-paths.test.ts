import { expect, test } from "bun:test";
import { isAlwaysDarkPath, isStandaloneAuthPath } from "./auth-paths";

const html = await Bun.file(
	new URL("../../index.html", import.meta.url),
).text();
const themeScript = html.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? "";

/** Runs the real script of `index.html` for someone who chose the light theme. */
function startsDark(pathname: string) {
	const classes = new Set<string>();
	new Function("location", "localStorage", "document", themeScript)(
		{ pathname },
		{ getItem: () => "light" },
		{ documentElement: { classList: classes, style: {} } },
	);
	return classes.has("dark");
}

const PATHS = [
	{ pathname: "/login", standalone: true, dark: true },
	{ pathname: "/login/", standalone: true, dark: true },
	{ pathname: "/auth/error", standalone: true, dark: true },
	{ pathname: "/auth/error/", standalone: true, dark: true },
	{ pathname: "/oauth/consent", standalone: true, dark: false },
	{ pathname: "/oauth/consent/", standalone: true, dark: false },
	{ pathname: "/", standalone: false, dark: false },
	{ pathname: "/login-history", standalone: false, dark: false },
];

for (const { pathname, standalone, dark } of PATHS) {
	test(`${pathname} has the right shell and theme from the first paint`, () => {
		expect(isStandaloneAuthPath(pathname)).toBe(standalone);
		expect(isAlwaysDarkPath(pathname)).toBe(dark);
		expect(startsDark(pathname)).toBe(dark);
	});
}
