"""
The daily challenge: everyone gets the same dice, and guesses how many turns the game takes.

Nothing about it can be changed from a browser. The dice are random numbers kept in the database, they are
only sent once a guess is stored, and streaks are counted here. A player is known by a secret token. The
browser keeps the token and the database keeps only its hash.
"""
import hashlib
import secrets
from datetime import date, timedelta
from typing import List, Optional, Tuple

from app.utils import leaderboard
from app.utils.database import SCHEMA, DatabaseUnavailable, database
from app.utils.store import LADDERS, SNAKES

# Games outside this range are thrown away, so that a challenge takes about a minute
MIN_TURNS = 8
MAX_TURNS = 30
# Comparing a player with a handful of others says nothing
MIN_PLAYS_TO_COMPARE = 20

_JUMPS = {**SNAKES, **LADDERS}


def play_out(dice: List[int]) -> Tuple[List[dict], int]:
    """Every move of a one-player game from square 1, and how many turns it took."""
    square, turns, extra = 1, 0, False
    moves = []
    for value in dice:
        if not extra:
            turns += 1
        target = square + value
        end = square if target > 100 else _JUMPS.get(target, target)
        moves.append({"value": value, "from_position": square, "to_position": end})
        square = end
        extra = value == 6
        if square == 100:
            break
    return moves, turns


def new_dice() -> List[int]:
    while True:
        dice = [secrets.randbelow(6) + 1 for _ in range(MAX_TURNS * 2)]
        moves, turns = play_out(dice)
        if moves[-1]["to_position"] == 100 and MIN_TURNS <= turns <= MAX_TURNS:
            return dice[:len(moves)]


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _find_player(conn, token: Optional[str]) -> Optional[tuple]:
    if not token:
        return None
    return conn.execute(
        f"select id, last_day, streak, best_streak, played from {SCHEMA}.challenge_players where token_hash = %s",
        (_hash(token),),
    ).fetchone()


def _dice_of(conn, day: date) -> List[int]:
    row = conn.execute(f"select dice from {SCHEMA}.challenges where day = %s", (day,)).fetchone()
    if row is None:
        # Two servers may do this at once: the first one wins, and both read the same dice
        conn.execute(
            f"insert into {SCHEMA}.challenges (day, dice) values (%s, %s) on conflict do nothing",
            (day, "".join(map(str, new_dice()))),
        )
        row = conn.execute(f"select dice from {SCHEMA}.challenges where day = %s", (day,)).fetchone()
    return [int(value) for value in row[0]]


def _view(conn, day: date, player: Optional[tuple]) -> dict:
    view = {
        "day": day, "min_guess": MIN_TURNS, "max_guess": MAX_TURNS,
        "guess": None, "turns": None, "rolls": None, "closer_than": None,
        "streak": 0, "best_streak": 0, "played": 0,
    }
    if player is None:
        return view
    player_id, last_day, streak, best_streak, played = player
    # A missed day ends the streak, even before the next game shows it
    view.update(streak=streak if last_day >= day - timedelta(days=1) else 0, best_streak=best_streak, played=played)

    mine = conn.execute(
        f"select guess from {SCHEMA}.challenge_plays where day = %s and player_id = %s", (day, player_id)
    ).fetchone()
    if mine is None:
        return view
    moves, turns = play_out(_dice_of(conn, day))
    view.update(guess=mine[0], turns=turns, rolls=moves)

    total, further = conn.execute(
        f"select count(*), count(*) filter (where abs(guess - %s) > %s) from {SCHEMA}.challenge_plays where day = %s",
        (turns, abs(mine[0] - turns), day),
    ).fetchone()
    if total >= MIN_PLAYS_TO_COMPARE:
        view["closer_than"] = round(100 * further / (total - 1))
    return view


def _today() -> date:
    return leaderboard.now_ist().date()


def _run(action):
    try:
        with database() as conn:
            return action(conn)
    except DatabaseUnavailable:
        raise
    except Exception as e:
        print(f"[CHALLENGE ERROR] {type(e).__name__}", flush=True)
        raise DatabaseUnavailable("The database did not answer") from e


def get_challenge(token: Optional[str]) -> dict:
    """Today's challenge. The dice are included only for a player who has already guessed."""
    return _run(lambda conn: _view(conn, _today(), _find_player(conn, token)))


def play_challenge(guess: int, token: Optional[str]) -> dict:
    """Stores the guess, counts the day for the streak and shows the dice. A second guess changes nothing."""
    day = _today()

    def play(conn) -> dict:
        new_token = None
        player = _find_player(conn, token)
        if player is None:
            new_token = secrets.token_urlsafe(32)
            player_id = conn.execute(
                f"insert into {SCHEMA}.challenge_players (token_hash, last_day, streak, best_streak, played) "
                "values (%s, %s, 0, 0, 0) returning id",
                (_hash(new_token), day),
            ).fetchone()[0]
        else:
            player_id = player[0]

        added = conn.execute(
            f"insert into {SCHEMA}.challenge_plays (day, player_id, guess) values (%s, %s, %s) on conflict do nothing",
            (day, player_id, guess),
        ).rowcount
        if added:
            conn.execute(
                f"""
                update {SCHEMA}.challenge_players set
                    streak = case when last_day = %(yesterday)s then streak + 1 else 1 end,
                    best_streak = greatest(best_streak, case when last_day = %(yesterday)s then streak + 1 else 1 end),
                    played = played + 1,
                    last_day = %(day)s
                where id = %(id)s
                """,
                {"yesterday": day - timedelta(days=1), "day": day, "id": player_id},
            )
        return {**_view(conn, day, _find_player(conn, new_token or token)), "token": new_token}

    return _run(play)
