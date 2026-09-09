export type ChatRole = "system" | "user" | "assistant";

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
}

export type ThemeMode = "system" | "light" | "dark";
