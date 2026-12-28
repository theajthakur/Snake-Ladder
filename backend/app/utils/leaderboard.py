"""
The daily and monthly leaderboards.

Only online wins count, because there the server rolls the dice. The rest of the game never
depends on this file: without a database the leaderboard is simply unavailable.
"""
import os
import random
import re
import time
from concurrent.futures import Future, ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from threading import Lock
from typing import List, Optional
from uuid import uuid4

from dotenv import load_dotenv
from psycopg_pool import ConnectionPool

load_dotenv()

# India has no daylight saving time
IST = timezone(timedelta(hours=5, minutes=30))
# Today's board stays hidden until this hour. Games played before it still count.
OPENS_AT_HOUR = 5
TOP_SIZE = 20
# Real players per day who qualify for the monthly board
DAILY_WINNERS = 3
# A game that ends just before midnight may be saved a moment after it
CLOSE_DELAY = timedelta(minutes=10)
KEEP_WINS_DAYS = 35
KEEP_WINNERS_DAYS = 400
CACHE_SECONDS = 15
RETRY_AFTER_SECONDS = 30

# Bots fill the board so that it is never empty. They are always shown as bots and can't win a day.
# (number of bots, fewest turns, most turns)
BOT_SCORES = [(5, 33, 37), (5, 40, 45), (5, 47, 52), (5, 54, 60)]
BOT_NAMES = [
    "Mango", "Ziggy", "Pixel", "Biscuit", "Turbo", "Momo", "Rocket", "Pepper", "Waffle", "Comet",
    "Noodle", "Jazz", "Bubbles", "Sunny", "Pickle", "Dash", "Peanut", "Cosmo", "Muffin", "Ziptop",
]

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
"""

# Each player's best win of the day; the earlier one if two are equal
DAY_QUERY = f"""
select * from (
    select distinct on (player_key) player_key, name, turns, finished_at, id
    from {SCHEMA}.wins where day = %s
    order by player_key, turns, finished_at, id
) best order by turns, finished_at, id
"""

MONTH_QUERY = f"""
select * from (
    select distinct on (player_key) player_key, name, turns, day, place
    from {SCHEMA}.daily_winners where day >= %s and day <= %s
    order by player_key, turns, day
) best order by turns, day, place limit {TOP_SIZE}
"""

# Safe to run twice, and catches up on every day that was missed
CLOSE_DAYS_QUERY = f"""
insert into {SCHEMA}.daily_winners (day, place, player_key, name, turns)
select day, place, player_key, name, turns from (
    select *, row_number() over (partition by day order by turns, finished_at, id) as place from (
        select distinct on (day, player_key) *
        from {SCHEMA}.wins w
        where day < %s and not exists (select 1 from {SCHEMA}.daily_winners d where d.day = w.day)
        order by day, player_key, turns, finished_at, id
    ) best
) ranked where place <= {DAILY_WINNERS}
on conflict do nothing
"""


class LeaderboardUnavailable(Exception):
    pass


# ── Database ──────────────────────────────────────────────────────────────────

_pool: Optional[ConnectionPool] = None
_pool_lock = Lock()
_tables_ready = False


def _database():
    """A connection from the pool. The tables are created on first use."""
    global _pool, _tables_ready
    url = os.getenv("NEON_DB_URI", "").strip()
    if not url:
        raise LeaderboardUnavailable("NEON_DB_URI is not set")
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


# ── Names ─────────────────────────────────────────────────────────────────────

# Matched anywhere in a name, after common look-alikes are replaced
_BLOCKED = [
    "fuck", "bitch", "cunt", "nigger", "nigga", "faggot", "vagina", "pussy", "hitler", "chutiya", "chutia",
    "madarch", "bhench", "behench", "bhosd", "gandu",
]
# Matched as whole words only, because real names contain them: Lakshita, Nazim, Pornima, Brandi
_BLOCKED_WORDS = {
    "shit", "shitty", "bullshit", "nazi", "porn", "penis", "dick", "whore", "slut", "rape", "rapist",
    "randi", "lauda", "lund", "harami",
}
_LOOK_ALIKES = str.maketrans("013457@$!", "oieastasi")


def public_name(name: str) -> str:
    """The nickname as strangers may see it. Rude names and web addresses become 'Player'."""
    shown = " ".join("".join(ch for ch in name if ch.isprintable()).split())[:20]
    words = re.findall(r"[^\W\d_]+", shown.lower().translate(_LOOK_ALIKES))
    plain = "".join(words)
    if not shown or any(word in plain for word in _BLOCKED) or not _BLOCKED_WORDS.isdisjoint([*words, plain]):
        return "Player"
    if re.search(r"https?:|www\.|\.(com|net|org|in|io|me|co|xyz)\b|\d{7,}", shown.lower()):
        return "Player"
    return shown


# ── Days ──────────────────────────────────────────────────────────────────────

def now_ist() -> datetime:
    return datetime.now(IST)


def is_locked(now: datetime) -> bool:
    return now.hour < OPENS_AT_HOUR


def _bots(day: date) -> List[dict]:
    """The same bots and scores for everyone all day, and new ones tomorrow."""
    rng = random.Random(day.isoformat())
    names = rng.sample(BOT_NAMES, len(BOT_NAMES))
    turns = [rng.randint(low, high) for count, low, high in BOT_SCORES for _ in range(count)]
    return [{"name": name, "turns": t, "bot": True, "key": None} for name, t in zip(names, sorted(turns))]


# ── Saving ────────────────────────────────────────────────────────────────────

_savers = ThreadPoolExecutor(max_workers=2, thread_name_prefix="leaderboard")


def save_win_later(name: str, player_key: Optional[str], turns: int, players: int) -> Future:
    """Saves in the background, so that a slow database never holds up a game."""
    now = now_ist()
    row = (uuid4(), now.date(), player_key or str(uuid4()), public_name(name), turns, players, now)
    return _savers.submit(_save_win, row)


def _save_win(row: tuple) -> bool:
    for pause in (0, 1, 4):
        time.sleep(pause)
        try:
            with _database() as conn:
                conn.execute(
                    f"insert into {SCHEMA}.wins (id, day, player_key, name, turns, players, finished_at) "
                    "values (%s, %s, %s, %s, %s, %s, %s) on conflict do nothing",
                    row,
                )
            _forget_cache()
            return True
        except LeaderboardUnavailable:
            return False
        except Exception as e:
            print(f"[LEADERBOARD ERROR] Could not save a win: {type(e).__name__}", flush=True)
    return False


def close_database() -> None:
    if _pool is not None:
        _pool.close()


def close_finished_days(conn, now: datetime) -> int:
    """Stores the top players of every finished day that has none yet."""
    return conn.execute(CLOSE_DAYS_QUERY, ((now - CLOSE_DELAY).date(),)).rowcount


def run_daily_job() -> str:
    now = now_ist()
    with _database() as conn:
        winners = close_finished_days(conn, now)
        old_wins = conn.execute(
            f"delete from {SCHEMA}.wins where day < %s", (now.date() - timedelta(days=KEEP_WINS_DAYS),)
        ).rowcount
        old_winners = conn.execute(
            f"delete from {SCHEMA}.daily_winners where day < %s", (now.date() - timedelta(days=KEEP_WINNERS_DAYS),)
        ).rowcount
    return f"{winners} daily winners saved, {old_wins} old wins and {old_winners} old winners deleted"


# ── Reading ───────────────────────────────────────────────────────────────────

_cache: Optional[dict] = None
_cache_until = 0.0
_failed_until = 0.0
_cache_version = 0
_load_lock = Lock()


def _forget_cache() -> None:
    global _cache_until, _cache_version
    _cache_version += 1
    _cache_until = 0.0


def _load(now: datetime) -> dict:
    locked = is_locked(now)
    # While today's board is hidden, show how yesterday ended
    day = now.date() - timedelta(days=1) if locked else now.date()
    last_closed = (now - CLOSE_DELAY).date() - timedelta(days=1)
    with _database() as conn:
        close_finished_days(conn, now)
        rows = conn.execute(DAY_QUERY, (day,)).fetchall()
        month_rows = conn.execute(MONTH_QUERY, (last_closed.replace(day=1), last_closed)).fetchall()

    players = [{"name": r[1], "turns": r[2], "bot": False, "key": r[0]} for r in rows]
    # Sorting keeps the order of equal scores, so a player ranks above a bot with the same score
    entries = sorted(players + _bots(day), key=lambda e: e["turns"])
    return {
        "locked": locked,
        "day": day,
        "entries": [{**e, "rank": i} for i, e in enumerate(entries, 1)],
        "month": last_closed.replace(day=1),
        "monthly": [
            {"rank": i, "key": r[0], "name": r[1], "turns": r[2], "day": r[3]} for i, r in enumerate(month_rows, 1)
        ],
    }


def get_board() -> dict:
    """Both boards, with every player of the day. Raises LeaderboardUnavailable without a database."""
    global _cache, _cache_until, _failed_until
    with _load_lock:
        if time.time() < _failed_until:
            raise LeaderboardUnavailable("The database did not answer")
        now = now_ist()
        # Never show a cached board across the moment it locks or opens
        fresh = _cache and time.time() < _cache_until and _cache["locked"] == is_locked(now)
        if not fresh:
            version = _cache_version
            try:
                _cache = _load(now)
            except LeaderboardUnavailable:
                raise
            except Exception as e:
                print(f"[LEADERBOARD ERROR] Could not load: {type(e).__name__}", flush=True)
                _failed_until = time.time() + RETRY_AFTER_SECONDS
                raise LeaderboardUnavailable("The database did not answer") from e
            # A win saved while loading may be missing from this copy
            _cache_until = time.time() + CACHE_SECONDS if version == _cache_version else 0.0
        return _cache


def public_board(player_key: Optional[str]) -> dict:
    """The top of both boards without anyone's player key."""
    board = get_board()

    def show(entry: dict) -> dict:
        shown = {k: v for k, v in entry.items() if k != "key"}
        return {**shown, "is_you": bool(player_key) and entry["key"] == player_key}

    return {
        **board,
        "opens_at_hour": OPENS_AT_HOUR,
        "entries": [show(e) for e in board["entries"][:TOP_SIZE]],
        "monthly": [show(e) for e in board["monthly"]],
    }


def standing(player_key: Optional[str]) -> dict:
    """Where a player is on today's board, and the scores to beat."""
    board = get_board()
    if board["locked"]:
        return {"locked": True, "rank": None, "best_turns": None, "first_turns": None, "last_turns": None}
    mine = next((e for e in board["entries"] if player_key and e["key"] == player_key), None)
    return {
        "locked": False,
        "rank": mine["rank"] if mine and mine["rank"] <= TOP_SIZE else None,
        "best_turns": mine["turns"] if mine else None,
        "first_turns": board["entries"][0]["turns"],
        "last_turns": board["entries"][TOP_SIZE - 1]["turns"],
    }
