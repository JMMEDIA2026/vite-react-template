import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { SiteSettings } from "../types";

const DEFAULT_SETTINGS: SiteSettings = {
	siteName: "Aurora",
	tagline: "AI 채팅",
	announcement: null,
	accentColor: "#0a84ff",
};

interface SiteSettingsContextValue {
	settings: SiteSettings;
	isLoading: boolean;
	refresh: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
	const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
	const [isLoading, setIsLoading] = useState(true);

	const refresh = useCallback(async () => {
		try {
			const res = await fetch("/api/settings");
			if (!res.ok) throw new Error("failed");
			const data = (await res.json()) as Partial<SiteSettings>;
			setSettings({
				siteName: data.siteName || DEFAULT_SETTINGS.siteName,
				tagline: data.tagline || DEFAULT_SETTINGS.tagline,
				announcement: data.announcement ?? null,
				accentColor: data.accentColor || DEFAULT_SETTINGS.accentColor,
			});
		} catch {
			// 조회 실패 시 기본값 유지
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		refresh();
	}, [refresh]);

	useEffect(() => {
		document.documentElement.style.setProperty("--accent", settings.accentColor);
		document.title = `${settings.siteName} — ${settings.tagline}`;
	}, [settings]);

	return (
		<SiteSettingsContext.Provider value={{ settings, isLoading, refresh }}>{children}</SiteSettingsContext.Provider>
	);
}

export function useSiteSettings(): SiteSettingsContextValue {
	const ctx = useContext(SiteSettingsContext);
	if (!ctx) throw new Error("useSiteSettings는 SiteSettingsProvider 내부에서만 사용할 수 있습니다.");
	return ctx;
}
