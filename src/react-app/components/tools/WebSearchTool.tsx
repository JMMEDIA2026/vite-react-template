import { useState } from "react";
import type { FormEvent } from "react";

interface SearchResultItem {
	title: string;
	url: string;
	snippet: string;
}

export default function WebSearchTool() {
	const [query, setQuery] = useState("");
	const [engine, setEngine] = useState<"duckduckgo" | "yahoo">("duckduckgo");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [results, setResults] = useState<SearchResultItem[]>([]);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		const trimmed = query.trim();
		if (!trimmed || isLoading) return;
		setIsLoading(true);
		setError(null);
		setResults([]);
		try {
			const qs = new URLSearchParams({ q: trimmed, engine });
			const res = await fetch(`/api/tools/search?${qs.toString()}`);
			const data = (await res.json()) as { success?: boolean; error?: string; results?: SearchResultItem[] };
			if (!res.ok || data.success === false) throw new Error(data.error ?? "검색에 실패했습니다.");
			setResults(data.results ?? []);
		} catch (err) {
			setError(err instanceof Error ? err.message : "검색에 실패했습니다.");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<form className="tool-job-form" onSubmit={handleSubmit}>
			<p className="tool-job-description">웹에서 검색어를 찾아 결과 목록을 보여드려요.</p>

			<div className="tool-inline-form">
				<input
					type="text"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="검색어를 입력하세요"
				/>
				<select className="tool-select" value={engine} onChange={(e) => setEngine(e.target.value as "duckduckgo" | "yahoo")}>
					<option value="duckduckgo">Bing</option>
					<option value="yahoo">Yahoo</option>
				</select>
				<button type="submit" className="auth-submit" disabled={isLoading || !query.trim()}>
					{isLoading ? "검색 중..." : "검색"}
				</button>
			</div>

			{error && <div className="auth-error">{error}</div>}

			{results.length > 0 && (
				<ul className="search-result-list">
					{results.map((item, index) => (
						<li key={index} className="search-result-item">
							<a href={item.url} target="_blank" rel="noreferrer" className="search-result-title">
								{item.title}
							</a>
							<p className="search-result-url">{item.url}</p>
							<p className="search-result-snippet">{item.snippet}</p>
						</li>
					))}
				</ul>
			)}
		</form>
	);
}
