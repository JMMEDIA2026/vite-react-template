import { useCallback, useEffect, useState } from "react";
import type { Conversation } from "../types";

export function useConversations() {
	const [conversations, setConversations] = useState<Conversation[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	const refresh = useCallback(async () => {
		try {
			const res = await fetch("/api/conversations");
			if (!res.ok) throw new Error("failed");
			const data = (await res.json()) as { conversations: Conversation[] };
			setConversations(data.conversations);
		} catch {
			// 무시: 목록이 비어있는 상태로 유지
		} finally {
			setIsLoading(false);
		}
	}, []);

	useEffect(() => {
		refresh();
	}, [refresh]);

	const createConversation = useCallback(async (modelId: string): Promise<Conversation> => {
		const res = await fetch("/api/conversations", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ modelId }),
		});
		const data = (await res.json()) as { conversation: Conversation };
		setConversations((prev) => [data.conversation, ...prev]);
		return data.conversation;
	}, []);

	const renameConversation = useCallback(async (id: string, title: string) => {
		setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
		await fetch(`/api/conversations/${id}`, {
			method: "PATCH",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ title }),
		});
	}, []);

	const deleteConversation = useCallback(async (id: string) => {
		setConversations((prev) => prev.filter((c) => c.id !== id));
		await fetch(`/api/conversations/${id}`, { method: "DELETE" });
	}, []);

	const touchConversation = useCallback((id: string) => {
		setConversations((prev) => {
			const target = prev.find((c) => c.id === id);
			if (!target) return prev;
			return [{ ...target, updatedAt: Date.now() }, ...prev.filter((c) => c.id !== id)];
		});
	}, []);

	// 서버가 첫 메시지로 자동 갱신한 제목을 네트워크 요청 없이 로컬 목록에도 즉시 반영합니다.
	const setConversationTitleLocal = useCallback((id: string, title: string) => {
		setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
	}, []);

	return {
		conversations,
		isLoading,
		refresh,
		createConversation,
		renameConversation,
		deleteConversation,
		touchConversation,
		setConversationTitleLocal,
	};
}
