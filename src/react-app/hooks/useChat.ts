import { useCallback, useRef, useState } from "react";
import type { ChatMessage, ModelInfo, ToolCallInfo } from "../types";

interface StreamDelta {
	role?: string;
	content?: string;
	reasoning_content?: string;
}

interface StreamChunk {
	model?: string;
	choices?: { delta?: StreamDelta; finish_reason?: string | null }[];
}

interface AgentEvent {
	type: "text" | "tools_done" | "done" | "error";
	content?: string;
	model?: string;
	error?: string;
	tools?: { id: string; name: string; args: unknown }[];
}

interface StoredMessage {
	id: string;
	role: "user" | "assistant";
	content: string;
	reasoning: string | null;
	modelId: string | null;
	createdAt: number;
}

function splitSSEBuffer(buffer: string): { events: string[]; rest: string } {
	const parts = buffer.split("\n\n");
	const rest = parts.pop() ?? "";
	return { events: parts, rest };
}

function splitNDJSONBuffer(buffer: string): { lines: string[]; rest: string } {
	const parts = buffer.split("\n");
	const rest = parts.pop() ?? "";
	return { lines: parts, rest };
}

function createId(): string {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function persistMessage(
	conversationId: string,
	payload: { role: "user" | "assistant"; content: string; reasoning?: string; modelId?: string },
) {
	fetch(`/api/conversations/${conversationId}/messages`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	}).catch(() => {
		// 저장 실패는 조용히 무시 (화면에는 이미 표시된 상태 유지)
	});
}

export function useChat() {
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [isStreaming, setIsStreaming] = useState(false);
	const abortRef = useRef<AbortController | null>(null);

	const stop = useCallback(() => {
		abortRef.current?.abort();
	}, []);

	const clear = useCallback(() => {
		abortRef.current?.abort();
		setMessages([]);
	}, []);

	const loadMessages = useCallback(async (conversationId: string) => {
		abortRef.current?.abort();
		try {
			const res = await fetch(`/api/conversations/${conversationId}`);
			if (!res.ok) {
				setMessages([]);
				return;
			}
			const data = (await res.json()) as { messages: StoredMessage[] };
			setMessages(
				data.messages.map((m) => ({
					id: m.id,
					role: m.role,
					content: m.content,
					reasoning: m.reasoning ?? undefined,
					modelId: m.modelId ?? undefined,
					createdAt: m.createdAt,
				})),
			);
		} catch {
			setMessages([]);
		}
	}, []);

	const sendMessage = useCallback(
		async (text: string, model: ModelInfo, conversationId: string, agentMode = false) => {
			const trimmed = text.trim();
			if (!trimmed || isStreaming) return;

			const userMessage: ChatMessage = {
				id: createId(),
				role: "user",
				content: trimmed,
				createdAt: Date.now(),
			};
			const assistantId = createId();
			const assistantMessage: ChatMessage = {
				id: assistantId,
				role: "assistant",
				content: "",
				reasoning: "",
				modelId: model.id,
				modelLabel: model.label ?? model.id,
				createdAt: Date.now(),
				pending: true,
			};

			let history: ChatMessage[] = [];
			setMessages((prev) => {
				history = [...prev, userMessage];
				return [...history, assistantMessage];
			});

			persistMessage(conversationId, { role: "user", content: trimmed });

			setIsStreaming(true);
			const controller = new AbortController();
			abortRef.current = controller;

			let finalContent = "";
			let finalReasoning = "";
			let resolvedModelId = model.id;

			try {
				const res = await fetch(agentMode ? "/api/chat/agent" : "/api/chat", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						model: model.id,
						stream: true,
						messages: history.map((m) => ({ role: m.role, content: m.content })),
					}),
					signal: controller.signal,
				});

				if (!res.ok || !res.body) {
					throw new Error(`요청 실패 (HTTP ${res.status})`);
				}

				const reader = res.body.getReader();
				const decoder = new TextDecoder();
				let buffer = "";

				if (agentMode) {
					while (true) {
						const { done, value } = await reader.read();
						if (done) break;
						buffer += decoder.decode(value, { stream: true });

						const { lines, rest } = splitNDJSONBuffer(buffer);
						buffer = rest;

						for (const rawLine of lines) {
							const line = rawLine.trim();
							if (!line) continue;

							let evt: AgentEvent;
							try {
								evt = JSON.parse(line);
							} catch {
								continue;
							}

							if (evt.type === "error") {
								throw new Error(evt.error ?? "에이전트 응답을 가져오지 못했습니다.");
							}

							if (evt.type === "tools_done" && Array.isArray(evt.tools)) {
								const newCalls: ToolCallInfo[] = evt.tools.map((t) => ({ id: t.id, name: t.name, args: t.args }));
								setMessages((prev) =>
									prev.map((m) =>
										m.id === assistantId ? { ...m, toolCalls: [...(m.toolCalls ?? []), ...newCalls] } : m,
									),
								);
								continue;
							}

							if (evt.type === "text") {
								finalContent += evt.content ?? "";
								setMessages((prev) =>
									prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + (evt.content ?? "") } : m)),
								);
								continue;
							}

							if (evt.type === "done") {
								if (evt.model) resolvedModelId = evt.model;
							}
						}
					}
				} else {
					while (true) {
						const { done, value } = await reader.read();
						if (done) break;
						buffer += decoder.decode(value, { stream: true });

						const { events, rest } = splitSSEBuffer(buffer);
						buffer = rest;

						for (const rawEvent of events) {
							const line = rawEvent.trim();
							if (!line.startsWith("data:")) continue;
							const payload = line.slice(5).trim();
							if (!payload || payload === "[DONE]") continue;

							let chunk: StreamChunk;
							try {
								chunk = JSON.parse(payload);
							} catch {
								continue;
							}

							if (chunk.model) resolvedModelId = chunk.model;
							const delta = chunk.choices?.[0]?.delta;
							if (!delta) continue;

							finalContent += delta.content ?? "";
							finalReasoning += delta.reasoning_content ?? "";

							setMessages((prev) =>
								prev.map((m) =>
									m.id === assistantId
										? {
												...m,
												content: m.content + (delta.content ?? ""),
												reasoning: (m.reasoning ?? "") + (delta.reasoning_content ?? ""),
												modelId: resolvedModelId,
											}
										: m,
								),
							);
						}
					}
				}

				setMessages((prev) =>
					prev.map((m) => (m.id === assistantId ? { ...m, pending: false, modelId: resolvedModelId } : m)),
				);

				if (finalContent) {
					persistMessage(conversationId, {
						role: "assistant",
						content: finalContent,
						reasoning: finalReasoning || undefined,
						modelId: resolvedModelId,
					});
				}
			} catch (err) {
				const aborted = err instanceof DOMException && err.name === "AbortError";
				setMessages((prev) =>
					prev.map((m) => {
						if (m.id !== assistantId) return m;
						if (aborted && m.content) return { ...m, pending: false };
						return {
							...m,
							pending: false,
							error: true,
							content: m.content || "응답을 가져오지 못했습니다. 잠시 후 다시 시도해주세요.",
						};
					}),
				);
				if (aborted && finalContent) {
					persistMessage(conversationId, {
						role: "assistant",
						content: finalContent,
						reasoning: finalReasoning || undefined,
						modelId: resolvedModelId,
					});
				}
			} finally {
				setIsStreaming(false);
				abortRef.current = null;
			}
		},
		[isStreaming],
	);

	return { messages, isStreaming, sendMessage, stop, clear, loadMessages, setMessages };
}
