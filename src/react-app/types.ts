export type ChatRole = "system" | "user" | "assistant";

export interface ToolCallInfo {
	id: string;
	name: string;
	args: unknown;
}

export interface ChatMessage {
	id: string;
	role: ChatRole;
	content: string;
	reasoning?: string;
	modelId?: string;
	modelLabel?: string;
	createdAt: number;
	pending?: boolean;
	error?: boolean;
	toolCalls?: ToolCallInfo[];
}

export interface ModelInfo {
	id: string;
	object?: string;
	created?: number;
	owned_by?: string;
	thinking?: boolean;
	label?: string;
	desc?: string;
	description?: string;
	chainable?: boolean;
	icon?: string;
	gradientFrom?: string;
	gradientTo?: string;
}

export type ThemeMode = "system" | "light" | "dark";

export type UserRole = "user" | "admin";

export interface User {
	id: string;
	username: string;
	role: UserRole;
	createdAt: number;
}

export interface ModelOverride {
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

export interface Conversation {
	id: string;
	title: string;
	modelId: string | null;
	createdAt: number;
	updatedAt: number;
}

export interface SiteSettings {
	siteName: string;
	tagline: string;
	announcement: string | null;
	accentColor: string;
}

export interface AdminStats {
	totalUsers: number;
	totalConversations: number;
	totalMessages: number;
	messagesByDay: { date: string; count: number }[];
	modelUsage: { modelId: string; count: number }[];
}

