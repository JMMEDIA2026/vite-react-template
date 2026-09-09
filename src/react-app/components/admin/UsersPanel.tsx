import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import type { User } from "../../types";

export default function UsersPanel() {
	const { user: currentUser } = useAuth();
	const [users, setUsers] = useState<User[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [busyId, setBusyId] = useState<string | null>(null);

	const load = useCallback(async () => {
		setIsLoading(true);
		setError(null);
		try {
			const res = await fetch("/api/admin/users");
			if (!res.ok) throw new Error("사용자 목록을 불러오지 못했습니다.");
			const data = (await res.json()) as { users: User[] };
			setUsers(data.users);
		} catch (err) {
			setError(err instanceof Error ? err.message : "사용자 목록을 불러오지 못했습니다.");
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const handleToggleRole = async (target: User) => {
		const nextRole = target.role === "admin" ? "user" : "admin";
		setBusyId(target.id);
		try {
			const res = await fetch(`/api/admin/users/${target.id}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ role: nextRole }),
			});
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "권한 변경에 실패했습니다.");
			setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, role: nextRole } : u)));
		} catch (err) {
			setError(err instanceof Error ? err.message : "권한 변경에 실패했습니다.");
		} finally {
			setBusyId(null);
		}
	};

	const handleDelete = async (target: User) => {
		if (!window.confirm(`'${target.username}' 계정을 삭제할까요? 이 작업은 되돌릴 수 없습니다.`)) return;
		setBusyId(target.id);
		try {
			const res = await fetch(`/api/admin/users/${target.id}`, { method: "DELETE" });
			if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "삭제에 실패했습니다.");
			setUsers((prev) => prev.filter((u) => u.id !== target.id));
		} catch (err) {
			setError(err instanceof Error ? err.message : "삭제에 실패했습니다.");
		} finally {
			setBusyId(null);
		}
	};

	return (
		<div className="admin-panel">
			<div className="admin-panel-header">
				<h2>사용자 관리</h2>
				<span className="admin-panel-count">총 {users.length}명</span>
			</div>

			{error && <div className="auth-error">{error}</div>}

			{isLoading ? (
				<div className="model-list-loading">
					<span className="loading-dot" />
					<span className="loading-dot" />
					<span className="loading-dot" />
				</div>
			) : (
				<div className="admin-table-wrap">
					<table className="admin-table">
						<thead>
							<tr>
								<th>아이디</th>
								<th>역할</th>
								<th>가입일</th>
								<th aria-label="작업" />
							</tr>
						</thead>
						<tbody>
							{users.map((u) => (
								<tr key={u.id}>
									<td>{u.username}</td>
									<td>
										<span className={`role-badge ${u.role === "admin" ? "role-badge--admin" : ""}`}>
											{u.role === "admin" ? "관리자" : "일반 회원"}
										</span>
									</td>
									<td>{new Date(u.createdAt).toLocaleDateString("ko-KR")}</td>
									<td className="admin-table-actions">
										<button
											type="button"
											className="table-action-button"
											disabled={busyId === u.id || u.id === currentUser?.id}
											onClick={() => handleToggleRole(u)}
										>
											{u.role === "admin" ? "일반으로 변경" : "관리자로 변경"}
										</button>
										<button
											type="button"
											className="table-action-button table-action-button--danger"
											disabled={busyId === u.id || u.id === currentUser?.id}
											onClick={() => handleDelete(u)}
										>
											삭제
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
