import { useCallback, useEffect, useMemo, useState } from "react";
import type { ModelOverride } from "../../types";
import { getModelTheme } from "../../lib/modelThemes";
import ModelBadge from "../ModelBadge";

interface UpstreamDefault {
	id: string;
	label: string;
	desc: string;
	chainable?: boolean;
}

interface RowDraft {
	label: string;
	description: string;
	icon: string;
	gradientFrom: string;
	gradientTo: string;
	enabled: boolean;
	sortOrder: number;
	hasOverride: boolean;
}

function buildDraft(id: string, upstream: UpstreamDefault | undefined, override: ModelOverride | undefined): RowDraft {
	const theme = getModelTheme(id);
	const [defaultFrom, defaultTo] = theme.gradient.match(/#[0-9a-fA-F]{3,8}/g) ?? [theme.accent, theme.accent];
	return {
		label: override?.label ?? upstream?.label ?? id,
		description: override?.description ?? upstream?.desc ?? "",
		icon: override?.icon ?? theme.icon,
		gradientFrom: override?.gradient_from ?? defaultFrom,
		gradientTo: override?.gradient_to ?? defaultTo,
		enabled: override ? override.enabled !== 0 : true,
		sortOrder: override?.sort_order ?? 0,
		hasOverride: Boolean(override),
	};
}

export default function ModelsPanel() {
	const [upstreamDefaults, setUpstreamDefaults] = useState<UpstreamDefault[]>([]);
	const [overrides, setOverrides] = useState<ModelOverride[]>([]);
	const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [savingId, setSavingId] = useState<string | null>(null);
	const [newId, setNewId] = useState("");

	const load = useCallback(async () => {
		setIsLoading(true);
		setError(null);
		try {
			const res = await fetch("/api/admin/models");
			if (!res.ok) throw new Error("모델 목록을 불러오지 못했습니다.");
			const data = (await res.json()) as { overrides: ModelOverride[]; upstreamDefaults: UpstreamDefault[] };
			setUpstreamDefaults(data.upstreamDefaults);
			setOverrides(data.overrides);

			const overrideMap = new Map(data.overrides.map((o) => [o.id, o]));
			const ids = new Set<string>([...data.upstreamDefaults.map((m) => m.id), ...data.overrides.map((o) => o.id)]);
			const nextDrafts: Record<string, RowDraft> = {};
			ids.forEach((id) => {
				nextDrafts[id] = buildDraft(
					id,
					data.upstreamDefaults.find((m) => m.id === id),
					overrideMap.get(id),
				);
			});
			setDrafts(nextDrafts);
		} catch (err) {
			setError(err instanceof Error ? err.message : "모델 목록을 불러오지 못했습니다.");
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const rowIds = useMemo(() => {
		const ids = new Set<string>([...upstreamDefaults.map((m) => m.id), ...overrides.map((o) => o.id)]);
		return Array.from(ids);
	}, [upstreamDefaults, overrides]);

	const updateDraft = (id: string, patch: Partial<RowDraft>) => {
		setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
	};

	const handleSave = async (id: string) => {
		const draft = drafts[id];
		if (!draft) return;
		setSavingId(id);
		setError(null);
		try {
			const res = await fetch(`/api/admin/models/${encodeURIComponent(id)}`, {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					label: draft.label,
					description: draft.description,
					icon: draft.icon,
					gradientFrom: draft.gradientFrom,
					gradientTo: draft.gradientTo,
					enabled: draft.enabled,
					sortOrder: draft.sortOrder,
				}),
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "저장에 실패했습니다.");
			await load();
		} catch (err) {
			setError(err instanceof Error ? err.message : "저장에 실패했습니다.");
		} finally {
			setSavingId(null);
		}
	};

	const handleResetOverride = async (id: string) => {
		setSavingId(id);
		setError(null);
		try {
			const res = await fetch(`/api/admin/models/${encodeURIComponent(id)}`, { method: "DELETE" });
			if (!res.ok) throw new Error("초기화에 실패했습니다.");
			await load();
		} catch (err) {
			setError(err instanceof Error ? err.message : "초기화에 실패했습니다.");
		} finally {
			setSavingId(null);
		}
	};

	const handleAddNew = () => {
		const id = newId.trim();
		if (!id) return;
		if (drafts[id]) {
			setError("이미 존재하는 모델 ID입니다.");
			return;
		}
		setDrafts((prev) => ({ ...prev, [id]: buildDraft(id, undefined, undefined) }));
		setNewId("");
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

	const allIds = Array.from(new Set([...rowIds, ...Object.keys(drafts)]));

	return (
		<div className="admin-panel">
			<div className="admin-panel-header">
				<h2>AI 모델 관리</h2>
				<span className="admin-panel-count">채팅 화면에 노출되는 모델 표시를 편집합니다</span>
			</div>

			{error && <div className="auth-error">{error}</div>}

			<div className="model-add-row">
				<input
					type="text"
					placeholder="새 모델 ID (업스트림에 실제로 존재하는 id)"
					value={newId}
					onChange={(e) => setNewId(e.target.value)}
				/>
				<button type="button" className="table-action-button" onClick={handleAddNew}>
					＋ 추가
				</button>
			</div>

			<div className="model-edit-list">
				{allIds.map((id) => {
					const draft = drafts[id];
					if (!draft) return null;
					const isUpstream = upstreamDefaults.some((m) => m.id === id);
					return (
						<div key={id} className="model-edit-card">
							<div className="model-edit-card-header">
								<ModelBadge modelId={id} />
								<div className="model-edit-card-title">
									<span className="model-edit-id">{id}</span>
									{!isUpstream && <span className="model-edit-custom-tag">커스텀</span>}
								</div>
								<label className="model-edit-enabled">
									<input
										type="checkbox"
										checked={draft.enabled}
										onChange={(e) => updateDraft(id, { enabled: e.target.checked })}
									/>
									노출
								</label>
							</div>

							<div className="model-edit-grid">
								<label className="form-field">
									<span>표시 이름</span>
									<input
										type="text"
										value={draft.label}
										onChange={(e) => updateDraft(id, { label: e.target.value })}
									/>
								</label>
								<label className="form-field">
									<span>설명</span>
									<input
										type="text"
										value={draft.description}
										onChange={(e) => updateDraft(id, { description: e.target.value })}
									/>
								</label>
								<label className="form-field">
									<span>아이콘 문자</span>
									<input
										type="text"
										maxLength={2}
										value={draft.icon}
										onChange={(e) => updateDraft(id, { icon: e.target.value })}
									/>
								</label>
								<label className="form-field">
									<span>정렬 순서</span>
									<input
										type="number"
										value={draft.sortOrder}
										onChange={(e) => updateDraft(id, { sortOrder: Number(e.target.value) })}
									/>
								</label>
								<label className="form-field">
									<span>색상 (시작)</span>
									<input
										type="color"
										value={draft.gradientFrom}
										onChange={(e) => updateDraft(id, { gradientFrom: e.target.value })}
									/>
								</label>
								<label className="form-field">
									<span>색상 (끝)</span>
									<input
										type="color"
										value={draft.gradientTo}
										onChange={(e) => updateDraft(id, { gradientTo: e.target.value })}
									/>
								</label>
							</div>

							<div className="model-edit-actions">
								<button
									type="button"
									className="table-action-button"
									disabled={savingId === id}
									onClick={() => handleSave(id)}
								>
									{savingId === id ? "저장 중..." : "저장"}
								</button>
								{draft.hasOverride && (
									<button
										type="button"
										className="table-action-button table-action-button--danger"
										disabled={savingId === id}
										onClick={() => handleResetOverride(id)}
									>
										기본값으로 초기화
									</button>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
