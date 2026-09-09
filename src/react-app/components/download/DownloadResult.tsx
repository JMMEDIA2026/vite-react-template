import { formatBytes, formatDuration } from "../../lib/format";

interface YoutubeLink {
	quality: string;
	ext: string;
	sizeBytes?: number;
	hasAudio?: boolean;
	url: string;
}

interface DownloadResultProps {
	platform: "youtube" | "tiktok" | "instagram" | "soundcloud";
	data: Record<string, unknown>;
}

export default function DownloadResult({ platform, data }: DownloadResultProps) {
	if (platform === "youtube") {
		const links = (data.links as YoutubeLink[] | undefined) ?? [];
		return (
			<div className="download-result">
				<div className="download-result-header">
					{typeof data.thumbnail === "string" && <img src={data.thumbnail} alt="" className="download-thumb" />}
					<div>
						<p className="download-result-title">{String(data.title ?? "")}</p>
						<p className="download-result-meta">
							{String(data.uploader ?? "")} · {formatDuration(data.duration as number)}
						</p>
					</div>
				</div>
				<div className="download-link-grid">
					{links.map((link, index) => (
						<a key={index} href={link.url} target="_blank" rel="noreferrer" className="download-link-item">
							<span className="download-link-quality">{link.quality}</span>
							<span className="download-link-meta">
								{link.ext.toUpperCase()}
								{link.hasAudio === false ? " · 무음" : ""} {formatBytes(link.sizeBytes)}
							</span>
						</a>
					))}
				</div>
			</div>
		);
	}

	if (platform === "tiktok") {
		return (
			<div className="download-result">
				<div className="download-result-header">
					{typeof data.avatar === "string" && <img src={data.avatar} alt="" className="download-avatar" />}
					<div>
						<p className="download-result-title">{String(data.author ?? "")}</p>
						<p className="download-result-meta">{String(data.caption ?? "")}</p>
					</div>
				</div>
				{typeof data.video_url === "string" && (
					<video src={data.video_url} controls className="download-preview-video" />
				)}
				<div className="download-link-grid">
					{typeof data.video_url === "string" && (
						<a href={data.video_url} target="_blank" rel="noreferrer" className="download-link-item">
							<span className="download-link-quality">동영상 (워터마크 없음)</span>
						</a>
					)}
					{typeof data.mp3_url === "string" && (
						<a href={data.mp3_url} target="_blank" rel="noreferrer" className="download-link-item">
							<span className="download-link-quality">오디오 (MP3)</span>
						</a>
					)}
				</div>
			</div>
		);
	}

	if (platform === "instagram") {
		const mediaUrl = data.media_url as string | undefined;
		const type = data.type as string | undefined;
		return (
			<div className="download-result">
				{mediaUrl && type === "video" ? (
					<video src={mediaUrl} controls className="download-preview-video" />
				) : mediaUrl ? (
					<img src={mediaUrl} alt="" className="download-preview-image" />
				) : null}
				<div className="download-link-grid">
					{mediaUrl && (
						<a href={mediaUrl} target="_blank" rel="noreferrer" className="download-link-item">
							<span className="download-link-quality">다운로드</span>
						</a>
					)}
				</div>
				{typeof data.expires_note === "string" && <p className="download-result-note">{data.expires_note}</p>}
			</div>
		);
	}

	// soundcloud
	const streamUrl = data.stream_url as string | undefined;
	return (
		<div className="download-result">
			<div className="download-result-header">
				{typeof data.artwork_url === "string" && <img src={data.artwork_url} alt="" className="download-thumb" />}
				<div>
					<p className="download-result-title">{String(data.title ?? "")}</p>
					<p className="download-result-meta">
						{String((data.user as { username?: string } | undefined)?.username ?? "")} ·{" "}
						{formatDuration((data.duration_ms as number | undefined) ? (data.duration_ms as number) / 1000 : undefined)}
					</p>
				</div>
			</div>
			{streamUrl && <audio src={streamUrl} controls className="download-preview-audio" />}
			<div className="download-link-grid">
				{streamUrl && (
					<a href={(data.download_url as string) ?? streamUrl} target="_blank" rel="noreferrer" className="download-link-item">
						<span className="download-link-quality">MP3 다운로드</span>
					</a>
				)}
			</div>
			{data.is_preview === true && <p className="download-result-note">이 트랙은 30초 미리듣기만 제공됩니다.</p>}
		</div>
	);
}
