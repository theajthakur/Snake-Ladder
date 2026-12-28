"""How many people play, finish, come back and share.

Only daily totals are kept: one row per day and thing counted, so the table grows by a few dozen small
rows a day however many people play. Counting happens in memory and is saved in the background, so nobody waits.
"""
import os
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from threading import Lock
from typing import List, Optional

from app.utils.database import SCHEMA, DatabaseUnavailable, database

IST = timezone(timedelta(hours=5, minutes=30))

# Kinds of game. The server counts online games itself; the browser reports the others.
BROWSER_KINDS = ("computer", "one_device", "classroom", "share_link", "daily")
ONLINE_KINDS = ("online_friends", "online_public")
SHARES = ("result", "daily", "invite")

FROM_BROWSER = {
    *(f"{step}.{kind}" for step in ("started", "finished") for kind in BROWSER_KINDS),
    *(f"{step}.{what}" for step in ("shared", "opened") for what in SHARES),
}
RETURN_DAYS = (1, 7, 30)
MAX_PER_REQUEST = 20

# Playing on your own computer with the real database must not change the real numbers
ENABLED = bool(os.getenv("RENDER")) or SCHEMA != "public"

_waiting: Counter = Counter()
_lock = Lock()


def today() -> date:
    return datetime.now(IST).date()


def count(name: str, day: Optional[date] = None) -> None:
    if ENABLED:
        with _lock:
            _waiting[(day or today(), name)] += 1


def count_online(step: str, is_public: bool) -> None:
    count(f"{step}.{'online_public' if is_public else 'online_friends'}")


def count_player(first_day: Optional[date], days_before: int, from_share: bool) -> None:
    """Called once a day per browser, for its first game of that day."""
    now = today()
    if days_before <= 0:
        count("players.new")
        if from_share:
            count("players.new_from_share")
        return
    count("players.returning")
    # Unknown for people who played before this was counted
    if first_day is None or not 0 < (now - first_day).days <= 400:
        return
    # Saved under the day they first played, to compare with the new players of that day
    if days_before == 1:
        count("came_back.ever", first_day)
    if (now - first_day).days in RETURN_DAYS:
        count(f"came_back.day_{(now - first_day).days}", first_day)


def count_from_browser(names: List[str]) -> None:
    for name in names[:MAX_PER_REQUEST]:
        if name in FROM_BROWSER:
            count(name)


def save_counts() -> int:
    """Adds everything counted since the last time to the database. Counts are kept if that fails."""
    global _waiting
    with _lock:
        saving, _waiting = _waiting, Counter()
    if not saving:
        return 0
    try:
        with database() as conn, conn.cursor() as cur:
            cur.executemany(
                f"insert into {SCHEMA}.play_stats as s (day, name, total) values (%s, %s, %s) "
                "on conflict (day, name) do update set total = s.total + excluded.total",
                [(day, name, total) for (day, name), total in sorted(saving.items())],
            )
        return len(saving)
    except Exception as e:
        with _lock:
            _waiting.update(saving)
        if not isinstance(e, DatabaseUnavailable):
            print(f"[STATS ERROR] Could not save the counts: {type(e).__name__}", flush=True)
        return 0
