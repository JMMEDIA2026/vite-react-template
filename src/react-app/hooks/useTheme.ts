import { useEffect, useState } from "react";
import type { ThemeMode } from "../types";

const THEME_STORAGE_KEY = "aurora-theme";

function readStoredTheme(): ThemeMode {
	if (typeof window === "undefined") return "system";
	const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
	return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export function useTheme() {
	const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);

	useEffect(() => {
		const root = document.documentElement;
		if (theme === "system") root.removeAttribute("data-theme");
		else root.setAttribute("data-theme", theme);
		window.localStorage.setItem(THEME_STORAGE_KEY, theme);
	}, [theme]);

	return [theme, setTheme] as const;
}
