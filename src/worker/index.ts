import { Hono } from "hono";
import type { AppEnv } from "./auth";
import { loadUser, requireAuth, requireAdmin, setSessionCookie, clearSessionCookie, SESSION_COOKIE } from "./auth";
import { getCookie } from "hono/cookie";
import { hashPassword, verifyPassword } from "./crypto";
import {
	getUserByUsername,
	createUser,
	createSession,
	deleteSession,
	listUsers,
	updateUserRole,
	deleteUser,
	listModelOverrides,
	upsertModelOverride,
	deleteModelOverride,
	createConversation,
	listConversations,
	getConversation,
	listMessages,
	renameConversation,
	deleteConversation,
	addMessage,
	getSiteSettings,
	updateSiteSettings,
	getAdminStats,
} from "./db";

const app = new Hono<AppEnv>();

const UPSTREAM_BASE = "https://api.jmweb.website/api";
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

const FALLBACK_MODELS = [
	{
		id: "auto",
		label: "Auto",
		desc: "가장 적합한 모델을 자동으로 선택합니다",
		chainable: false,
	},
	{
		id: "gemini-lite",
		label: "Gemini Flash-Lite",
		desc: "빠르고 가벼운 Google 모델",
		chainable: true,
	},
	{
		id: "gemini-share",
		label: "Gemini Share",
		desc: "Gemini 기반 공유 모델",
		chainable: true,
	},
	{
		id: "easemate",
		label: "EaseMate AI",
		desc: "대체 AI 모델",
		chainable: true,
	},
	{
		id: "puru",
		label: "Puru",
		desc: "무료로 제공되는 OpenAI 호환 모델",
		chainable: true,
	},
];

app.use("*", loadUser);

// ---------- 인증 ----------

app.post("/api/auth/signup", async (c) => {
	const body = await c.req.json().catch(() => null);
	const username = typeof body?.username === "string" ? body.username.trim() : "";
	const password = typeof body?.password === "string" ? body.password : "";

	if (!USERNAME_PATTERN.test(username)) {
		return c.json({ error: "아이디는 영문/숫자/밑줄 3~20자여야 합니다." }, 400);
	}
	if (password.length < 6) {
		return c.json({ error: "비밀번호는 최소 6자 이상이어야 합니다." }, 400);
	}

	const existing = await getUserByUsername(c.env.DB, username);
	if (existing) {
		return c.json({ error: "이미 사용 중인 아이디입니다." }, 409);
	}

	const passwordHash = await hashPassword(password);
	const user = await createUser(c.env.DB, { username, passwordHash });
	const session = await createSession(c.env.DB, user.id);
	setSessionCookie(c, session.token, session.expiresAt);

	return c.json({ user });
});

app.post("/api/auth/login", async (c) => {
	const body = await c.req.json().catch(() => null);
	const username = typeof body?.username === "string" ? body.username.trim() : "";
	const password = typeof body?.password === "string" ? body.password : "";

	const row = await getUserByUsername(c.env.DB, username);
	if (!row || !(await verifyPassword(password, row.password_hash))) {
		return c.json({ error: "아이디 또는 비밀번호가 올바르지 않습니다." }, 401);
	}

	const session = await createSession(c.env.DB, row.id);
	setSessionCookie(c, session.token, session.expiresAt);

	return c.json({ user: { id: row.id, username: row.username, role: row.role, createdAt: row.created_at } });
});

app.post("/api/auth/logout", async (c) => {
	const token = getCookie(c, SESSION_COOKIE);
	if (token) await deleteSession(c.env.DB, token);
	clearSessionCookie(c);
	return c.json({ ok: true });
});

app.get("/api/auth/me", async (c) => {
	return c.json({ user: c.get("user") });
});

// ---------- 관리자: 사용자 관리 ----------

app.get("/api/admin/users", requireAdmin, async (c) => {
	const users = await listUsers(c.env.DB);
	return c.json({ users });
});

app.patch("/api/admin/users/:id", requireAdmin, async (c) => {
	const id = c.req.param("id");
	const body = await c.req.json().catch(() => null);
	const role = body?.role;
	if (role !== "user" && role !== "admin") {
		return c.json({ error: "role은 'user' 또는 'admin'이어야 합니다." }, 400);
	}
	const currentUser = c.get("user")!;
	if (currentUser.id === id && role !== "admin") {
		return c.json({ error: "본인의 관리자 권한은 해제할 수 없습니다." }, 400);
	}
	await updateUserRole(c.env.DB, id, role);
	return c.json({ ok: true });
});

app.delete("/api/admin/users/:id", requireAdmin, async (c) => {
	const id = c.req.param("id");
	const currentUser = c.get("user")!;
	if (currentUser.id === id) {
		return c.json({ error: "본인 계정은 삭제할 수 없습니다." }, 400);
	}
	await deleteUser(c.env.DB, id);
	return c.json({ ok: true });
});

// ---------- 관리자: 모델 관리 ----------

app.get("/api/admin/models", requireAdmin, async (c) => {
	const overrides = await listModelOverrides(c.env.DB);
	return c.json({ overrides, upstreamDefaults: FALLBACK_MODELS });
});

app.put("/api/admin/models/:id", requireAdmin, async (c) => {
	const id = c.req.param("id");
	const body = await c.req.json().catch(() => null);
	if (!body) return c.json({ error: "잘못된 요청입니다." }, 400);

	await upsertModelOverride(c.env.DB, {
		id,
		label: body.label ?? null,
		description: body.description ?? null,
		icon: body.icon ?? null,
		gradientFrom: body.gradientFrom ?? null,
		gradientTo: body.gradientTo ?? null,
		enabled: body.enabled !== false,
		sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : 0,
	});
	return c.json({ ok: true });
});

app.delete("/api/admin/models/:id", requireAdmin, async (c) => {
	await deleteModelOverride(c.env.DB, c.req.param("id"));
	return c.json({ ok: true });
});

// ---------- 관리자: 대시보드 통계 ----------

app.get("/api/admin/stats", requireAdmin, async (c) => {
	const stats = await getAdminStats(c.env.DB);
	return c.json(stats);
});

// ---------- 관리자: 사이트 설정 ----------

app.put("/api/admin/settings", requireAdmin, async (c) => {
	const body = await c.req.json().catch(() => null);
	if (!body) return c.json({ error: "잘못된 요청입니다." }, 400);
	await updateSiteSettings(c.env.DB, {
		siteName: typeof body.siteName === "string" ? body.siteName : undefined,
		tagline: typeof body.tagline === "string" ? body.tagline : undefined,
		announcement: body.announcement === null ? null : typeof body.announcement === "string" ? body.announcement : undefined,
		accentColor: typeof body.accentColor === "string" ? body.accentColor : undefined,
	});
	return c.json({ ok: true });
});

// ---------- 공개: 사이트 설정 ----------

app.get("/api/settings", async (c) => {
	const settings = await getSiteSettings(c.env.DB);
	return c.json({
		siteName: settings.site_name,
		tagline: settings.site_tagline,
		announcement: settings.announcement,
		accentColor: settings.accent_color,
	});
});

// ---------- 대화 기록 ----------

app.get("/api/conversations", requireAuth, async (c) => {
	const conversations = await listConversations(c.env.DB, c.get("user")!.id);
	return c.json({
		conversations: conversations.map((row) => ({
			id: row.id,
			title: row.title,
			modelId: row.model_id,
			createdAt: row.created_at,
			updatedAt: row.updated_at,
		})),
	});
});

app.post("/api/conversations", requireAuth, async (c) => {
	const body = await c.req.json().catch(() => ({}) as Record<string, unknown>);
	const modelId = typeof body.modelId === "string" ? body.modelId : null;
	const conversation = await createConversation(c.env.DB, { userId: c.get("user")!.id, modelId });
	return c.json({
		conversation: {
			id: conversation.id,
			title: conversation.title,
			modelId: conversation.model_id,
			createdAt: conversation.created_at,
			updatedAt: conversation.updated_at,
		},
	});
});

app.get("/api/conversations/:id", requireAuth, async (c) => {
	const conversation = await getConversation(c.env.DB, c.req.param("id"), c.get("user")!.id);
	if (!conversation) return c.json({ error: "대화를 찾을 수 없습니다." }, 404);
	const messages = await listMessages(c.env.DB, conversation.id);
	return c.json({
		conversation: {
			id: conversation.id,
			title: conversation.title,
			modelId: conversation.model_id,
			createdAt: conversation.created_at,
			updatedAt: conversation.updated_at,
		},
		messages: messages.map((m) => ({
			id: m.id,
			role: m.role,
			content: m.content,
			reasoning: m.reasoning,
			modelId: m.model_id,
			createdAt: m.created_at,
		})),
	});
});

app.patch("/api/conversations/:id", requireAuth, async (c) => {
	const conversation = await getConversation(c.env.DB, c.req.param("id"), c.get("user")!.id);
	if (!conversation) return c.json({ error: "대화를 찾을 수 없습니다." }, 404);
	const body = await c.req.json().catch(() => null);
	const title = typeof body?.title === "string" ? body.title.trim() : "";
	if (!title) return c.json({ error: "제목을 입력해주세요." }, 400);
	await renameConversation(c.env.DB, conversation.id, title);
	return c.json({ ok: true });
});

app.delete("/api/conversations/:id", requireAuth, async (c) => {
	const conversation = await getConversation(c.env.DB, c.req.param("id"), c.get("user")!.id);
	if (!conversation) return c.json({ error: "대화를 찾을 수 없습니다." }, 404);
	await deleteConversation(c.env.DB, conversation.id);
	return c.json({ ok: true });
});

app.post("/api/conversations/:id/messages", requireAuth, async (c) => {
	const conversation = await getConversation(c.env.DB, c.req.param("id"), c.get("user")!.id);
	if (!conversation) return c.json({ error: "대화를 찾을 수 없습니다." }, 404);
	const body = await c.req.json().catch(() => null);
	const role = body?.role;
	const content = typeof body?.content === "string" ? body.content : "";
	if ((role !== "user" && role !== "assistant") || !content) {
		return c.json({ error: "role과 content가 필요합니다." }, 400);
	}
	const message = await addMessage(c.env.DB, {
		conversationId: conversation.id,
		role,
		content,
		reasoning: typeof body?.reasoning === "string" ? body.reasoning : null,
		modelId: typeof body?.modelId === "string" ? body.modelId : null,
	});
	return c.json({
		message: {
			id: message.id,
			role: message.role,
			content: message.content,
			reasoning: message.reasoning,
			modelId: message.model_id,
			createdAt: message.created_at,
		},
	});
});

// ---------- 공개: 모델 목록 (오버라이드 적용) ----------

app.get("/api/models", async (c) => {
	let upstreamModels = FALLBACK_MODELS;
	try {
		const upstream = await fetch(`${UPSTREAM_BASE}/models`, { headers: { Accept: "application/json" } });
		if (upstream.ok) {
			const data = (await upstream.json()) as { data?: typeof FALLBACK_MODELS };
			if (Array.isArray(data.data) && data.data.length > 0) upstreamModels = data.data;
		}
	} catch {
		// 업스트림 장애 시 폴백 목록 사용
	}

	const overrides = await listModelOverrides(c.env.DB).catch(() => []);
	const overrideMap = new Map(overrides.map((o) => [o.id, o]));

	const merged = upstreamModels.map((model, index) => {
		const override = overrideMap.get(model.id);
		return {
			...model,
			label: override?.label ?? model.label,
			desc: override?.description ?? model.desc,
			icon: override?.icon ?? undefined,
			gradientFrom: override?.gradient_from ?? undefined,
			gradientTo: override?.gradient_to ?? undefined,
			enabled: override ? override.enabled !== 0 : true,
			sortOrder: override?.sort_order ?? index,
		};
	});

	const visible = merged.filter((m) => m.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

	return c.json({ object: "list", data: visible, default: "auto" });
});

// ---------- 채팅 완성 (로그인 필요) ----------

app.post("/api/chat", requireAuth, async (c) => {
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

// ---------- 웹 에이전트 채팅 (검색/크롤링 도구 사용, 로그인 필요) ----------

const AGENT_BASE = "https://puruboy-api.vercel.app/api";

app.post("/api/chat/agent", requireAuth, async (c) => {
	const body = await c.req.json().catch(() => null);
	if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
		return c.json({ error: "messages 배열이 필요합니다." }, 400);
	}

	let upstream: Response;
	try {
		upstream = await fetch(`${AGENT_BASE}/puru-ai`, {
			method: "POST",
			headers: { "Content-Type": "application/json", Accept: "*/*" },
			body: JSON.stringify({ model: typeof body.model === "string" ? body.model : "auto", messages: body.messages }),
		});
	} catch {
		return c.json({ error: "AI 에이전트 서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요." }, 502);
	}

	const headers = new Headers();
	headers.set("Content-Type", upstream.headers.get("content-type") ?? "application/x-ndjson");
	headers.set("Cache-Control", "no-cache");

	return new Response(upstream.body, { status: upstream.status, headers });
});

// ---------- 다운로드 / 도구 (로그인 필요) ----------

const TOOLS_BASE = "https://nexta-api.vercel.app/api";

async function proxyToolsGet(c: import("hono").Context<AppEnv>, upstreamPath: string) {
	let upstream: Response;
	try {
		upstream = await fetch(`${TOOLS_BASE}${upstreamPath}`, { headers: { Accept: "application/json" } });
	} catch {
		return c.json({ success: false, error: "외부 서비스에 연결하지 못했습니다." }, 502);
	}
	const data = await upstream.json().catch(() => null);
	if (!upstream.ok || !data) {
		return c.json({ success: false, error: (data as { error?: string } | null)?.error ?? "요청이 실패했습니다." }, 502);
	}
	return c.json(data);
}

async function proxyToolsStream(c: import("hono").Context<AppEnv>, upstreamPath: string, body: unknown) {
	let upstream: Response;
	try {
		upstream = await fetch(`${TOOLS_BASE}${upstreamPath}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
	} catch {
		return c.json({ success: false, error: "외부 서비스에 연결하지 못했습니다." }, 502);
	}
	const headers = new Headers();
	headers.set("Content-Type", upstream.headers.get("content-type") ?? "text/event-stream");
	headers.set("Cache-Control", "no-cache");
	return new Response(upstream.body, { status: upstream.status, headers });
}

app.get("/api/tools/download/youtube", requireAuth, async (c) => {
	const url = c.req.query("url");
	if (!url) return c.json({ success: false, error: "url이 필요합니다." }, 400);
	const qs = new URLSearchParams({ url });
	const type = c.req.query("type");
	const quality = c.req.query("quality");
	if (type) qs.set("type", type);
	if (quality) qs.set("quality", quality);
	return proxyToolsGet(c, `/downloader/youtube?${qs.toString()}`);
});

app.get("/api/tools/download/tiktok", requireAuth, async (c) => {
	const url = c.req.query("url");
	if (!url) return c.json({ success: false, error: "url이 필요합니다." }, 400);
	return proxyToolsGet(c, `/downloader/tiktok?url=${encodeURIComponent(url)}`);
});

app.get("/api/tools/download/instagram", requireAuth, async (c) => {
	const url = c.req.query("url");
	if (!url) return c.json({ success: false, error: "url이 필요합니다." }, 400);
	return proxyToolsGet(c, `/downloader/instagram?url=${encodeURIComponent(url)}`);
});

app.get("/api/tools/download/soundcloud", requireAuth, async (c) => {
	const url = c.req.query("url");
	if (!url) return c.json({ success: false, error: "url이 필요합니다." }, 400);
	return proxyToolsGet(c, `/downloader/soundcloud?url=${encodeURIComponent(url)}`);
});

app.get("/api/tools/search", requireAuth, async (c) => {
	const q = c.req.query("q");
	if (!q) return c.json({ success: false, error: "검색어가 필요합니다." }, 400);
	const engine = c.req.query("engine") === "yahoo" ? "yahoo" : "duckduckgo";
	return proxyToolsGet(c, `/search/${engine}?q=${encodeURIComponent(q)}&limit=8`);
});

app.get("/api/tools/chess", requireAuth, async (c) => {
	const pgn = c.req.query("pgn");
	if (!pgn) return c.json({ success: false, error: "pgn이 필요합니다." }, 400);
	return proxyToolsGet(c, `/chess/maia?pgn=${encodeURIComponent(pgn)}`);
});

app.post("/api/tools/image/remove-background", requireAuth, async (c) => {
	const body = await c.req.json().catch(() => null);
	if (typeof body?.imageUrl !== "string" || !body.imageUrl) {
		return c.json({ success: false, error: "imageUrl이 필요합니다." }, 400);
	}
	return proxyToolsStream(c, "/tools-image/remove-background", { file: body.imageUrl });
});

app.post("/api/tools/image/upscale", requireAuth, async (c) => {
	const body = await c.req.json().catch(() => null);
	if (typeof body?.imageUrl !== "string" || !body.imageUrl) {
		return c.json({ success: false, error: "imageUrl이 필요합니다." }, 400);
	}
	return proxyToolsStream(c, "/tools-image/upscaler", { file: body.imageUrl, scale: body.scale ?? 2 });
});

app.post("/api/tools/image/html-to-image", requireAuth, async (c) => {
	const body = await c.req.json().catch(() => null);
	if (typeof body?.url !== "string" || !body.url) {
		return c.json({ success: false, error: "url이 필요합니다." }, 400);
	}
	return proxyToolsStream(c, "/tools-image/html-to-image", {
		file: body.url,
		view_width: body.viewWidth ?? 1920,
		to_format: body.format ?? "jpg",
	});
});

app.post("/api/tools/image/text-to-image", requireAuth, async (c) => {
	const body = await c.req.json().catch(() => null);
	if (typeof body?.prompt !== "string" || !body.prompt) {
		return c.json({ success: false, error: "prompt가 필요합니다." }, 400);
	}
	return proxyToolsStream(c, "/text2image", {
		prompt: body.prompt,
		size: body.size ?? "1:1",
		num_images: body.numImages ?? 1,
	});
});

export default app;
