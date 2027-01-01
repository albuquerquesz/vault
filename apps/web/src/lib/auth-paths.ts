const ALWAYS_DARK_PATHS = ["/login", "/auth/error"];
const STANDALONE_PATHS = [...ALWAYS_DARK_PATHS, "/oauth/consent"];

function withoutTrailingSlash(pathname: string) {
	return pathname.replace(/\/+$/, "");
}

/** Screens shown without the app menu. */
export function isStandaloneAuthPath(pathname: string) {
	return STANDALONE_PATHS.includes(withoutTrailingSlash(pathname));
}

/** Screens that ignore the chosen theme. `index.html` repeats this rule. */
export function isAlwaysDarkPath(pathname: string) {
	return ALWAYS_DARK_PATHS.includes(withoutTrailingSlash(pathname));
}
