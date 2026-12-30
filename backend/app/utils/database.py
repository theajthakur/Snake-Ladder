"""The Postgres connection. Games never depend on it: without a database only the extras are unavailable."""
import os
import re
from threading import Lock
from typing import Optional

from dotenv import load_dotenv
from psycopg_pool import ConnectionPool

load_dotenv()

SCHEMA = os.getenv("LEADERBOARD_SCHEMA", "public")
if not re.fullmatch(r"[a-z_]+", SCHEMA):
    raise ValueError("LEADERBOARD_SCHEMA may only contain a-z and _")

CREATE_TABLES = f"""
create table if not exists {SCHEMA}.wins (
    id uuid primary key,
    day date not null,
    player_key text not null,
    name text not null,
    turns integer not null check (turns > 0),
    players smallint not null,
    finished_at timestamptz not null
);
create index if not exists wins_day_turns on {SCHEMA}.wins (day, turns);
create table if not exists {SCHEMA}.daily_winners (
    day date not null,
    place smallint not null,
    player_key text not null,
    name text not null,
    turns integer not null,
    primary key (day, place)
);
-- The final monthly leaderboards, kept after the daily results are deleted
create table if not exists {SCHEMA}.monthly_records (
    month date not null,
    place smallint not null,
    player_key text not null,
    name text not null,
    turns integer not null,
    day date not null,
    saved_at timestamptz not null default now(),
    primary key (month, place)
);
-- Daily totals of games, players and shares
create table if not exists {SCHEMA}.play_stats (
    day date not null,
    name text not null,
    total integer not null,
    primary key (day, name)
);
create table if not exists {SCHEMA}.challenges (
    day date primary key,
    dice text not null
);
create table if not exists {SCHEMA}.challenge_players (
    id bigint generated always as identity primary key,
    token_hash text not null unique,
    last_day date not null,
    streak integer not null,
    best_streak integer not null,
    played integer not null
);
create table if not exists {SCHEMA}.challenge_plays (
    day date not null,
    player_id bigint not null references {SCHEMA}.challenge_players (id) on delete cascade,
    guess smallint not null,
    primary key (day, player_id)
);
create index if not exists challenge_plays_player on {SCHEMA}.challenge_plays (player_id);
create table if not exists {SCHEMA}.feedback (
    id bigint generated always as identity primary key,
    message text not null,
    mode text,
    created_at timestamptz not null default now()
);
"""


class DatabaseUnavailable(Exception):
    pass


_pool: Optional[ConnectionPool] = None
_pool_lock = Lock()
_tables_ready = False


def database():
    """A connection from the pool. The tables are created on first use."""
    global _pool, _tables_ready
    url = os.getenv("NEON_DB_URI", "").strip()
    if not url:
        raise DatabaseUnavailable("NEON_DB_URI is not set")
    with _pool_lock:
        if _pool is None:
            _pool = ConnectionPool(
                url,
                # No idle connections, so that Neon can go to sleep
                min_size=0,
                max_size=4,
                max_idle=60,
                timeout=6,
                reconnect_timeout=0,
                check=ConnectionPool.check_connection,
                # Neon's pooled address doesn't keep prepared statements
                kwargs={"connect_timeout": 6, "prepare_threshold": None},
                open=True,
            )
        if not _tables_ready:
            with _pool.connection() as conn:
                conn.execute(CREATE_TABLES)
            _tables_ready = True
    return _pool.connection()


def close_database() -> None:
    if _pool is not None:
        _pool.close()
