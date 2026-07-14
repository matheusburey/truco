-- 002_create_refresh_tokens.sql

CREATE TABLE IF NOT EXISTS refresh_tokens (
    token_hash  VARCHAR(64) PRIMARY KEY,
    player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_player_id ON refresh_tokens(player_id);
