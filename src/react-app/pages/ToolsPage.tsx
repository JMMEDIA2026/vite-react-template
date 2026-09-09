import AppNav from "../components/AppNav";
import ToolsPanel from "../components/tools/ToolsPanel";
import { useTheme } from "../hooks/useTheme";

export default function ToolsPage() {
	const [theme, setTheme] = useTheme();

	return (
		<div className="app-shell">
			<AppNav theme={theme} onThemeChange={setTheme} />
			<main className="tool-page">
				<header className="tool-page-header glass-panel">
					<h1>도구</h1>
					<p>이미지 편집, 웹 검색, 체스 수 추천 등 다양한 AI 도구를 사용해보세요.</p>
				</header>
				<ToolsPanel />
			</main>
		</div>
	);
}
