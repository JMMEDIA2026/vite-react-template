import { useEffect, useState } from "react";
import { useSiteSettings } from "../../context/SiteSettingsContext";

export default function SiteSettingsPanel() {
	const { settings, isLoading, refresh } = useSiteSettings();
	const [siteName, setSiteName] = useState(settings.siteName);
	const [tagline, setTagline] = useState(settings.tagline);
	const [announcement, setAnnouncement] = useState(settings.announcement ?? "");
	const [accentColor, setAccentColor] = useState(settings.accentColor);
	const [isSaving, setIsSaving] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		setSiteName(settings.siteName);
		setTagline(settings.tagline);
		setAnnouncement(settings.announcement ?? "");
		setAccentColor(settings.accentColor);
	}, [settings]);

	const handleSave = async () => {
		setIsSaving(true);
		setError(null);
		setMessage(null);
		try {
			const res = await fetch("/api/admin/settings", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ siteName, tagline, announcement: announcement || null, accentColor }),
			});
			if (!res.ok) throw new Error("저장에 실패했습니다.");
			await refresh();
			setMessage("저장되었습니다.");
		} catch (err) {
			setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) {
		return (
			<div className="model-list-loading">
				<span className="loading-dot" />
				<span className="loading-dot" />
				<span className="loading-dot" />
			</div>
		);
	}

	return (
		<div className="admin-panel">
			<div className="admin-panel-header">
				<h2>사이트 설정</h2>
				<span className="admin-panel-count">모든 페이지에 즉시 반영됩니다</span>
			</div>

			{error && <div className="auth-error">{error}</div>}
			{message && <div className="settings-success">{message}</div>}

			<div className="model-edit-grid">
				<label className="form-field">
					<span>사이트 이름</span>
					<input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
				</label>
				<label className="form-field">
					<span>태그라인</span>
					<input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} />
				</label>
				<label className="form-field">
					<span>포인트 색상</span>
					<input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
				</label>
			</div>

			<label className="form-field">
				<span>공지사항 (비워두면 표시되지 않습니다)</span>
				<input
					type="text"
					value={announcement}
					onChange={(e) => setAnnouncement(e.target.value)}
					placeholder="예: 9월 10일 새벽 2시~3시 서버 점검이 있습니다."
				/>
			</label>

			<div className="model-edit-actions">
				<button type="button" className="table-action-button" disabled={isSaving} onClick={handleSave}>
					{isSaving ? "저장 중..." : "저장"}
				</button>
			</div>
		</div>
	);
}
