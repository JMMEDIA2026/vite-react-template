import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSettings } from "../context/SiteSettingsContext";

export default function LoginPage() {
	const { user, login } = useAuth();
	const { settings } = useSiteSettings();
	const navigate = useNavigate();
	const location = useLocation();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	if (user) {
		const redirectTo = (location.state as { from?: string } | null)?.from ?? "/";
		return <Navigate to={redirectTo} replace />;
	}

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);
		setIsSubmitting(true);
		try {
			await login(username.trim(), password);
			navigate("/", { replace: true });
		} catch (err) {
			setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="auth-page">
			<form className="auth-card glass-panel" onSubmit={handleSubmit}>
				<div className="auth-brand">
					<span className="brand-mark">◎</span>
					<div>
						<p className="brand-title">{settings.siteName}</p>
						<p className="brand-subtitle">{settings.tagline}</p>
					</div>
				</div>

				<h1 className="auth-title">로그인</h1>
				<p className="auth-subtitle">계정에 로그인하고 대화를 이어가세요.</p>

				{error && <div className="auth-error">{error}</div>}

				<label className="form-field">
					<span>아이디</span>
					<input
						type="text"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						autoComplete="username"
						required
						autoFocus
					/>
				</label>

				<label className="form-field">
					<span>비밀번호</span>
					<input
						type="password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						autoComplete="current-password"
						required
					/>
				</label>

				<button type="submit" className="auth-submit" disabled={isSubmitting}>
					{isSubmitting ? "로그인 중..." : "로그인"}
				</button>

				<p className="auth-footer-text">
					계정이 없으신가요? <Link to="/signup">회원가입</Link>
				</p>
			</form>
		</div>
	);
}
