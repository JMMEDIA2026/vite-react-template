import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import type { ThemeMode } from "../types";

interface AppNavProps {
	theme: ThemeMode;
	onThemeChange: (theme: ThemeMode) => void;
}

const NAV_ITEMS = [
	{ to: "/", label: "채팅", icon: "💬" },
	{ to: "/download", label: "다운로드", icon: "⬇️" },
	{ to: "/tools", label: "도구", icon: "🛠️" },
];

const THEME_OPTIONS: { value: ThemeMode; icon: string; label: string }[] = [
	{ value: "light", icon: "☀️", label: "라이트" },
	{ value: "system", icon: "🖥️", label: "시스템" },
	{ value: "dark", icon: "🌙", label: "다크" },
];

export default function AppNav({ theme, onThemeChange }: AppNavProps) {
	const { user, logout } = useAuth();
	const { settings } = useSiteSettings();

	return (
		<nav className="app-nav glass-panel">
			<div className="app-nav-brand" title={settings.siteName}>
				<span className="brand-mark">◎</span>
			</div>

			<div className="app-nav-links">
				{NAV_ITEMS.map((item) => (
					<NavLink
						key={item.to}
						to={item.to}
						end={item.to === "/"}
						className={({ isActive }) => `app-nav-link ${isActive ? "app-nav-link--active" : ""}`}
					>
						<span className="app-nav-icon">{item.icon}</span>
						<span className="app-nav-label">{item.label}</span>
					</NavLink>
				))}
			</div>

			<div className="app-nav-footer">
				<div className="theme-switch theme-switch--vertical">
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
					<>
						{user.role === "admin" && (
							<NavLink to="/admin" className="app-nav-icon-button" title="관리자 페이지">
								⚙️
							</NavLink>
						)}
						<span className="app-nav-avatar" title={user.username}>
							{user.username.slice(0, 1).toUpperCase()}
						</span>
						<button type="button" className="app-nav-icon-button" onClick={logout} title="로그아웃">
							⎋
						</button>
					</>
				)}
			</div>
		</nav>
	);
}
