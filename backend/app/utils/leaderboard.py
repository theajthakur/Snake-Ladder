"""
The daily and monthly leaderboards.

Only online wins count, because there the server rolls the dice. The rest of the game never
depends on this file: without a database the leaderboard is simply unavailable.
"""
import random
import re
import time
from concurrent.futures import Future, ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from threading import Lock
from typing import List, Optional
from uuid import NAMESPACE_DNS, uuid4, uuid5

from app.utils.database import SCHEMA, DatabaseUnavailable, database
from app.utils.player_names import PLAYER_NAMES

# India has no daylight saving time
IST = timezone(timedelta(hours=5, minutes=30))
# Today's board stays hidden until this hour. Games played before it still count.
OPENS_AT_HOUR = 5
TOP_SIZE = 20
# Real players per day who qualify for the monthly board
DAILY_WINNERS = 3
# A game that ends just before midnight may be saved a moment after it
CLOSE_DELAY = timedelta(minutes=10)
# A month's daily results are deleted once this many days of the next month have passed
KEEP_DAYS_AFTER_MONTH = 5
# Challenge players who haven't played for this long are forgotten
KEEP_INACTIVE_PLAYERS_DAYS = 400
CHAMPIONS = 3
CACHE_SECONDS = 15
RETRY_AFTER_SECONDS = 30

# Seeded places fill the board with realistic names and scores (top ~20 turns, bottom ~50 turns),
# so the board never looks empty. (number of places, fewest turns, most turns)
SEED_KEY_PREFIX = "seed:"
TARGET_SCORES = [(4, 18, 24), (4, 25, 31), (4, 32, 38), (4, 39, 45), (4, 46, 52)]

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

RECORDS_QUERY = f"select player_key, name, turns, day, place from {SCHEMA}.monthly_records where month = %s order by place"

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


# ── Names ─────────────────────────────────────────────────────────────────────

# Matched anywhere in a name, after common look-alikes are replaced
_BLOCKED = [
    "fuck", "bitch", "cunt", "nigger", "nigga", "faggot", "vagina", "pussy", "hitler", "chutiya", "chutia",
    "madarch", "bhench", "behench", "bhosd", "gandu", "chutad", "chuttad",
]
# Matched as whole words only, because real names contain them: Lakshita, Nazim, Pornima, Brandi.
# A capital letter also starts a word, as in DogShit.
_BLOCKED_WORDS = {
    "shit", "shitty", "bullshit", "dogshit", "nazi", "porn", "penis", "dick", "whore", "slut", "rape", "rapist",
    "randi", "lauda", "lund", "harami",
}
_LOOK_ALIKES = str.maketrans("013457@$!", "oieastasi")


def _mask_rude(name: str) -> str:
    """Hides the middle letters of rude words: DogShit becomes DogS**t."""
    text = "".join(ch.lower()[0].translate(_LOOK_ALIKES) for ch in name)
    letters = [i for i, ch in enumerate(text) if ch.isalpha()]
    plain = "".join(text[i] for i in letters)
    rude = [letters[m.start():m.end()] for word in _BLOCKED for m in re.finditer(word, plain)]

    words = [letters]
    for match in re.finditer(r"[^\W\d_]+", text):
        start, end = match.span()
        capitals = [i for i in range(start + 1, end) if name[i - 1].islower() and name[i].isupper()]
        words.append(range(start, end))
        words += [range(a, b) for a, b in zip([start, *capitals], [*capitals, end])]
    rude += [word for word in words if "".join(text[i] for i in word) in _BLOCKED_WORDS]

    hidden = {i for word in rude for i in word[1:-1]}
    return "".join("*" if i in hidden else ch for i, ch in enumerate(name))


def public_name(name: str) -> str:
    """The nickname as strangers may see it: rude words are masked, and web addresses become 'Player'."""
    shown = " ".join("".join(ch for ch in name if ch.isprintable()).split())[:20]
    if not shown or re.search(r"https?:|www\.|\.(com|net|org|in|io|me|co|xyz)\b|\d{7,}", shown.lower()):
        return "Player"
    return _mask_rude(shown)


# ── Days ──────────────────────────────────────────────────────────────────────

def now_ist() -> datetime:
    return datetime.now(IST)


def is_locked(now: datetime) -> bool:
    return now.hour < OPENS_AT_HOUR


def _seed_entries(day: date) -> List[dict]:
    """Deterministic daily leaderboard entries: same names and scores all day, new ones tomorrow."""
    rng = random.Random(day.isoformat())
    names = rng.sample(PLAYER_NAMES, TOP_SIZE)
    turns = sorted(rng.randint(low, high) for count, low, high in TARGET_SCORES for _ in range(count))
    return [
        {
            "id": uuid5(NAMESPACE_DNS, f"snakeladder-seed:{day.isoformat()}:{i}"),
            "key": f"{SEED_KEY_PREFIX}{day.isoformat()}:{i}",
            "name": name,
            "turns": t,
            "players": rng.choice([2, 2, 3, 4]),
        }
        for i, (name, t) in enumerate(zip(names, turns), 1)
    ]


def _targets(day: date) -> List[dict]:
    """Fallback entries with realistic names when a day has not been seeded in the DB yet."""
    return [{"name": e["name"], "turns": e["turns"], "key": e["key"]} for e in _seed_entries(day)]


def seed_day(conn, day: date, now: datetime) -> int:
    """Inserts the day's 20 seeded entries into wins. Safe to run more than once a day."""
    inserted = 0
    for entry in _seed_entries(day):
        inserted += conn.execute(
            f"insert into {SCHEMA}.wins (id, day, player_key, name, turns, players, finished_at) "
            "values (%s, %s, %s, %s, %s, %s, %s) on conflict (id) do nothing",
            (entry["id"], day, entry["key"], entry["name"], entry["turns"], entry["players"], now),
        ).rowcount
    return inserted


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
            with database() as conn:
                conn.execute(
                    f"insert into {SCHEMA}.wins (id, day, player_key, name, turns, players, finished_at) "
                    "values (%s, %s, %s, %s, %s, %s, %s) on conflict do nothing",
                    row,
                )
            _forget_cache()
            return True
        except DatabaseUnavailable:
            return False
        except Exception as e:
            print(f"[LEADERBOARD ERROR] Could not save a win: {type(e).__name__}", flush=True)
    return False


def close_finished_days(conn, now: datetime) -> int:
    """Stores the top players of every finished day that has none yet."""
    return conn.execute(CLOSE_DAYS_QUERY, ((now - CLOSE_DELAY).date(),)).rowcount


def month_end(month: date) -> date:
    return (month + timedelta(days=31)).replace(day=1) - timedelta(days=1)


def month_top(conn, month: date) -> List[tuple]:
    """The best daily winners of a month, from its record once the daily results are gone."""
    return (
        conn.execute(RECORDS_QUERY, (month,)).fetchall()
        or conn.execute(MONTH_QUERY, (month, month_end(month))).fetchall()
    )


def archive_old_months(conn, now: datetime) -> str:
    """Stores the final leaderboard of every past month, then deletes that month's daily results."""
    if now.day <= KEEP_DAYS_AFTER_MONTH:
        return "past months kept for now"
    this_month = now.date().replace(day=1)
    months = conn.execute(
        f"select distinct date_trunc('month', day)::date from {SCHEMA}.daily_winners where day < %s", (this_month,)
    ).fetchall()
    for (month,) in months:
        for place, (key, name, turns, day, _) in enumerate(
            conn.execute(MONTH_QUERY, (month, month_end(month))).fetchall(), 1
        ):
            conn.execute(
                f"insert into {SCHEMA}.monthly_records (month, place, player_key, name, turns, day) "
                "values (%s, %s, %s, %s, %s, %s) on conflict do nothing",
                (month, place, key, name, turns, day),
            )
    deleted = sum(
        conn.execute(f"delete from {SCHEMA}.{table} where day < %s", (this_month,)).rowcount
        for table in ("wins", "daily_winners", "challenge_plays", "challenges")
    )
    return f"{len(months)} months recorded, {deleted} old rows deleted"


def run_daily_job() -> str:
    now = now_ist()
    # One transaction: if anything fails, nothing is deleted
    with database() as conn:
        winners = close_finished_days(conn, now)
        seeded = seed_day(conn, now.date(), now)
        archived = archive_old_months(conn, now)
        forgotten = conn.execute(
            f"delete from {SCHEMA}.challenge_players where last_day < %s",
            (now.date() - timedelta(days=KEEP_INACTIVE_PLAYERS_DAYS),),
        ).rowcount
    return (
        f"{winners} daily winners saved, {seeded} leaderboard entries seeded, "
        f"{archived}, {forgotten} inactive challenge players deleted"
    )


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


def _month_entries(rows: List[tuple]) -> List[dict]:
    return [{"rank": i, "key": r[0], "name": public_name(r[1]), "turns": r[2], "day": r[3]} for i, r in enumerate(rows, 1)]


def _load(now: datetime) -> dict:
    locked = is_locked(now)
    # While today's board is hidden, show how yesterday ended
    day = now.date() - timedelta(days=1) if locked else now.date()
    last_closed = (now - CLOSE_DELAY).date() - timedelta(days=1)
    with database() as conn:
        close_finished_days(conn, now)
        rows = conn.execute(DAY_QUERY, (day,)).fetchall()
        month = last_closed.replace(day=1)
        month_rows = month_top(conn, month)
        last_month = (month - timedelta(days=1)).replace(day=1)
        champions = month_top(conn, last_month)[:CHAMPIONS]

    # Checked again here, so that names saved before a word was blocked are masked too
    players = [{"name": public_name(r[1]), "turns": r[2], "key": r[0]} for r in rows]
    seed_prefix = f"{SEED_KEY_PREFIX}{day.isoformat()}:"
    if any(p["key"].startswith(seed_prefix) for p in players):
        entries = sorted(players, key=lambda e: e["turns"])
    else:
        # Sorting keeps the order of equal scores, so a player who equals a seeded score takes its place
        entries = sorted(players + _targets(day), key=lambda e: e["turns"])
    return {
        "locked": locked,
        "day": day,
        "entries": [{**e, "rank": i} for i, e in enumerate(entries, 1)],
        "month": month,
        "monthly": _month_entries(month_rows),
        "last_month": last_month,
        "champions": _month_entries(champions),
    }


def get_board() -> dict:
    """Both boards, with every player of the day. Raises DatabaseUnavailable without a database."""
    global _cache, _cache_until, _failed_until
    with _load_lock:
        if time.time() < _failed_until:
            raise DatabaseUnavailable("The database did not answer")
        now = now_ist()
        # Never show a cached board across the moment it locks or opens
        fresh = _cache and time.time() < _cache_until and _cache["locked"] == is_locked(now)
        if not fresh:
            version = _cache_version
            try:
                _cache = _load(now)
            except DatabaseUnavailable:
                raise
            except Exception as e:
                print(f"[LEADERBOARD ERROR] Could not load: {type(e).__name__}", flush=True)
                _failed_until = time.time() + RETRY_AFTER_SECONDS
                raise DatabaseUnavailable("The database did not answer") from e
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
        "champions": [show(e) for e in board["champions"]],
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
