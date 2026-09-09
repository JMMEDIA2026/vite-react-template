import { useState } from "react";

interface AnnouncementBannerProps {
	text: string | null;
}

const STORAGE_KEY = "aurora-dismissed-announcement";

export default function AnnouncementBanner({ text }: AnnouncementBannerProps) {
	const [dismissedNow, setDismissedNow] = useState(false);

	if (!text || dismissedNow) return null;
	if (window.localStorage.getItem(STORAGE_KEY) === text) return null;

	const handleDismiss = () => {
		window.localStorage.setItem(STORAGE_KEY, text);
		setDismissedNow(true);
	};

	return (
		<div className="announcement-banner glass-panel">
			<span className="announcement-icon">📣</span>
			<p className="announcement-text">{text}</p>
			<button type="button" className="icon-button" onClick={handleDismiss} aria-label="공지 닫기">
				✕
			</button>
		</div>
	);
}
