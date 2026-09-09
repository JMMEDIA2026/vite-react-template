import type { Context, Next } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { getSessionUser } from "./db";
import type { PublicUser } from "./db";

export const SESSION_COOKIE = "session";

export type AppEnv = { Bindings: Env; Variables: { user: PublicUser | null } };

export async function loadUser(c: Context<AppEnv>, next: Next) {
	const token = getCookie(c, SESSION_COOKIE);
	if (!token) {
		c.set("user", null);
		await next();
		return;
	}
	const user = await getSessionUser(c.env.DB, token);
	c.set("user", user);
	await next();
}

export function setSessionCookie(c: Context<AppEnv>, token: string, expiresAt: number) {
	setCookie(c, SESSION_COOKIE, token, {
		httpOnly: true,
		secure: c.req.url.startsWith("https://"),
		sameSite: "Lax",
		path: "/",
		expires: new Date(expiresAt),
	});
}

export function clearSessionCookie(c: Context<AppEnv>) {
	deleteCookie(c, SESSION_COOKIE, { path: "/" });
}

export async function requireAuth(c: Context<AppEnv>, next: Next) {
	if (!c.get("user")) return c.json({ error: "로그인이 필요합니다." }, 401);
	await next();
}

export async function requireAdmin(c: Context<AppEnv>, next: Next) {
	const user = c.get("user");
	if (!user) return c.json({ error: "로그인이 필요합니다." }, 401);
	if (user.role !== "admin") return c.json({ error: "관리자 권한이 필요합니다." }, 403);
	await next();
}
