import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "../types";

interface AuthContextValue {
	user: User | null;
	isLoading: boolean;
	login: (username: string, password: string) => Promise<void>;
	signup: (username: string, password: string) => Promise<void>;
	logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
	try {
		const data = (await res.json()) as { error?: string };
		return typeof data.error === "string" ? data.error : fallback;
	} catch {
		return fallback;
	}
}

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const res = await fetch("/api/auth/me");
				const data = (await res.json()) as { user: User | null };
				if (!cancelled) setUser(data.user ?? null);
			} catch {
				if (!cancelled) setUser(null);
			} finally {
				if (!cancelled) setIsLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	const login = useCallback(async (username: string, password: string) => {
		const res = await fetch("/api/auth/login", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ username, password }),
		});
		if (!res.ok) throw new Error(await extractErrorMessage(res, "로그인에 실패했습니다."));
		const data = (await res.json()) as { user: User };
		setUser(data.user);
	}, []);

	const signup = useCallback(async (username: string, password: string) => {
		const res = await fetch("/api/auth/signup", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ username, password }),
		});
		if (!res.ok) throw new Error(await extractErrorMessage(res, "회원가입에 실패했습니다."));
		const data = (await res.json()) as { user: User };
		setUser(data.user);
	}, []);

	const logout = useCallback(async () => {
		await fetch("/api/auth/logout", { method: "POST" });
		setUser(null);
	}, []);

	return <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error("useAuth는 AuthProvider 내부에서만 사용할 수 있습니다.");
	return ctx;
}
