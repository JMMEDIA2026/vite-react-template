import { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import ChatPanel from "../components/ChatPanel";
import AnnouncementBanner from "../components/AnnouncementBanner";
import { useModels } from "../hooks/useModels";
import { useChat } from "../hooks/useChat";
import { useConversations } from "../hooks/useConversations";
import { useAuth } from "../context/AuthContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import type { ThemeMode } from "../types";

const THEME_STORAGE_KEY = "aurora-theme";

function readStoredTheme(): ThemeMode {
	if (typeof window === "undefined") return "system";
	const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
	return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export default function ChatPage() {
	const { user, logout } = useAuth();
	const { settings } = useSiteSettings();
	const { models, defaultModelId, isLoading: modelsLoading } = useModels();
	const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
	const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
	const [isSidebarOpen, setSidebarOpen] = useState(false);
	const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
	const { messages, isStreaming, sendMessage, stop, clear, loadMessages } = useChat();
	const {
		conversations,
		isLoading: conversationsLoading,
		createConversation,
		renameConversation,
		deleteConversation,
		touchConversation,
		setConversationTitleLocal,
	} = useConversations();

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

	const handleNewChat = () => {
		setActiveConversationId(null);
		clear();
	};

	const handleSelectConversation = async (id: string) => {
		if (id === activeConversationId) return;
		setActiveConversationId(id);
		const conversation = conversations.find((c) => c.id === id);
		if (conversation?.modelId) setSelectedModelId(conversation.modelId);
		await loadMessages(id);
	};

	const handleSend = async (text: string) => {
		let conversationId = activeConversationId;
		if (!conversationId) {
			const conversation = await createConversation(selectedModel.id);
			conversationId = conversation.id;
			setActiveConversationId(conversationId);
			// 서버의 자동 제목 생성 로직(첫 메시지 40자)을 로컬에도 즉시 반영합니다.
			setConversationTitleLocal(conversationId, text.trim().slice(0, 40) || "새 대화");
		} else {
			touchConversation(conversationId);
		}
		await sendMessage(text, selectedModel, conversationId);
	};

	return (
		<div className="app-shell">
			<Sidebar
				models={models}
				loading={modelsLoading}
				selectedModelId={effectiveModelId}
				onSelectModel={setSelectedModelId}
				theme={theme}
				onThemeChange={setTheme}
				onNewChat={handleNewChat}
				isOpen={isSidebarOpen}
				onClose={() => setSidebarOpen(false)}
				user={user}
				onLogout={logout}
				conversations={conversations}
				conversationsLoading={conversationsLoading}
				activeConversationId={activeConversationId}
				onSelectConversation={handleSelectConversation}
				onRenameConversation={renameConversation}
				onDeleteConversation={(id) => {
					deleteConversation(id);
					if (id === activeConversationId) handleNewChat();
				}}
				siteName={settings.siteName}
				siteTagline={settings.tagline}
			/>

			<ChatPanel
				model={selectedModel}
				messages={messages}
				isStreaming={isStreaming}
				onSend={handleSend}
				onStop={stop}
				onOpenSidebar={() => setSidebarOpen(true)}
				banner={<AnnouncementBanner text={settings.announcement} />}
			/>
		</div>
	);
}
