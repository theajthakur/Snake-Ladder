import asyncio
import os
from typing import Optional
from fastapi import APIRouter, Header, HTTPException, Request, Response, status
from pydantic import ValidationError
from .utils import throw_dice
from app.utils.game import start_game, join_game, leave_game, request_rematch, send_reaction, check_in, remove_expired_games, list_open_games, is_ready_to_play, get_seat, games, stats
from app.utils.challenge import get_challenge, play_challenge
from app.utils.database import SCHEMA, DatabaseUnavailable, database
from app.utils.leaderboard import public_board, standing
from app.utils.mock_players import dynamic_number
from app.utils.play_stats import count_from_browser, count_player, save_counts
from .schemas import (
    StartGameRequestBody,
    StartGameResponse,
    JoinGameRequestBody,
    JoinGameResponse,
    ThrowDiceRequestBody,
    ThrowDiceResponse,
    LeaveGameRequestBody,
    LeaveGameResponse,
    RematchRequestBody,
    RematchResponse,
    ReactionRequestBody,
    ReactionResponse,
    SystemStatusResponse,
    IndexResponse,
    ErrorResponse,
    GameDetailResponse,
    GameModel,
    OpenRoomInfo,
    LeaderboardResponse,
    GameResultResponse,
    ChallengeResponse,
    ChallengeGuessRequestBody,
    PlayedRequestBody,
    FeedbackRequestBody,
    FeedbackResponse,
    PlayersOnlineResponse,
)

api_router = APIRouter()

async def cleanup_inactive_games():
    while True:
        try:
            await asyncio.sleep(30) # run check every 30 seconds
            for g_id in remove_expired_games():
                print(f"[CLEANUP] Automatically deleted inactive game session {g_id} (no activity for 5 minutes)")
        except Exception as e:
            print(f"[CLEANUP ERROR] Failed cleaning inactive games: {e}")

@api_router.on_event("startup")
async def startup_event():
    asyncio.create_task(cleanup_inactive_games())
    asyncio.create_task(save_counts_regularly())


SAVE_COUNTS_SECONDS = 300


async def save_counts_regularly():
    while True:
        await asyncio.sleep(SAVE_COUNTS_SECONDS)
        await asyncio.to_thread(save_counts)


@api_router.on_event("shutdown")
async def shutdown_event():
    await asyncio.to_thread(save_counts)


COUNTED_ORIGINS = {"https://www.snakeladder.me", "https://snakeladder.me", "http://localhost:3000"}


@api_router.post(
    "/played",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Count a game, share or player",
    description="Adds to the daily totals. The body is JSON sent as plain text, which browsers can send in the background.",
    tags=["System"]
)
async def played_endpoint(request: Request, origin: Optional[str] = Header(None)):
    body = await request.body()
    # Anything unexpected is ignored: nobody is waiting for an answer
    if origin in COUNTED_ORIGINS and len(body) < 2000:
        try:
            played = PlayedRequestBody.model_validate_json(body)
        except ValidationError:
            return Response(status_code=status.HTTP_204_NO_CONTENT)
        count_from_browser(played.counts)
        if played.player:
            count_player(played.player.first, played.player.days_before, played.player.from_share)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@api_router.post(
    "/feedback",
    response_model=FeedbackResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save player feedback",
    description="Stores player feedback or feature suggestions submitted after a game.",
    tags=["System"]
)
def submit_feedback_endpoint(request: FeedbackRequestBody):
    try:
        with database() as conn:
            conn.execute(
                f"insert into {SCHEMA}.feedback (message, mode) values (%s, %s)",
                (request.message, request.mode),
            )
    except DatabaseUnavailable as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Feedback is temporarily unavailable. Please try again later.",
        ) from e
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not save your feedback right now. Please try again.",
        ) from e
    return {"message": "Thank you for your feedback!"}

@api_router.get(
    "/",
    response_model=IndexResponse,
    summary="Get root status",
    description="Returns a welcome message to confirm the backend routing is functional.",
    tags=["System"]
)
def index():
    return {"message": "Hello World"}


@api_router.post(
    "/start-game",
    response_model=StartGameResponse,
    responses={
        status.HTTP_400_BAD_REQUEST: {
            "model": ErrorResponse,
            "description": "Invalid initialization parameters (e.g. invalid player size)."
        }
    },
    summary="Start a new game lobby",
    description="Creates a new Game instance with the specified maximum player size.",
    response_description="Returns game details confirming it has been successfully started.",
    tags=["Game Management"]
)
def start_game_endpoint(request: StartGameRequestBody):
    try:
        game = start_game(request.player_size, request.is_public, request.quick_start)

        return {
            "message": "Game started",
            "game_id": game.game_id,
            "player_size": game.player_size,
        }
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@api_router.post(
    "/join-game",
    response_model=JoinGameResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "The requested game ID was not found."
        },
        status.HTTP_400_BAD_REQUEST: {
            "model": ErrorResponse,
            "description": "The game lobby is full or other validation error."
        }
    },
    summary="Join an existing game",
    description="Adds a new player token/session to the specified game lobby.",
    response_description="Returns the player status of the newly joined player.",
    tags=["Game Management"]
)
def join_game_endpoint(request: JoinGameRequestBody):
    try:
        game = join_game(request.game_id, request.name, request.request_id, request.leaderboard_id)
        return {
            "message": "Game joined",
            "game": game,
        }
    except ValueError as e:
        error_msg = str(e)
        if "not found" in error_msg.lower():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=error_msg
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )


@api_router.post(
    "/throw-dice",
    response_model=ThrowDiceResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "The specified game ID or player ID does not exist."
        },
        status.HTTP_403_FORBIDDEN: {
            "model": ErrorResponse,
            "description": "The player token is missing or does not match the player."
        },
        status.HTTP_400_BAD_REQUEST: {
            "model": ErrorResponse,
            "description": "Invalid turn or other dice rolling error."
        }
    },
    summary="Throw the dice",
    description="Rolls a dice for the designated player and advances their position on the game board.",
    response_description="Returns result of the roll, including new position and the next player's turn.",
    tags=["Gameplay"]
)
def throw_dice_endpoint(request: ThrowDiceRequestBody):
    try:
        game = throw_dice(request.game_id, request.player_id, request.player_token)
        return {
            "message": "Dice thrown",
            "game": game
        }
    except PermissionError as e:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(e)
        )
    except ValueError as e:
        error_msg = str(e)
        if "invalid game_id" in error_msg.lower() or "invalid player_id" in error_msg.lower():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=error_msg
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )


@api_router.post(
    "/leave-game",
    response_model=LeaveGameResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "The requested game ID was not found."
        },
        status.HTTP_403_FORBIDDEN: {
            "model": ErrorResponse,
            "description": "The player token does not belong to this game."
        }
    },
    summary="Leave a game",
    description="Frees the slot in a waiting lobby, or drops out of a running game. If one player remains, they win.",
    tags=["Game Management"]
)
def leave_game_endpoint(request: LeaveGameRequestBody):
    try:
        leave_game(request.game_id, request.player_token)
        return {"message": "Left game"}
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@api_router.post(
    "/rematch",
    response_model=RematchResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "The requested game ID was not found."
        },
        status.HTTP_403_FORBIDDEN: {
            "model": ErrorResponse,
            "description": "The player token does not belong to this game."
        }
    },
    summary="Ask for a rematch",
    description="Marks the player as ready. The next round starts in the same room once everyone still there has asked.",
    tags=["Gameplay"]
)
def rematch_endpoint(request: RematchRequestBody):
    try:
        game = request_rematch(request.game_id, request.player_token)
        return {"message": "Rematch requested", "started": game.winner is None}
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@api_router.post(
    "/react",
    response_model=ReactionResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "The requested game ID was not found."
        },
        status.HTTP_403_FORBIDDEN: {
            "model": ErrorResponse,
            "description": "The player token does not belong to this game."
        }
    },
    summary="Send an emoji reaction",
    description="Shows one of five fixed reactions to everyone in the room. Reactions sent too quickly are ignored.",
    tags=["Gameplay"]
)
def react_endpoint(request: ReactionRequestBody):
    try:
        send_reaction(request.game_id, request.player_token, request.reaction)
        return {"message": "Reaction sent"}
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@api_router.get(
    "/test",
    response_model=SystemStatusResponse,
    summary="Get system health check status",
    description="Fetches metrics about memory usage, active game instances, and players.",
    response_description="Returns a health report with system metrics.",
    tags=["System"]
)
def status_app():
    import os
    try:
        import psutil
        process = psutil.Process(os.getpid())
        mem_mb = round(process.memory_info().rss / (1024 * 1024), 2)
    except Exception:
        mem_mb = 0.0

    total_games = len(games)
    active_games = 0
    completed_games = 0
    total_players = 0

    for game in list(games.values()):
        total_players += len(game.player_statuses)
        if game.winner is not None:
            completed_games += 1
        elif game.game_started:
            active_games += 1

    return {
        "status": "healthy",
        "total_games": total_games,
        "active_games": active_games,
        "completed_games": completed_games,
        "total_players": total_players,
        "memory_usage_mb": mem_mb,
        "totals": stats
    }


@api_router.get(
    "/game-state",
    response_model=GameModel,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "Game ID not found."
        }
    },
    summary="Get game state for a session",
    description="Returns the full current state of a specific game session.",
    tags=["Game Management"]
)
def game_state_endpoint(game_id: str, x_player_token: Optional[str] = Header(None)):
    game = check_in(game_id, x_player_token)
    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found"
        )
    return game


@api_router.get(
    "/game-detail",
    response_model=GameDetailResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "Game ID not found."
        }
    },
    summary="Get game details for waiting lobby",
    description="Returns list of players joined, game size, and game ID.",
    tags=["Game Management"]
)
def game_detail_endpoint(game_id: str, x_player_token: Optional[str] = Header(None)):
    game = check_in(game_id, x_player_token)
    if not game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found"
        )
    
    players_list = []
    for player in list(game.player_statuses.values()):
        players_list.append({
            "name": player.name,
            "id": player.player_id
        })
        
    return {
        "game_id": game.game_id,
        "players": players_list,
        "game_size": game.player_size
    }

@api_router.get(
    "/game/open-rooms",
    response_model=list[OpenRoomInfo],
    summary="List open game rooms",
    description="Returns details for all active game lobbies that are not yet full.",
    tags=["Game Management"]
)
def get_open_rooms():
    open_rooms = []
    for game in list_open_games():
        player_names = [player.name for player in list(game.player_statuses.values())]
        open_rooms.append({
            "gameId": game.game_id,
            "game_id": game.game_id,
            "players": player_names,
            "player_count": len(player_names),
            "game_size": game.player_size,
            "ready": is_ready_to_play(game)
        })
    return open_rooms


@api_router.get(
    "/leaderboard",
    response_model=LeaderboardResponse,
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ErrorResponse,
            "description": "The leaderboard database is not available."
        }
    },
    summary="Daily and monthly leaderboards",
    description="The 20 fastest online wins of the day in India, and the best daily winners of the month.",
    tags=["Leaderboard"]
)
def leaderboard_endpoint(x_leaderboard_id: Optional[str] = Header(None)):
    try:
        return public_board(x_leaderboard_id)
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The leaderboard is not available") from e


@api_router.get(
    "/game-result",
    response_model=GameResultResponse,
    responses={
        status.HTTP_404_NOT_FOUND: {
            "model": ErrorResponse,
            "description": "The requested game ID was not found, or the game is still running."
        },
        status.HTTP_403_FORBIDDEN: {
            "model": ErrorResponse,
            "description": "The player token does not belong to this game."
        },
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": ErrorResponse,
            "description": "The leaderboard database is not available."
        }
    },
    summary="A finished game on the leaderboard",
    description="How the winner's turns compare with today's leaderboard, for a player of that game.",
    tags=["Leaderboard"]
)
def game_result_endpoint(game_id: str, x_player_token: Optional[str] = Header(None)):
    try:
        game, player = get_seat(game_id, x_player_token)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    winner = game.player_statuses.get(game.winner or "")
    if winner is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="The game is not finished")
    turns = winner.turn_count
    saved_win = game.saved_win
    try:
        counted = saved_win.result(timeout=8) if saved_win else False
        return {"counted": counted, "turns": turns, **standing(player.leaderboard_key)}
    except (DatabaseUnavailable, TimeoutError) as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The leaderboard is not available") from e


CHALLENGE_ERRORS = {
    status.HTTP_503_SERVICE_UNAVAILABLE: {
        "model": ErrorResponse,
        "description": "The challenge database is not available."
    }
}


@api_router.get(
    "/challenge",
    response_model=ChallengeResponse,
    responses=CHALLENGE_ERRORS,
    summary="Today's challenge",
    description="Your guess and streak. The dice are only included once you have guessed.",
    tags=["Daily challenge"]
)
def challenge_endpoint(x_challenge_token: Optional[str] = Header(None)):
    try:
        return get_challenge(x_challenge_token)
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The daily challenge is not available") from e


@api_router.post(
    "/challenge",
    response_model=ChallengeResponse,
    responses=CHALLENGE_ERRORS,
    summary="Guess today's number of turns",
    description="One guess per player and day. Sending another one returns the first.",
    tags=["Daily challenge"]
)
def challenge_guess_endpoint(request: ChallengeGuessRequestBody):
    try:
        return play_challenge(request.guess, request.token)
    except DatabaseUnavailable as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="The daily challenge is not available") from e


@api_router.get(
    "/daily-player-online",
    response_model=PlayersOnlineResponse,
    summary="People playing now",
    description="A test number while MODE=DEV. Otherwise null, until real players are counted here.",
    tags=["Daily challenge"]
)
def daily_player_online_endpoint():
    return {"online": dynamic_number() if os.getenv("MODE") == "DEV" else None}
