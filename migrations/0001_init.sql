-- 회원가입/로그인/관리자 기능을 위한 초기 스키마.
-- 이미 프로덕션 D1 데이터베이스(aurora-ai-chat-db)에는 직접 적용되어 있습니다.
-- 새 환경에서 이 데이터베이스를 재현할 때 사용하세요:
--   wrangler d1 execute aurora-ai-chat-db --file=./migrations/0001_init.sql

CREATE TABLE IF NOT EXISTS users (
	id TEXT PRIMARY KEY,
	username TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	role TEXT NOT NULL DEFAULT 'user',
	created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
	token TEXT PRIMARY KEY,
	user_id TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS model_overrides (
	id TEXT PRIMARY KEY,
	label TEXT,
	description TEXT,
	icon TEXT,
	gradient_from TEXT,
	gradient_to TEXT,
	enabled INTEGER NOT NULL DEFAULT 1,
	sort_order INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL,
	updated_at INTEGER NOT NULL
);
