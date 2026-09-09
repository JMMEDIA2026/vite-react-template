import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import type { ModelInfo, ThemeMode, User } from "../types";
import { getModelTheme } from "../lib/modelThemes";
import ModelBadge from "./ModelBadge";

interface SidebarProps {
	models: ModelInfo[];
	loading: boolean;
	selectedModelId: string;
	onSelectModel: (id: string) => void;
	theme: ThemeMode;
	onThemeChange: (theme: ThemeMode) => void;
	onNewChat: () => void;
	isOpen: boolean;
	onClose: () => void;
	user: User | null;
	onLogout: () => void;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: string }[] = [
	{ value: "light", label: "라이트", icon: "☀️" },
	{ value: "system", label: "시스템", icon: "🖥️" },
	{ value: "dark", label: "다크", icon: "🌙" },
];

export default function Sidebar({
	models,
	loading,
	selectedModelId,
	onSelectModel,
	theme,
	onThemeChange,
	onNewChat,
	isOpen,
	onClose,
	user,
	onLogout,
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
					<div className="brand">
						<span className="brand-mark">◎</span>
						<div>
							<p className="brand-title">Aurora</p>
							<p className="brand-subtitle">AI 채팅</p>
						</div>
					</div>
					<button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="사이드바 닫기">
						✕
					</button>
				</div>

				<button type="button" className="new-chat-button" onClick={onNewChat}>
					<span>＋</span> 새 대화
				</button>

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

				<div className="sidebar-footer">
					<div className="sidebar-section-label">화면 모드</div>
					<div className="theme-switch">
						{THEME_OPTIONS.map((opt) => (
							<button
								key={opt.value}
								type="button"
								className={`theme-switch-option ${theme === opt.value ? "theme-switch-option--active" : ""}`}
								onClick={() => onThemeChange(opt.value)}
								aria-label={opt.label}
							>
								<span>{opt.icon}</span>
							</button>
						))}
					</div>

					{user && (
						<div className="account-card">
							<div className="account-info">
								<span className="account-avatar">{user.username.slice(0, 1).toUpperCase()}</span>
								<span className="account-text">
									<span className="account-name">{user.username}</span>
									<span className="account-role">{user.role === "admin" ? "관리자" : "일반 회원"}</span>
								</span>
							</div>
							<div className="account-actions">
								{user.role === "admin" && (
									<Link to="/admin" className="account-action-button" onClick={onClose}>
										관리자 페이지
									</Link>
								)}
								<button type="button" className="account-action-button" onClick={onLogout}>
									로그아웃
								</button>
							</div>
						</div>
					)}
				</div>
			</aside>
		</>
	);
}
