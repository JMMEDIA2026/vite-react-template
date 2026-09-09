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
