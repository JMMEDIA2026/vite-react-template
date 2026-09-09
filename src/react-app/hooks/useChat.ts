import { useCallback, useRef, useState } from "react";
import type { ChatMessage, ModelInfo } from "../types";

interface StreamDelta {
	role?: string;
	content?: string;
	reasoning_content?: string;
}

interface StreamChunk {
	model?: string;
	choices?: { delta?: StreamDelta; finish_reason?: string | null }[];
}

function splitSSEBuffer(buffer: string): { events: string[]; rest: string } {
	const parts = buffer.split("\n\n");
	const rest = parts.pop() ?? "";
	return { events: parts, rest };
}

function createId(): string {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

	const sendMessage = useCallback(
		async (text: string, model: ModelInfo) => {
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

			setIsStreaming(true);
			const controller = new AbortController();
			abortRef.current = controller;

			try {
				const res = await fetch("/api/chat", {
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
				let resolvedModelId = model.id;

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

				setMessages((prev) =>
					prev.map((m) => (m.id === assistantId ? { ...m, pending: false, modelId: resolvedModelId } : m)),
				);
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
			} finally {
				setIsStreaming(false);
				abortRef.current = null;
			}
		},
		[isStreaming],
	);

	return { messages, isStreaming, sendMessage, stop, clear };
}
