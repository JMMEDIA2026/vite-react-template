import type { CSSProperties } from "react";
import type { Conversation, ModelInfo } from "../types";
import { getModelTheme } from "../lib/modelThemes";
import ModelBadge from "./ModelBadge";
import ConversationItem from "./ConversationItem";

interface SidebarProps {
	models: ModelInfo[];
	loading: boolean;
	selectedModelId: string;
	onSelectModel: (id: string) => void;
	onNewChat: () => void;
	isOpen: boolean;
	onClose: () => void;
	conversations: Conversation[];
	conversationsLoading: boolean;
	activeConversationId: string | null;
	onSelectConversation: (id: string) => void;
	onRenameConversation: (id: string, title: string) => void;
	onDeleteConversation: (id: string) => void;
}

export default function Sidebar({
	models,
	loading,
	selectedModelId,
	onSelectModel,
	onNewChat,
	isOpen,
	onClose,
	conversations,
	conversationsLoading,
	activeConversationId,
	onSelectConversation,
	onRenameConversation,
	onDeleteConversation,
}: SidebarProps) {
	return (
		<>
			<div
				className={`sidebar-overlay ${isOpen ? "sidebar-overlay--visible" : ""}`}
				onClick={onClose}
				aria-hidden="true"
			/>
			<aside className={`sidebar glass-panel ${isOpen ? "sidebar--open" : ""}`}>
				<div className="sidebar-header">
					<p className="sidebar-header-title">채팅</p>
					<button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="사이드바 닫기">
						✕
					</button>
				</div>

				<button type="button" className="new-chat-button" onClick={onNewChat}>
					<span>＋</span> 새 대화
				</button>

				<div className="sidebar-scroll">
					<div className="sidebar-section-label">대화 목록</div>
					<div className="conversation-list">
						{conversationsLoading && conversations.length === 0 ? (
							<div className="model-list-loading">
								<span className="loading-dot" />
								<span className="loading-dot" />
								<span className="loading-dot" />
							</div>
						) : conversations.length === 0 ? (
							<p className="conversation-list-empty">아직 대화가 없어요. 메시지를 보내 시작해보세요.</p>
						) : (
							conversations.map((conversation) => (
								<ConversationItem
									key={conversation.id}
									conversation={conversation}
									isActive={conversation.id === activeConversationId}
									onSelect={() => {
										onSelectConversation(conversation.id);
										onClose();
									}}
									onRename={(title) => onRenameConversation(conversation.id, title)}
									onDelete={() => onDeleteConversation(conversation.id)}
								/>
							))
						)}
					</div>

					<div className="sidebar-section-label">모델 선택</div>
					<div className="model-list">
						{loading && models.length === 0 ? (
							<div className="model-list-loading">
								<span className="loading-dot" />
								<span className="loading-dot" />
								<span className="loading-dot" />
							</div>
						) : (
							models.map((model) => {
								const modelTheme = getModelTheme(model.id, {
									icon: model.icon,
									gradientFrom: model.gradientFrom,
									gradientTo: model.gradientTo,
								});
								const isActive = model.id === selectedModelId;
								return (
									<button
										key={model.id}
										type="button"
										className={`model-item ${isActive ? "model-item--active" : ""}`}
										style={
											isActive
												? ({
														"--model-glow": modelTheme.glow,
														"--model-accent": modelTheme.accent,
													} as CSSProperties)
												: undefined
										}
										onClick={() => {
											onSelectModel(model.id);
											onClose();
										}}
									>
										<ModelBadge
											modelId={model.id}
											icon={model.icon}
											gradientFrom={model.gradientFrom}
											gradientTo={model.gradientTo}
										/>
										<span className="model-item-text">
											<span className="model-item-label">{model.label ?? model.id}</span>
											<span className="model-item-desc">{model.desc ?? model.description ?? ""}</span>
										</span>
										{isActive && <span className="model-item-check">✓</span>}
									</button>
								);
							})
						)}
					</div>
				</div>
			</aside>
		</>
	);
}
