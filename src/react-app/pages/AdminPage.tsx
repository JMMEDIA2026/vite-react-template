import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import UsersPanel from "../components/admin/UsersPanel";
import ModelsPanel from "../components/admin/ModelsPanel";
import StatsPanel from "../components/admin/StatsPanel";
import SiteSettingsPanel from "../components/admin/SiteSettingsPanel";

type AdminTab = "dashboard" | "users" | "models" | "settings";

const TABS: { value: AdminTab; label: string }[] = [
	{ value: "dashboard", label: "대시보드" },
	{ value: "users", label: "사용자 관리" },
	{ value: "models", label: "AI 모델 관리" },
	{ value: "settings", label: "사이트 설정" },
];

export default function AdminPage() {
	const { user, logout } = useAuth();
	const { settings } = useSiteSettings();
	const [tab, setTab] = useState<AdminTab>("dashboard");

	return (
		<div className="admin-shell">
			<header className="admin-topbar glass-panel">
				<div className="brand">
					<span className="brand-mark">◎</span>
					<div>
						<p className="brand-title">{settings.siteName} 관리자</p>
						<p className="brand-subtitle">{user?.username}님 환영합니다</p>
					</div>
				</div>
				<div className="admin-topbar-actions">
					<Link to="/" className="table-action-button">
						채팅으로 돌아가기
					</Link>
					<button type="button" className="table-action-button" onClick={logout}>
						로그아웃
					</button>
				</div>
			</header>

			<div className="admin-tabs glass-panel">
				{TABS.map((t) => (
					<button
						key={t.value}
						type="button"
						className={`admin-tab ${tab === t.value ? "admin-tab--active" : ""}`}
						onClick={() => setTab(t.value)}
					>
						{t.label}
					</button>
				))}
			</div>

			<div className="admin-content glass-panel">
				{tab === "dashboard" && <StatsPanel />}
				{tab === "users" && <UsersPanel />}
				{tab === "models" && <ModelsPanel />}
				{tab === "settings" && <SiteSettingsPanel />}
			</div>
		</div>
	);
}
