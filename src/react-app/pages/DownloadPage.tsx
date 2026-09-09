import AppNav from "../components/AppNav";
import DownloadPanel from "../components/download/DownloadPanel";
import { useTheme } from "../hooks/useTheme";

export default function DownloadPage() {
	const [theme, setTheme] = useTheme();

	return (
		<div className="app-shell">
			<AppNav theme={theme} onThemeChange={setTheme} />
			<main className="tool-page">
				<header className="tool-page-header glass-panel">
					<h1>다운로드</h1>
					<p>영상·음원 링크를 붙여넣으면 다운로드 링크를 찾아드려요.</p>
				</header>
				<DownloadPanel />
			</main>
		</div>
	);
}
