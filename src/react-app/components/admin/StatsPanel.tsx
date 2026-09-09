import { useEffect, useState } from "react";
import type { AdminStats } from "../../types";
import { getModelTheme } from "../../lib/modelThemes";

export default function StatsPanel() {
	const [stats, setStats] = useState<AdminStats | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const res = await fetch("/api/admin/stats");
				if (!res.ok) throw new Error("통계를 불러오지 못했습니다.");
				const data = (await res.json()) as AdminStats;
				if (!cancelled) setStats(data);
			} catch (err) {
				if (!cancelled) setError(err instanceof Error ? err.message : "통계를 불러오지 못했습니다.");
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	if (error) return <div className="auth-error">{error}</div>;

	if (!stats) {
		return (
			<div className="model-list-loading">
				<span className="loading-dot" />
				<span className="loading-dot" />
				<span className="loading-dot" />
			</div>
		);
	}

	const maxDayCount = Math.max(1, ...stats.messagesByDay.map((d) => d.count));
	const maxModelCount = Math.max(1, ...stats.modelUsage.map((m) => m.count));

	return (
		<div className="admin-panel">
			<div className="admin-panel-header">
				<h2>대시보드</h2>
				<span className="admin-panel-count">전체 서비스 현황</span>
			</div>

			<div className="stats-cards">
				<div className="stats-card">
					<span className="stats-card-value">{stats.totalUsers.toLocaleString("ko-KR")}</span>
					<span className="stats-card-label">가입자 수</span>
				</div>
				<div className="stats-card">
					<span className="stats-card-value">{stats.totalConversations.toLocaleString("ko-KR")}</span>
					<span className="stats-card-label">대화 수</span>
				</div>
				<div className="stats-card">
					<span className="stats-card-value">{stats.totalMessages.toLocaleString("ko-KR")}</span>
					<span className="stats-card-label">전체 메시지</span>
				</div>
			</div>

			<div className="stats-section">
				<h3>최근 7일 메시지량</h3>
				{stats.messagesByDay.length === 0 ? (
					<p className="stats-empty">아직 데이터가 없습니다.</p>
				) : (
					<div className="stats-bar-chart">
						{stats.messagesByDay.map((d) => (
							<div className="stats-bar-row" key={d.date}>
								<span className="stats-bar-label">{d.date.slice(5)}</span>
								<div className="stats-bar-track">
									<div className="stats-bar-fill" style={{ width: `${(d.count / maxDayCount) * 100}%` }} />
								</div>
								<span className="stats-bar-value">{d.count}</span>
							</div>
						))}
					</div>
				)}
			</div>

			<div className="stats-section">
				<h3>모델별 사용량</h3>
				{stats.modelUsage.length === 0 ? (
					<p className="stats-empty">아직 데이터가 없습니다.</p>
				) : (
					<div className="stats-bar-chart">
						{stats.modelUsage.map((m) => {
							const theme = getModelTheme(m.modelId);
							return (
								<div className="stats-bar-row" key={m.modelId}>
									<span className="stats-bar-label">{m.modelId}</span>
									<div className="stats-bar-track">
										<div
											className="stats-bar-fill"
											style={{ width: `${(m.count / maxModelCount) * 100}%`, background: theme.gradient }}
										/>
									</div>
									<span className="stats-bar-value">{m.count}</span>
								</div>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
}
