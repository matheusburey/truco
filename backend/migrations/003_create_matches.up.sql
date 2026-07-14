-- 003_create_matches.sql

CREATE TABLE IF NOT EXISTS matches (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mode        VARCHAR(3) NOT NULL,
    winner_team SMALLINT   NOT NULL,
    played_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matches_played_at ON matches(played_at);
