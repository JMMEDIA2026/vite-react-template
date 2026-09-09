export interface UserRow {
	id: string;
	username: string;
	password_hash: string;
	role: "user" | "admin";
	created_at: number;
}

export interface PublicUser {
	id: string;
	username: string;
	role: "user" | "admin";
	createdAt: number;
}

export interface ModelOverrideRow {
	id: string;
	label: string | null;
	description: string | null;
	icon: string | null;
	gradient_from: string | null;
	gradient_to: string | null;
	enabled: number;
	sort_order: number;
	created_at: number;
	updated_at: number;
}

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30일

function toPublicUser(row: UserRow): PublicUser {
	return { id: row.id, username: row.username, role: row.role, createdAt: row.created_at };
}

export async function getUserByUsername(db: D1Database, username: string): Promise<UserRow | null> {
	const row = await db.prepare("SELECT * FROM users WHERE username = ?").bind(username).first<UserRow>();
	return row ?? null;
}

export async function getUserById(db: D1Database, id: string): Promise<UserRow | null> {
	const row = await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
	return row ?? null;
}

export async function createUser(
	db: D1Database,
	params: { username: string; passwordHash: string; role?: "user" | "admin" },
): Promise<PublicUser> {
	const id = crypto.randomUUID();
	const createdAt = Date.now();
	await db
		.prepare("INSERT INTO users (id, username, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)")
		.bind(id, params.username, params.passwordHash, params.role ?? "user", createdAt)
		.run();
	return { id, username: params.username, role: params.role ?? "user", createdAt };
}

export async function listUsers(db: D1Database): Promise<PublicUser[]> {
	const { results } = await db
		.prepare("SELECT id, username, role, created_at FROM users ORDER BY created_at ASC")
		.all<Pick<UserRow, "id" | "username" | "role" | "created_at">>();
	return (results ?? []).map((r) => ({ id: r.id, username: r.username, role: r.role, createdAt: r.created_at }));
}

export async function updateUserRole(db: D1Database, id: string, role: "user" | "admin"): Promise<void> {
	await db.prepare("UPDATE users SET role = ? WHERE id = ?").bind(role, id).run();
}

export async function deleteUser(db: D1Database, id: string): Promise<void> {
	await db.batch([
		db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
		db.prepare("DELETE FROM users WHERE id = ?").bind(id),
	]);
}

export async function createSession(db: D1Database, userId: string): Promise<{ token: string; expiresAt: number }> {
	const token = crypto.randomUUID() + crypto.randomUUID();
	const now = Date.now();
	const expiresAt = now + SESSION_TTL_MS;
	await db
		.prepare("INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
		.bind(token, userId, now, expiresAt)
		.run();
	return { token, expiresAt };
}

export async function getSessionUser(db: D1Database, token: string): Promise<PublicUser | null> {
	const session = await db
		.prepare("SELECT user_id, expires_at FROM sessions WHERE token = ?")
		.bind(token)
		.first<{ user_id: string; expires_at: number }>();
	if (!session || session.expires_at < Date.now()) return null;
	const user = await getUserById(db, session.user_id);
	return user ? toPublicUser(user) : null;
}

export async function deleteSession(db: D1Database, token: string): Promise<void> {
	await db.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
}

export async function listModelOverrides(db: D1Database): Promise<ModelOverrideRow[]> {
	const { results } = await db
		.prepare("SELECT * FROM model_overrides ORDER BY sort_order ASC, created_at ASC")
		.all<ModelOverrideRow>();
	return results ?? [];
}

export async function upsertModelOverride(
	db: D1Database,
	params: {
		id: string;
		label?: string | null;
		description?: string | null;
		icon?: string | null;
		gradientFrom?: string | null;
		gradientTo?: string | null;
		enabled?: boolean;
		sortOrder?: number;
	},
): Promise<void> {
	const now = Date.now();
	await db
		.prepare(
			`INSERT INTO model_overrides (id, label, description, icon, gradient_from, gradient_to, enabled, sort_order, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				label = excluded.label,
				description = excluded.description,
				icon = excluded.icon,
				gradient_from = excluded.gradient_from,
				gradient_to = excluded.gradient_to,
				enabled = excluded.enabled,
				sort_order = excluded.sort_order,
				updated_at = excluded.updated_at`,
		)
		.bind(
			params.id,
			params.label ?? null,
			params.description ?? null,
			params.icon ?? null,
			params.gradientFrom ?? null,
			params.gradientTo ?? null,
			params.enabled === false ? 0 : 1,
			params.sortOrder ?? 0,
			now,
			now,
		)
		.run();
}

export async function deleteModelOverride(db: D1Database, id: string): Promise<void> {
	await db.prepare("DELETE FROM model_overrides WHERE id = ?").bind(id).run();
}

// ---------- 대화 기록 ----------

export interface ConversationRow {
	id: string;
	user_id: string;
	title: string;
	model_id: string | null;
	created_at: number;
	updated_at: number;
}

export interface MessageRow {
	id: string;
	conversation_id: string;
	role: "user" | "assistant";
	content: string;
	reasoning: string | null;
	model_id: string | null;
	created_at: number;
}

const DEFAULT_CONVERSATION_TITLE = "새 대화";

export async function createConversation(
	db: D1Database,
	params: { userId: string; modelId?: string | null; title?: string },
): Promise<ConversationRow> {
	const id = crypto.randomUUID();
	const now = Date.now();
	const title = params.title?.trim() || DEFAULT_CONVERSATION_TITLE;
	await db
		.prepare("INSERT INTO conversations (id, user_id, title, model_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)")
		.bind(id, params.userId, title, params.modelId ?? null, now, now)
		.run();
	return { id, user_id: params.userId, title, model_id: params.modelId ?? null, created_at: now, updated_at: now };
}

export async function listConversations(db: D1Database, userId: string): Promise<ConversationRow[]> {
	const { results } = await db
		.prepare("SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC")
		.bind(userId)
		.all<ConversationRow>();
	return results ?? [];
}

export async function getConversation(db: D1Database, id: string, userId: string): Promise<ConversationRow | null> {
	const row = await db
		.prepare("SELECT * FROM conversations WHERE id = ? AND user_id = ?")
		.bind(id, userId)
		.first<ConversationRow>();
	return row ?? null;
}

export async function listMessages(db: D1Database, conversationId: string): Promise<MessageRow[]> {
	const { results } = await db
		.prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC")
		.bind(conversationId)
		.all<MessageRow>();
	return results ?? [];
}

export async function renameConversation(db: D1Database, id: string, title: string): Promise<void> {
	await db.prepare("UPDATE conversations SET title = ? WHERE id = ?").bind(title.trim().slice(0, 80), id).run();
}

export async function deleteConversation(db: D1Database, id: string): Promise<void> {
	await db.batch([
		db.prepare("DELETE FROM messages WHERE conversation_id = ?").bind(id),
		db.prepare("DELETE FROM conversations WHERE id = ?").bind(id),
	]);
}

export async function addMessage(
	db: D1Database,
	params: {
		conversationId: string;
		role: "user" | "assistant";
		content: string;
		reasoning?: string | null;
		modelId?: string | null;
	},
): Promise<MessageRow> {
	const id = crypto.randomUUID();
	const now = Date.now();
	await db
		.prepare(
			"INSERT INTO messages (id, conversation_id, role, content, reasoning, model_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
		)
		.bind(id, params.conversationId, params.role, params.content, params.reasoning ?? null, params.modelId ?? null, now)
		.run();

	await db.prepare("UPDATE conversations SET updated_at = ? WHERE id = ?").bind(now, params.conversationId).run();

	if (params.role === "user") {
		const conversation = await db
			.prepare("SELECT title FROM conversations WHERE id = ?")
			.bind(params.conversationId)
			.first<{ title: string }>();
		if (conversation && conversation.title === DEFAULT_CONVERSATION_TITLE) {
			const autoTitle = params.content.trim().slice(0, 40) || DEFAULT_CONVERSATION_TITLE;
			await db.prepare("UPDATE conversations SET title = ? WHERE id = ?").bind(autoTitle, params.conversationId).run();
		}
	}

	return {
		id,
		conversation_id: params.conversationId,
		role: params.role,
		content: params.content,
		reasoning: params.reasoning ?? null,
		model_id: params.modelId ?? null,
		created_at: now,
	};
}

// ---------- 사이트 설정 ----------

export interface SiteSettingsRow {
	id: string;
	site_name: string;
	site_tagline: string;
	announcement: string | null;
	accent_color: string;
	updated_at: number;
}

const DEFAULT_SITE_SETTINGS: SiteSettingsRow = {
	id: "default",
	site_name: "Aurora",
	site_tagline: "AI 채팅",
	announcement: null,
	accent_color: "#0a84ff",
	updated_at: 0,
};

export async function getSiteSettings(db: D1Database): Promise<SiteSettingsRow> {
	const row = await db.prepare("SELECT * FROM site_settings WHERE id = 'default'").first<SiteSettingsRow>();
	return row ?? DEFAULT_SITE_SETTINGS;
}

export async function updateSiteSettings(
	db: D1Database,
	params: { siteName?: string; tagline?: string; announcement?: string | null; accentColor?: string },
): Promise<void> {
	const current = await getSiteSettings(db);
	const now = Date.now();
	await db
		.prepare(
			`INSERT INTO site_settings (id, site_name, site_tagline, announcement, accent_color, updated_at)
			 VALUES ('default', ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET
				site_name = excluded.site_name,
				site_tagline = excluded.site_tagline,
				announcement = excluded.announcement,
				accent_color = excluded.accent_color,
				updated_at = excluded.updated_at`,
		)
		.bind(
			params.siteName?.trim() || current.site_name,
			params.tagline?.trim() || current.site_tagline,
			params.announcement !== undefined ? (params.announcement?.trim() || null) : current.announcement,
			params.accentColor?.trim() || current.accent_color,
			now,
		)
		.run();
}

// ---------- 관리자 통계 ----------

export interface AdminStats {
	totalUsers: number;
	totalConversations: number;
	totalMessages: number;
	messagesByDay: { date: string; count: number }[];
	modelUsage: { modelId: string; count: number }[];
}

export async function getAdminStats(db: D1Database): Promise<AdminStats> {
	const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

	const [usersCount, conversationsCount, messagesCount, messagesByDay, modelUsage] = await Promise.all([
		db.prepare("SELECT COUNT(*) as count FROM users").first<{ count: number }>(),
		db.prepare("SELECT COUNT(*) as count FROM conversations").first<{ count: number }>(),
		db.prepare("SELECT COUNT(*) as count FROM messages").first<{ count: number }>(),
		db
			.prepare(
				`SELECT strftime('%Y-%m-%d', created_at / 1000, 'unixepoch') as date, COUNT(*) as count
				 FROM messages WHERE created_at >= ?
				 GROUP BY date ORDER BY date ASC`,
			)
			.bind(sevenDaysAgo)
			.all<{ date: string; count: number }>(),
		db
			.prepare(
				`SELECT model_id as modelId, COUNT(*) as count FROM messages
				 WHERE role = 'assistant' AND model_id IS NOT NULL
				 GROUP BY model_id ORDER BY count DESC`,
			)
			.all<{ modelId: string; count: number }>(),
	]);

	return {
		totalUsers: usersCount?.count ?? 0,
		totalConversations: conversationsCount?.count ?? 0,
		totalMessages: messagesCount?.count ?? 0,
		messagesByDay: messagesByDay.results ?? [],
		modelUsage: modelUsage.results ?? [],
	};
}
