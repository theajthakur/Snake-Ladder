import secrets
import time
from concurrent.futures import Future
from dataclasses import dataclass, field
from threading import RLock
from typing import Dict, List, Optional, Tuple
from uuid import uuid4

from app.utils.play_stats import count_online

# A room is deleted after this long without a player checking in or acting.
ROOM_EXPIRY_SECONDS = 300
# A player who is still connected gets this long to roll before losing the turn.
TURN_TIMEOUT_SECONDS = 60
# Browsers slow background tabs down to about one request a minute, so a player
# only counts as away once they have been silent for longer than that.
AWAY_AFTER_SECONDS = 75
# Everyone in a waiting room must have checked in this recently for a stranger to
# be matched with them straight away. Waiting pages check in every few seconds.
READY_WITHIN_SECONDS = 8
# How long the others wait when the current player is away.
AWAY_TURN_TIMEOUT_SECONDS = 15
# Recent rolls kept so clients can replay any they missed between polls.
MAX_RECENT_ROLLS = 12
MAX_RECENT_REACTIONS = 12
REACTION_COOLDOWN_SECONDS = 0.8


@dataclass
class PlayerStatus:
    player_id: str
    name: str
    position: int = 0
    turn_count: int = 0
    is_winner: bool = False
    is_activated: bool = False
    has_left: bool = False
    # Games won in this room, across rematches
    wins: int = 0
    wants_rematch: bool = False
    last_reaction_at: float = 0.0
    # Secret: only ever returned to the player who joined.
    token: str = field(default_factory=lambda: secrets.token_urlsafe(24))
    join_request_id: Optional[str] = None
    # Random ID from the browser, so one person has one place on the leaderboard. Never shown to others.
    leaderboard_key: Optional[str] = None
    last_seen: float = field(default_factory=time.time)


@dataclass
class Roll:
    seq: int
    player_id: str
    value: int
    from_position: int
    to_position: int


@dataclass
class Reaction:
    seq: int
    player_id: str
    reaction: str


@dataclass
class Game:
    game_id: str
    player_statuses: Dict[str,PlayerStatus] = field(default_factory=dict)
    current_turn: str = ""
    player_size: int = 2
    is_public: bool = True
    # Everyone starts on cell 1 instead of needing a 6 to enter
    quick_start: bool = False
    # Goes up by one with every rematch
    round: int = 1
    game_started:bool = False
    winner: Optional[str] = None
    last_roll_value: int = 0
    last_roll_player: str = ""
    # The next roll is an extra one after a 6, and belongs to the same turn
    is_extra_roll: bool = False
    # Set when the winner's score is being saved for the leaderboard
    saved_win: Optional[Future] = None
    recent_rolls: List[Roll] = field(default_factory=list)
    recent_reactions: List[Reaction] = field(default_factory=list)
    last_interaction: float = field(default_factory=time.time)
    turn_started_at: float = field(default_factory=time.time)


games: Dict[str, Game] = {}

# Endpoints run in a thread pool, so anything that changes a game holds this.
games_lock = RLock()

# Totals since the server last started.
stats: Dict[str, int] = {
    "rooms_created": 0,
    "rooms_filled": 0,
    "games_finished": 0,
    "rematches": 0,
    "rooms_expired_waiting": 0,
}


def record(event: str, game: Game) -> None:
    stats[event] += 1
    print(
        f"[STATS] {event} game={game.game_id} size={game.player_size} "
        f"public={game.is_public} total={stats[event]}",
        flush=True,
    )


def normalize_game_id(game_id: str) -> str:
    return game_id.strip().lower()


def get_game(game_id: str) -> Optional[Game]:
    return games.get(normalize_game_id(game_id))


def start_game(player_size: int, is_public: bool = True, quick_start: bool = False) -> Game:
    with games_lock:
        game_id = str(uuid4().hex[:4])
        while game_id in games:
            game_id = str(uuid4().hex[:5])

        size=player_size
        if(size<2): size=2
        if(size>4): size=4

        game = Game(
            game_id=game_id,
            player_size=size,
            is_public=is_public,
            quick_start=quick_start,
        )
        games[game_id] = game
        record("rooms_created", game)
        return game


def place_at_start(game: Game, player: PlayerStatus) -> None:
    player.position = 1 if game.quick_start else 0
    player.is_activated = game.quick_start
    player.turn_count = 0
    player.is_winner = False
    player.wants_rematch = False


def join_game(
    game_id: str, name: str, request_id: Optional[str] = None, leaderboard_key: Optional[str] = None
) -> PlayerStatus:
    with games_lock:
        game = get_game(game_id)

        if game is None:
            raise ValueError("Game not found")

        # A retry of a join that already worked returns the same player.
        if request_id:
            for existing in game.player_statuses.values():
                if existing.join_request_id == request_id:
                    return existing

        if game.winner is not None:
            raise ValueError("Game is already completed")

        if game.game_started or len(game.player_statuses) >= game.player_size:
            raise ValueError("Game is full")

        player = PlayerStatus(
            player_id=str(uuid4()), name=name, join_request_id=request_id, leaderboard_key=leaderboard_key
        )
        place_at_start(game, player)
        game.player_statuses[player.player_id]=player
        game.last_interaction = time.time()

        # Set first player's turn
        if len(game.player_statuses) == 1:
            game.current_turn = player.player_id
        elif len(game.player_statuses)==game.player_size:
            game.game_started=True
            game.turn_started_at = time.time()
            record("rooms_filled", game)
            count_online("started", game.is_public)

        return player


def find_player_by_token(game: Game, token: Optional[str]) -> Optional[PlayerStatus]:
    if not token:
        return None
    for player in game.player_statuses.values():
        if secrets.compare_digest(player.token.encode(), token.encode()):
            return player
    return None


def is_away(player: PlayerStatus, now: float) -> bool:
    return player.has_left or now - player.last_seen > AWAY_AFTER_SECONDS


def advance_turn(game: Game) -> None:
    """Pass the turn on, skipping players who have left or gone away."""
    now = time.time()
    player_ids = list(game.player_statuses.keys())
    start = player_ids.index(game.current_turn)
    order = [player_ids[(start + step) % len(player_ids)] for step in range(1, len(player_ids) + 1)]
    players = game.player_statuses

    game.current_turn = next(
        (pid for pid in order if not is_away(players[pid], now)),
        next((pid for pid in order if not players[pid].has_left), game.current_turn),
    )
    game.turn_started_at = now
    game.is_extra_roll = False


def skip_idle_turn(game: Game) -> None:
    if not game.game_started or game.winner is not None:
        return
    now = time.time()
    current = game.player_statuses[game.current_turn]
    limit = AWAY_TURN_TIMEOUT_SECONDS if is_away(current, now) else TURN_TIMEOUT_SECONDS
    if now - game.turn_started_at > limit:
        advance_turn(game)


def finish_game(game: Game, winner_id: str) -> None:
    game.player_statuses[winner_id].is_winner = True
    game.player_statuses[winner_id].wins += 1
    game.winner = winner_id
    record("games_finished", game)
    # Not when the others left and one player remained
    if game.player_statuses[winner_id].position == 100:
        count_online("finished", game.is_public)


def start_rematch_if_ready(game: Game) -> None:
    """Start the next round once everybody still here has asked for it."""
    if game.winner is None:
        return
    now = time.time()
    staying = {pid: p for pid, p in game.player_statuses.items() if not is_away(p, now)}
    if len(staying) < 2 or not all(p.wants_rematch for p in staying.values()):
        return

    # The player after the winner goes first
    player_ids = list(game.player_statuses)
    after_winner = player_ids.index(game.winner) + 1
    order = player_ids[after_winner:] + player_ids[:after_winner]
    game.current_turn = next(pid for pid in order if pid in staying)

    game.player_statuses = staying
    game.player_size = len(staying)
    for player in staying.values():
        place_at_start(game, player)
    game.winner = None
    game.saved_win = None
    game.is_extra_roll = False
    game.round += 1
    game.recent_rolls = []
    game.last_roll_value = 0
    game.last_roll_player = ""
    game.last_interaction = now
    game.turn_started_at = now
    record("rematches", game)
    count_online("started", game.is_public)


def get_seat(game_id: str, token: str) -> Tuple[Game, PlayerStatus]:
    """The game and the player this token belongs to."""
    game = get_game(game_id)
    if game is None:
        raise ValueError("Game not found")
    player = find_player_by_token(game, token)
    if player is None or player.has_left:
        raise PermissionError("Invalid player token")
    return game, player


def request_rematch(game_id: str, token: str) -> Game:
    with games_lock:
        game, player = get_seat(game_id, token)
        # Asking twice, or just after the next round began, changes nothing
        if game.winner is not None:
            now = time.time()
            player.wants_rematch = True
            player.last_seen = now
            game.last_interaction = now
            start_rematch_if_ready(game)
        return game


def send_reaction(game_id: str, token: str, reaction: str) -> None:
    with games_lock:
        game, player = get_seat(game_id, token)
        now = time.time()
        if now - player.last_reaction_at < REACTION_COOLDOWN_SECONDS:
            return
        player.last_reaction_at = now
        seq = game.recent_reactions[-1].seq + 1 if game.recent_reactions else 1
        game.recent_reactions = [
            *game.recent_reactions,
            Reaction(seq=seq, player_id=player.player_id, reaction=reaction),
        ][-MAX_RECENT_REACTIONS:]


def check_in(game_id: str, token: Optional[str]) -> Optional[Game]:
    """Fetch a game. When a player of that game asks, it also counts as a sign of life."""
    with games_lock:
        game = get_game(game_id)
        if game is None:
            return None
        player = find_player_by_token(game, token)
        if player and not player.has_left:
            now = time.time()
            player.last_seen = now
            if game.winner is None:
                game.last_interaction = now
                skip_idle_turn(game)
            else:
                # An open result screen doesn't keep a finished room alive,
                # but someone who was holding up a rematch may have gone away.
                start_rematch_if_ready(game)
        return game


def leave_game(game_id: str, token: str) -> None:
    with games_lock:
        game = get_game(game_id)
        if game is None:
            raise ValueError("Game not found")
        player = find_player_by_token(game, token)
        if player is None:
            raise PermissionError("Invalid player token")
        if player.has_left:
            return

        if game.winner is not None:
            player.has_left = True
            start_rematch_if_ready(game)
            return

        if not game.game_started:
            # Free the slot for somebody else.
            del game.player_statuses[player.player_id]
            if not game.player_statuses:
                del games[game.game_id]
            elif game.current_turn == player.player_id:
                game.current_turn = next(iter(game.player_statuses))
            return

        player.has_left = True
        remaining = [p for p in game.player_statuses.values() if not p.has_left]
        if len(remaining) == 1:
            finish_game(game, remaining[0].player_id)
        elif game.current_turn == player.player_id:
            advance_turn(game)


def remove_expired_games() -> List[str]:
    with games_lock:
        now = time.time()
        expired = [g for g in games.values() if now - g.last_interaction > ROOM_EXPIRY_SECONDS]
        for game in expired:
            if game.player_statuses and not game.game_started:
                record("rooms_expired_waiting", game)
            del games[game.game_id]
        return [game.game_id for game in expired]


def is_ready_to_play(game: Game) -> bool:
    """True when one more player starts the game and everyone waiting is at their screen."""
    now = time.time()
    players = list(game.player_statuses.values())
    return len(players) == game.player_size - 1 and all(
        now - p.last_seen <= READY_WITHIN_SECONDS for p in players
    )


def list_open_games() -> List[Game]:
    """Public rooms with a free slot and somebody actually waiting in them."""
    with games_lock:
        now = time.time()
        return [
            game for game in games.values()
            if game.is_public
            and not game.game_started
            and any(not is_away(p, now) for p in game.player_statuses.values())
        ]
