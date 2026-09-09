import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { ChatMessage, ModelInfo } from "../types";
import { getModelTheme } from "../lib/modelThemes";
import ModelBadge from "./ModelBadge";
import MessageBubble from "./MessageBubble";
import Composer from "./Composer";

interface ChatPanelProps {
	model: ModelInfo;
	messages: ChatMessage[];
	isStreaming: boolean;
	onSend: (text: string) => void;
	onStop: () => void;
	onOpenSidebar: () => void;
	banner?: ReactNode;
	agentMode?: boolean;
	onToggleAgentMode?: () => void;
}

export default function ChatPanel({
	model,
	messages,
	isStreaming,
	onSend,
	onStop,
	onOpenSidebar,
	banner,
	agentMode,
	onToggleAgentMode,
}: ChatPanelProps) {
	const scrollRef = useRef<HTMLDivElement>(null);
	const theme = getModelTheme(model.id, {
		icon: model.icon,
		gradientFrom: model.gradientFrom,
		gradientTo: model.gradientTo,
	});

	useEffect(() => {
		const el = scrollRef.current;
		if (!el) return;
		el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
	}, [messages]);

	return (
		<main className="chat-panel">
			{banner}
			<header className="chat-topbar glass-panel">
				<button type="button" className="icon-button topbar-menu" onClick={onOpenSidebar} aria-label="메뉴 열기">
					☰
				</button>
				<ModelBadge modelId={model.id} icon={model.icon} gradientFrom={model.gradientFrom} gradientTo={model.gradientTo} />
				<div className="topbar-title">
					<p className="topbar-model-name">{model.label ?? model.id}</p>
					<p className="topbar-model-desc">
						{agentMode ? "🌐 웹 에이전트 모드 · 실시간 검색 가능" : (model.desc ?? model.description ?? "")}
					</p>
				</div>
				{onToggleAgentMode && (
					<button
						type="button"
						className={`agent-toggle ${agentMode ? "agent-toggle--on" : ""}`}
						onClick={onToggleAgentMode}
						title="웹 검색·크롤링 도구를 사용하는 에이전트 모드"
					>
						🌐 <span>웹 에이전트</span>
					</button>
				)}
				<span className="topbar-status" style={{ background: theme.accent }} aria-hidden="true" />
			</header>

			<div className="chat-scroll" ref={scrollRef}>
				{messages.length === 0 ? (
					<div className="empty-state">
						<div className="empty-state-badge" style={{ background: theme.gradient }}>
							{theme.icon}
						</div>
						<h2>{model.label ?? model.id}와(과) 대화를 시작해보세요</h2>
						<p>
							{agentMode
								? "웹 에이전트 모드가 켜져 있어요. 최신 정보가 필요한 질문도 검색해서 답해드려요."
								: (model.desc ?? model.description ?? "무엇이든 물어보세요.")}
						</p>
					</div>
				) : (
					<div className="message-list">
						{messages.map((message) => (
							<MessageBubble key={message.id} message={message} />
						))}
					</div>
				)}
			</div>

			<div className="composer-wrap">
				<Composer onSend={onSend} onStop={onStop} isStreaming={isStreaming} />
			</div>
		</main>
	);
}
