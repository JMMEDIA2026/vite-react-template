import { useState } from "react";
import type { FormEvent } from "react";

interface MaiaResult {
	top_move: string;
	move_delay: number;
	inference_time: number | null;
}

export default function ChessTool() {
	const [pgn, setPgn] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [result, setResult] = useState<MaiaResult | null>(null);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		const trimmed = pgn.trim();
		if (!trimmed || isLoading) return;
		setIsLoading(true);
		setError(null);
		setResult(null);
		try {
			const res = await fetch(`/api/tools/chess?pgn=${encodeURIComponent(trimmed)}`);
			const data = (await res.json()) as MaiaResult & { success?: boolean; error?: string };
			if (!res.ok || data.success === false) throw new Error(data.error ?? "다음 수를 가져오지 못했습니다.");
			setResult(data);
		} catch (err) {
			setError(err instanceof Error ? err.message : "다음 수를 가져오지 못했습니다.");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<form className="tool-job-form" onSubmit={handleSubmit}>
			<p className="tool-job-description">
				기보(PGN)를 입력하면 Maia 엔진이 다음에 둘 만한 수를 추천해드려요. 예: <code className="inline-code">1. e4 e6 2. Nf3</code>
			</p>

			<label className="form-field">
				<span>기보 (PGN)</span>
				<input
					type="text"
					value={pgn}
					onChange={(e) => setPgn(e.target.value)}
					placeholder="1. e4 e6 2. Nf3"
					required
				/>
			</label>

			<button type="submit" className="auth-submit" disabled={isLoading}>
				{isLoading ? "분석 중..." : "다음 수 추천받기"}
			</button>

			{error && <div className="auth-error">{error}</div>}

			{result && (
				<div className="chess-result">
					<span className="chess-result-label">추천 수</span>
					<span className="chess-result-move">{result.top_move}</span>
				</div>
			)}
		</form>
	);
}
