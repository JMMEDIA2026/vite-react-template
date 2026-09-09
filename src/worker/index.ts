import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>();

const UPSTREAM_BASE = "https://api.jmweb.website/api";

const FALLBACK_MODELS = {
	object: "list",
	data: [
		{
			id: "auto",
			object: "model",
			created: 1704067200,
			owned_by: "auto-web",
			thinking: false,
			label: "Auto",
			desc: "가장 적합한 모델을 자동으로 선택합니다",
			chainable: false,
		},
		{
			id: "gemini-lite",
			object: "model",
			created: 1704067200,
			owned_by: "gemini-web",
			thinking: false,
			label: "Gemini Flash-Lite",
			desc: "빠르고 가벼운 Google 모델",
			chainable: true,
		},
		{
			id: "gemini-share",
			object: "model",
			created: 1704067200,
			owned_by: "gemini-share",
			thinking: false,
			label: "Gemini Share",
			desc: "Gemini 기반 공유 모델",
			chainable: true,
		},
		{
			id: "easemate",
			object: "model",
			created: 1704067200,
			owned_by: "easemate-web",
			thinking: false,
			label: "EaseMate AI",
			desc: "대체 AI 모델",
			chainable: true,
		},
		{
			id: "puru",
			object: "model",
			created: 1704067200,
			owned_by: "puru-openai",
			thinking: false,
			label: "Puru",
			desc: "무료로 제공되는 OpenAI 호환 모델",
			chainable: true,
		},
	],
	default: "auto",
};

// 업스트림 모델 목록을 가져오되 실패 시 안전한 기본값으로 대체합니다.
app.get("/api/models", async (c) => {
	try {
		const upstream = await fetch(`${UPSTREAM_BASE}/models`, {
			headers: { Accept: "application/json" },
		});
		if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
		const data = await upstream.json();
		return c.json(data);
	} catch {
		return c.json(FALLBACK_MODELS);
	}
});

// 채팅 완성 요청을 그대로 중계합니다 (스트리밍 응답 포함).
app.post("/api/chat", async (c) => {
	const body = await c.req.json().catch(() => null);
	if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
		return c.json({ error: "messages 배열이 필요합니다." }, 400);
	}

	let upstream: Response;
	try {
		upstream = await fetch(`${UPSTREAM_BASE}/chat/completions`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Accept: "*/*" },
			body: JSON.stringify(body),
		});
	} catch {
		return c.json({ error: "AI 서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요." }, 502);
	}

	const isStream = Boolean(body.stream);
	const headers = new Headers();
	headers.set(
		"Content-Type",
		upstream.headers.get("content-type") ?? (isStream ? "text/event-stream" : "application/json"),
	);
	if (isStream) {
		headers.set("Cache-Control", "no-cache");
		headers.set("Connection", "keep-alive");
	}

	return new Response(upstream.body, {
		status: upstream.status,
		headers,
	});
});

export default app;
