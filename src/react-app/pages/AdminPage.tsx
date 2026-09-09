import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import UsersPanel from "../components/admin/UsersPanel";
import ModelsPanel from "../components/admin/ModelsPanel";

type AdminTab = "users" | "models";

export default function AdminPage() {
	const { user, logout } = useAuth();
	const [tab, setTab] = useState<AdminTab>("users");

	return (
		<div className="admin-shell">
			<header className="admin-topbar glass-panel">
				<div className="brand">
					<span className="brand-mark">◎</span>
					<div>
						<p className="brand-title">Aurora 관리자</p>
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
				<button
					type="button"
					className={`admin-tab ${tab === "users" ? "admin-tab--active" : ""}`}
					onClick={() => setTab("users")}
				>
					사용자 관리
				</button>
				<button
					type="button"
					className={`admin-tab ${tab === "models" ? "admin-tab--active" : ""}`}
					onClick={() => setTab("models")}
				>
					AI 모델 관리
				</button>
			</div>

			<div className="admin-content glass-panel">{tab === "users" ? <UsersPanel /> : <ModelsPanel />}</div>
		</div>
	);
}
