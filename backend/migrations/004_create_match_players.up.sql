-- 004_create_match_players.sql

CREATE TABLE IF NOT EXISTS match_players (
    match_id  UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    team      SMALLINT NOT NULL,
    seat      SMALLINT NOT NULL,
    PRIMARY KEY (match_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_match_players_player_id ON match_players(player_id);
