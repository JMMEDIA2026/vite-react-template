import { useState } from "react";
import DownloadResult from "./DownloadResult";

type Platform = "youtube" | "tiktok" | "instagram" | "soundcloud";

const PLATFORMS: { id: Platform; label: string; icon: string; placeholder: string }[] = [
	{ id: "youtube", label: "YouTube", icon: "▶️", placeholder: "https://www.youtube.com/watch?v=..." },
	{ id: "tiktok", label: "TikTok", icon: "🎵", placeholder: "https://www.tiktok.com/@user/video/..." },
	{ id: "instagram", label: "Instagram", icon: "📸", placeholder: "https://www.instagram.com/reel/..." },
	{ id: "soundcloud", label: "SoundCloud", icon: "🔊", placeholder: "https://soundcloud.com/..." },
];

export default function DownloadPanel() {
	const [platform, setPlatform] = useState<Platform>("youtube");
	const [url, setUrl] = useState("");
	const [audioOnly, setAudioOnly] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [result, setResult] = useState<Record<string, unknown> | null>(null);

	const current = PLATFORMS.find((p) => p.id === platform)!;

	const handleSwitchPlatform = (next: Platform) => {
		setPlatform(next);
		setResult(null);
		setError(null);
	};

	const handleFetch = async () => {
		const trimmed = url.trim();
		if (!trimmed || isLoading) return;
		setIsLoading(true);
		setError(null);
		setResult(null);
		try {
			const qs = new URLSearchParams({ url: trimmed });
			if (platform === "youtube" && audioOnly) qs.set("type", "audio");
			const res = await fetch(`/api/tools/download/${platform}?${qs.toString()}`);
			const data = (await res.json()) as Record<string, unknown>;
			if (!res.ok || data.success === false) {
				throw new Error((data.error as string) ?? "다운로드 정보를 가져오지 못했습니다.");
			}
			setResult(data);
		} catch (err) {
			setError(err instanceof Error ? err.message : "다운로드 정보를 가져오지 못했습니다.");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="tool-page-body glass-panel">
			<div className="platform-tabs">
				{PLATFORMS.map((p) => (
					<button
						key={p.id}
						type="button"
						className={`platform-tab ${platform === p.id ? "platform-tab--active" : ""}`}
						onClick={() => handleSwitchPlatform(p.id)}
					>
						<span>{p.icon}</span> {p.label}
					</button>
				))}
			</div>

			<div className="tool-inline-form">
				<input
					type="url"
					value={url}
					onChange={(e) => setUrl(e.target.value)}
					placeholder={current.placeholder}
					onKeyDown={(e) => e.key === "Enter" && handleFetch()}
				/>
				<button type="button" className="auth-submit" disabled={isLoading || !url.trim()} onClick={handleFetch}>
					{isLoading ? "가져오는 중..." : "가져오기"}
				</button>
			</div>

			{platform === "youtube" && (
				<label className="download-audio-toggle">
					<input type="checkbox" checked={audioOnly} onChange={(e) => setAudioOnly(e.target.checked)} />
					오디오만 (MP3)
				</label>
			)}

			{error && <div className="auth-error">{error}</div>}
			{result && <DownloadResult platform={platform} data={result} />}
		</div>
	);
}
