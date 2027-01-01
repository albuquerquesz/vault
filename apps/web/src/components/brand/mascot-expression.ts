export type MascotExpression = "calm" | "alert" | "satisfied";

export type MascotMoment =
	| "daily"
	| "error"
	| "warning"
	| "goal-completed"
	| "all-clear";

const EXPRESSION_BY_MOMENT: Record<MascotMoment, MascotExpression> = {
	daily: "calm",
	error: "alert",
	warning: "alert",
	"goal-completed": "satisfied",
	"all-clear": "satisfied",
};

export function getMascotExpression(moment: MascotMoment) {
	return EXPRESSION_BY_MOMENT[moment];
}
