import { useState } from "react";
import ImageJobTool from "./ImageJobTool";
import WebSearchTool from "./WebSearchTool";
import ChessTool from "./ChessTool";

type ToolId = "remove-bg" | "upscale" | "text-to-image" | "html-to-image" | "search" | "chess";

const TOOLS: { id: ToolId; label: string; icon: string }[] = [
	{ id: "remove-bg", label: "배경 제거", icon: "🖼️" },
	{ id: "upscale", label: "업스케일", icon: "🔍" },
	{ id: "text-to-image", label: "텍스트→이미지", icon: "🎨" },
	{ id: "html-to-image", label: "HTML→이미지", icon: "📄" },
	{ id: "search", label: "웹 검색", icon: "🔎" },
	{ id: "chess", label: "체스 도우미", icon: "♟️" },
];

export default function ToolsPanel() {
	const [tool, setTool] = useState<ToolId>("remove-bg");

	return (
		<div className="tool-page-body glass-panel">
			<div className="platform-tabs">
				{TOOLS.map((t) => (
					<button
						key={t.id}
						type="button"
						className={`platform-tab ${tool === t.id ? "platform-tab--active" : ""}`}
						onClick={() => setTool(t.id)}
					>
						<span>{t.icon}</span> {t.label}
					</button>
				))}
			</div>

			{tool === "remove-bg" && (
				<ImageJobTool
					description="이미지 URL을 입력하면 배경을 투명하게 제거해드려요."
					endpoint="/api/tools/image/remove-background"
					fields={[{ name: "imageUrl", label: "이미지 URL", type: "url", placeholder: "https://..." }]}
					buildPayload={(v) => ({ imageUrl: v.imageUrl })}
					submitLabel="배경 제거"
				/>
			)}

			{tool === "upscale" && (
				<ImageJobTool
					description="이미지 URL을 입력하면 화질을 개선하며 확대해드려요."
					endpoint="/api/tools/image/upscale"
					fields={[
						{ name: "imageUrl", label: "이미지 URL", type: "url", placeholder: "https://..." },
						{ name: "scale", label: "배율", type: "number", defaultValue: "2" },
					]}
					buildPayload={(v) => ({ imageUrl: v.imageUrl, scale: Number(v.scale) || 2 })}
					submitLabel="업스케일"
				/>
			)}

			{tool === "text-to-image" && (
				<ImageJobTool
					description="원하는 이미지를 문장으로 설명하면 AI가 그려드려요."
					endpoint="/api/tools/image/text-to-image"
					fields={[
						{ name: "prompt", label: "프롬프트", type: "text", placeholder: "눈 내리는 숲 속의 여우" },
						{ name: "size", label: "비율", type: "text", defaultValue: "1:1", placeholder: "1:1" },
					]}
					buildPayload={(v) => ({ prompt: v.prompt, size: v.size || "1:1" })}
					submitLabel="이미지 생성"
				/>
			)}

			{tool === "html-to-image" && (
				<ImageJobTool
					description="웹페이지 URL을 입력하면 스크린샷 이미지로 변환해드려요."
					endpoint="/api/tools/image/html-to-image"
					fields={[
						{ name: "url", label: "웹페이지 URL", type: "url", placeholder: "https://example.com" },
						{ name: "viewWidth", label: "뷰포트 너비(px)", type: "number", defaultValue: "1920" },
					]}
					buildPayload={(v) => ({ url: v.url, viewWidth: Number(v.viewWidth) || 1920 })}
					submitLabel="변환"
				/>
			)}

			{tool === "search" && <WebSearchTool />}
			{tool === "chess" && <ChessTool />}
		</div>
	);
}
