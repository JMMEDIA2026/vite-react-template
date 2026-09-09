import { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import ChatPanel from "../components/ChatPanel";
import { useModels } from "../hooks/useModels";
import { useChat } from "../hooks/useChat";
import { useAuth } from "../context/AuthContext";
import type { ThemeMode } from "../types";

const THEME_STORAGE_KEY = "aurora-theme";

function readStoredTheme(): ThemeMode {
	if (typeof window === "undefined") return "system";
	const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
	return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export default function ChatPage() {
	const { user, logout } = useAuth();
	const { models, defaultModelId, isLoading: modelsLoading } = useModels();
	const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
	const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
	const [isSidebarOpen, setSidebarOpen] = useState(false);
	const { messages, isStreaming, sendMessage, stop, clear } = useChat();

	useEffect(() => {
		const root = document.documentElement;
		if (theme === "system") root.removeAttribute("data-theme");
		else root.setAttribute("data-theme", theme);
		window.localStorage.setItem(THEME_STORAGE_KEY, theme);
	}, [theme]);

	// 모델 목록이 도착하기 전에는 기본값을, 이후에는 사용자가 고른 모델(있다면)을 사용합니다.
	const effectiveModelId =
		selectedModelId && models.some((m) => m.id === selectedModelId) ? selectedModelId : defaultModelId;

	const selectedModel = useMemo(
		() => models.find((m) => m.id === effectiveModelId) ?? { id: effectiveModelId, label: effectiveModelId },
		[models, effectiveModelId],
	);

	return (
		<div className="app-shell">
			<Sidebar
				models={models}
				loading={modelsLoading}
				selectedModelId={effectiveModelId}
				onSelectModel={setSelectedModelId}
				theme={theme}
				onThemeChange={setTheme}
				onNewChat={clear}
				isOpen={isSidebarOpen}
				onClose={() => setSidebarOpen(false)}
				user={user}
				onLogout={logout}
			/>

			<ChatPanel
				model={selectedModel}
				messages={messages}
				isStreaming={isStreaming}
				onSend={(text) => sendMessage(text, selectedModel)}
				onStop={stop}
				onOpenSidebar={() => setSidebarOpen(true)}
			/>
		</div>
	);
}
