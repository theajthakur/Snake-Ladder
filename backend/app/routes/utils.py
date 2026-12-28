import random
import secrets
import time
from typing import Optional
from app.utils.game import Roll, MAX_RECENT_ROLLS, advance_turn, finish_game, games_lock, get_game
from app.utils.leaderboard import save_win_later
from app.utils.store import SNAKES,LADDERS


def throw_dice(game_id, player_id, player_token: Optional[str] = None, favour: bool = False):
    with games_lock:
        return _throw_dice(game_id, player_id, player_token, favour)

def _throw_dice(game_id, player_id, player_token, favour):
    game=get_game(game_id)
    if not game:
        raise ValueError("Invalid game_id")
    if game.winner is not None:
        raise ValueError("Game is already completed")
        
    player=game.player_statuses.get(player_id)
    if not player:
        raise ValueError("Invalid player_id")
    
    # player_id is visible to everyone in the room, so the secret token proves who is rolling
    if not player_token or not secrets.compare_digest(player.token.encode(), player_token.encode()):
        raise PermissionError("Invalid player token")

    if not game.game_started:
        raise ValueError("Game has not started yet")

    if game.current_turn!=player_id:
        raise ValueError("Invalid turn")

    val=dice(favour)
    old_position=player.position
    now=time.time()
    game.last_interaction = now
    player.last_seen = now

    # Turns are counted from the moment a player enters the board. Extra rolls after a 6 are part of the turn.
    if not game.is_extra_roll and (player.is_activated or val==6):
        player.turn_count += 1

    if val==6 and not player.is_activated:
        player.is_activated = True
        player.position = 1

    elif player.is_activated:
        destination=player.position + val
        if(destination<=100):
            player.position = process_movement(destination)
            if(destination==100):
                finish_game(game, player_id)
                if has_real_rival(game, player):
                    game.saved_win = save_win_later(player.name, player.leaderboard_key, player.turn_count, game.player_size)
        else:
            pass
    
    game.last_roll_value = val
    game.last_roll_player = player_id

    seq = game.recent_rolls[-1].seq + 1 if game.recent_rolls else 1
    game.recent_rolls = [
        *game.recent_rolls,
        Roll(seq=seq, player_id=player_id, value=val, from_position=old_position, to_position=player.position),
    ][-MAX_RECENT_ROLLS:]

    if val==6 and game.winner is None:
        # A 6 gives another roll, with the full time to make it
        game.is_extra_roll = True
        game.turn_started_at = now
    else:
        advance_turn(game)
    next_idx = list(game.player_statuses.keys()).index(game.current_turn)

    return {
        "value": val,
        "position": player.position,
        "seq": seq,
        "turn": str(next_idx + 1)
    }

def has_real_rival(game, winner):
    """False when every seat was taken from the same browser, which would make winning too easy."""
    return any(
        p.leaderboard_key is None or p.leaderboard_key != winner.leaderboard_key
        for p in game.player_statuses.values() if p is not winner
    )

def dice(favour:bool=False):
    if favour:
        # 6 has probability 1/3
        return random.choices(
            population=[1, 2, 3, 4, 5, 6],
            weights=[2, 2, 2, 2, 2, 5],  # total = 15, so P(6)=5/15=1/3
            k=1,
        )[0]

    return random.randint(1, 6)

def process_movement(destination:int):
    bite=SNAKES.get(destination)
    if bite:
        return bite
    ladder=LADDERS.get(destination)
    if ladder:
        return ladder
    return destination