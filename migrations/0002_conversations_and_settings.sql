-- 대화 기록 저장 + 사이트 설정을 위한 스키마.
-- 이미 프로덕션 D1 데이터베이스(aurora-ai-chat-db)에는 직접 적용되어 있습니다.
--   wrangler d1 execute aurora-ai-chat-db --file=./migrations/0002_conversations_and_settings.sql

CREATE TABLE IF NOT EXISTS conversations (
	id TEXT PRIMARY KEY,
	user_id TEXT NOT NULL,
	title TEXT NOT NULL DEFAULT '새 대화',
	model_id TEXT,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);

CREATE TABLE IF NOT EXISTS messages (
	id TEXT PRIMARY KEY,
	conversation_id TEXT NOT NULL,
	role TEXT NOT NULL,
	content TEXT NOT NULL,
	reasoning TEXT,
	model_id TEXT,
	created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);

CREATE TABLE IF NOT EXISTS site_settings (
	id TEXT PRIMARY KEY,
	site_name TEXT NOT NULL DEFAULT 'Aurora',
	site_tagline TEXT NOT NULL DEFAULT 'AI 채팅',
	announcement TEXT,
	accent_color TEXT NOT NULL DEFAULT '#0a84ff',
	updated_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO site_settings (id, site_name, site_tagline, announcement, accent_color, updated_at)
VALUES ('default', 'Aurora', 'AI 채팅', NULL, '#0a84ff', strftime('%s', 'now') * 1000);
