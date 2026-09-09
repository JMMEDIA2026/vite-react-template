import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSettings } from "../context/SiteSettingsContext";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export default function SignupPage() {
	const { user, signup } = useAuth();
	const { settings } = useSiteSettings();
	const navigate = useNavigate();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	if (user) return <Navigate to="/" replace />;

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError(null);

		if (!USERNAME_PATTERN.test(username)) {
			setError("아이디는 영문/숫자/밑줄 3~20자여야 합니다.");
			return;
		}
		if (password.length < 6) {
			setError("비밀번호는 최소 6자 이상이어야 합니다.");
			return;
		}
		if (password !== confirmPassword) {
			setError("비밀번호가 일치하지 않습니다.");
			return;
		}

		setIsSubmitting(true);
		try {
			await signup(username, password);
			navigate("/", { replace: true });
		} catch (err) {
			setError(err instanceof Error ? err.message : "회원가입에 실패했습니다.");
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

				<h1 className="auth-title">회원가입</h1>
				<p className="auth-subtitle">몇 초 만에 계정을 만들고 바로 대화를 시작하세요.</p>

				{error && <div className="auth-error">{error}</div>}

				<label className="form-field">
					<span>아이디</span>
					<input
						type="text"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						autoComplete="username"
						placeholder="영문/숫자/밑줄 3~20자"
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
						autoComplete="new-password"
						placeholder="최소 6자 이상"
						required
					/>
				</label>

				<label className="form-field">
					<span>비밀번호 확인</span>
					<input
						type="password"
						value={confirmPassword}
						onChange={(e) => setConfirmPassword(e.target.value)}
						autoComplete="new-password"
						required
					/>
				</label>

				<button type="submit" className="auth-submit" disabled={isSubmitting}>
					{isSubmitting ? "가입 중..." : "회원가입"}
				</button>

				<p className="auth-footer-text">
					이미 계정이 있으신가요? <Link to="/login">로그인</Link>
				</p>
			</form>
		</div>
	);
}
