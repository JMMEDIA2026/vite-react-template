async function consumeEventStream(response: Response, onEvent: (data: Record<string, unknown>) => void): Promise<void> {
	if (!response.body) throw new Error("스트림 응답이 없습니다.");
	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = "";

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		buffer += decoder.decode(value, { stream: true });

		const parts = buffer.split("\n\n");
		buffer = parts.pop() ?? "";

		for (const part of parts) {
			const dataLine = part.split("\n").find((line) => line.startsWith("data:"));
			if (!dataLine) continue;
			const payload = dataLine.slice(5).trim();
			if (!payload || payload === "[DONE]") continue;
			try {
				onEvent(JSON.parse(payload));
			} catch {
				// 무시: 파싱 불가능한 라인
			}
		}
	}
}

/**
 * 진행 상황(progress) 이벤트를 스트리밍으로 받다가, 최상위에 boolean success 필드가
 * 있는 이벤트를 최종 결과로 간주하는 공용 도구 작업 실행기입니다.
 */
export async function runToolJob(
	path: string,
	body: Record<string, unknown>,
	onProgress?: (message: string) => void,
): Promise<Record<string, unknown>> {
	const res = await fetch(path, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

	if (!res.ok && res.headers.get("content-type")?.includes("application/json")) {
		const data = (await res.json().catch(() => null)) as { error?: string } | null;
		throw new Error(data?.error ?? `요청 실패 (HTTP ${res.status})`);
	}
	if (!res.ok) throw new Error(`요청 실패 (HTTP ${res.status})`);

	let finalEvent: Record<string, unknown> | null = null;
	await consumeEventStream(res, (evt) => {
		if (typeof evt.success === "boolean") {
			finalEvent = evt;
		} else {
			const message =
				(typeof evt.message === "string" && evt.message) ||
				(typeof evt.status === "string" && evt.status) ||
				(typeof evt.event === "string" && evt.event) ||
				"처리 중...";
			onProgress?.(message);
		}
	});

	if (!finalEvent) throw new Error("응답을 받지 못했습니다.");
	if ((finalEvent as { success: boolean }).success === false) {
		throw new Error((finalEvent as { error?: string }).error ?? "처리에 실패했습니다.");
	}
	return finalEvent;
}
