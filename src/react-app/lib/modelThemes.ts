export interface ModelTheme {
	gradient: string;
	accent: string;
	glow: string;
	icon: string;
}

const KNOWN_THEMES: Record<string, ModelTheme> = {
	auto: {
		gradient: "linear-gradient(135deg, #8e8e93, #c7c7cc)",
		accent: "#8e8e93",
		glow: "rgba(142, 142, 147, 0.45)",
		icon: "✨",
	},
	"gemini-lite": {
		gradient: "linear-gradient(135deg, #4285f4, #a142f4)",
		accent: "#4285f4",
		glow: "rgba(66, 133, 244, 0.45)",
		icon: "◆",
	},
	"gemini-share": {
		gradient: "linear-gradient(135deg, #1a73e8, #34a853)",
		accent: "#1a73e8",
		glow: "rgba(26, 115, 232, 0.45)",
		icon: "◆",
	},
	easemate: {
		gradient: "linear-gradient(135deg, #0abfbc, #12c48b)",
		accent: "#0abfbc",
		glow: "rgba(10, 191, 188, 0.45)",
		icon: "◈",
	},
	puru: {
		gradient: "linear-gradient(135deg, #ff6a00, #ee0979)",
		accent: "#ff6a00",
		glow: "rgba(238, 9, 121, 0.45)",
		icon: "P",
	},
};

const FALLBACK_PALETTE: ModelTheme[] = [
	{
		gradient: "linear-gradient(135deg, #ff9500, #ffcc00)",
		accent: "#ff9500",
		glow: "rgba(255, 149, 0, 0.45)",
		icon: "◇",
	},
	{
		gradient: "linear-gradient(135deg, #af52de, #ff375f)",
		accent: "#af52de",
		glow: "rgba(175, 82, 222, 0.45)",
		icon: "◇",
	},
	{
		gradient: "linear-gradient(135deg, #30d158, #64d2ff)",
		accent: "#30d158",
		glow: "rgba(48, 209, 88, 0.45)",
		icon: "◇",
	},
	{
		gradient: "linear-gradient(135deg, #007aff, #5ac8fa)",
		accent: "#007aff",
		glow: "rgba(0, 122, 255, 0.45)",
		icon: "◇",
	},
];

function hashString(input: string): number {
	let hash = 0;
	for (let i = 0; i < input.length; i++) {
		hash = (hash << 5) - hash + input.charCodeAt(i);
		hash |= 0;
	}
	return Math.abs(hash);
}

export interface ModelThemeOverride {
	icon?: string;
	gradientFrom?: string;
	gradientTo?: string;
}

export function getModelTheme(modelId: string, override?: ModelThemeOverride): ModelTheme {
	const base =
		KNOWN_THEMES[modelId] ??
		(() => {
			const palette = FALLBACK_PALETTE[hashString(modelId) % FALLBACK_PALETTE.length];
			return { ...palette, icon: modelId.slice(0, 1).toUpperCase() || "?" };
		})();

	if (!override || (!override.icon && !override.gradientFrom && !override.gradientTo)) return base;

	const gradientFrom = override.gradientFrom ?? base.accent;
	const gradientTo = override.gradientTo ?? base.accent;
	return {
		icon: override.icon ?? base.icon,
		accent: gradientFrom,
		gradient: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`,
		glow: `${gradientFrom}73`,
	};
}
