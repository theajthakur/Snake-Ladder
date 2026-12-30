from datetime import date
from pydantic import BaseModel, Field, StringConstraints
from typing import Annotated, Dict, Literal, Optional

class ErrorResponse(BaseModel):
    detail: str = Field(..., description="Detailed description of the error", examples=["Game not found"])

class StartGameRequestBody(BaseModel):
    player_size: int = Field(
        ...,
        description="Number of players for the game. Must be between 2 and 4.",
        ge=2,
        le=4,
        examples=[2]
    )
    is_public: bool = Field(
        True,
        description="Whether the game is public or private",
        examples=[True]
    )
    quick_start: bool = Field(
        False,
        description="Start everyone on cell 1 instead of needing a 6 to enter the board",
        examples=[True]
    )

class StartGameResponse(BaseModel):
    message: str = Field(..., description="Success message confirming the game started", examples=["Game started"])
    game_id: str = Field(..., description="The unique identifier of the created game", examples=["550e8400-e29b-41d4-a716-446655440000"])
    player_size: int = Field(..., description="The player limit of this game session", examples=[2])

class JoinGameRequestBody(BaseModel):
    game_id: str = Field(..., description="The unique ID of the game to join", max_length=64, examples=["a1b2"])
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20)] = Field(..., description="The name of the player", examples=["VijayAlpha"])
    request_id: Optional[str] = Field(None, description="Client-generated ID that makes retrying a join safe", max_length=64)
    leaderboard_id: Optional[str] = Field(None, description="Random ID kept by the browser, used to give each player one place on the leaderboard", max_length=64)

class PlayerStatusModel(BaseModel):
    player_id: str = Field(..., description="Unique ID of the player", examples=["7a5d3f82-3d84-482a-a92c-63cf3a908a8f"])
    name: str = Field(..., description="The nickname of the player", examples=["VijayAlpha"])
    position: int = Field(..., description="Current square/position of the player on the board (0-100)", examples=[0])
    turn_count: int = Field(..., description="Turns taken since entering the board. Extra rolls after a 6 are part of the same turn.", examples=[0])
    is_winner: bool = Field(..., description="Whether this player has won the game", examples=[False])
    is_activated: bool = Field(..., description="Whether the player has rolled a 6 to activate and start moving", examples=[False])
    has_left: bool = Field(False, description="Whether the player has left the game", examples=[False])
    wins: int = Field(0, description="Games this player has won in this room, across rematches", examples=[1])
    wants_rematch: bool = Field(False, description="Whether the player has asked for a rematch", examples=[False])

class JoinedPlayerModel(PlayerStatusModel):
    token: str = Field(..., description="Secret that proves this player's identity. Only returned to the player who joined.")

class JoinGameResponse(BaseModel):
    message: str = Field(..., description="Success message confirming player joined", examples=["Game joined"])
    game: JoinedPlayerModel = Field(..., description="The status details of the joined player")

class ThrowDiceRequestBody(BaseModel):
    game_id: str = Field(..., description="The ID of the active game session", examples=["550e8400-e29b-41d4-a716-446655440000"])
    player_id: str = Field(..., description="The ID of the player rolling the dice", examples=["7a5d3f82-3d84-482a-a92c-63cf3a908a8f"])
    player_token: Optional[str] = Field(None, description="The secret token returned when the player joined", max_length=128)

class LeaveGameRequestBody(BaseModel):
    game_id: str = Field(..., description="The ID of the game to leave", max_length=64)
    player_token: str = Field(..., description="The secret token returned when the player joined", max_length=128)

class LeaveGameResponse(BaseModel):
    message: str = Field(..., description="Success message", examples=["Left game"])

class RematchRequestBody(BaseModel):
    game_id: str = Field(..., description="The ID of the finished game", max_length=64)
    player_token: str = Field(..., description="The secret token returned when the player joined", max_length=128)

class RematchResponse(BaseModel):
    message: str = Field(..., description="Success message", examples=["Rematch requested"])
    started: bool = Field(..., description="Whether the next round has started")

class ReactionRequestBody(BaseModel):
    game_id: str = Field(..., description="The ID of the game", max_length=64)
    player_token: str = Field(..., description="The secret token returned when the player joined", max_length=128)
    # Must match REACTIONS in frontend/lib/reactions.ts
    reaction: Literal["laugh", "clap", "wow", "cry", "fire"] = Field(..., description="Which reaction to send")

class ReactionResponse(BaseModel):
    message: str = Field(..., description="Success message", examples=["Reaction sent"])

class ReactionModel(BaseModel):
    seq: int = Field(..., description="Increases by one with every reaction in the room")
    player_id: str = Field(..., description="The player who reacted")
    reaction: str = Field(..., description="Which reaction was sent")

class RollModel(BaseModel):
    seq: int = Field(..., description="Increases by one with every roll in the game")
    player_id: str = Field(..., description="The player who rolled")
    value: int = Field(..., description="The value rolled (1 to 6)")
    from_position: int = Field(..., description="Position before the roll")
    to_position: int = Field(..., description="Position after the roll, including any snake or ladder")

class ThrowDiceResult(BaseModel):
    value: int = Field(..., description="The value of the rolled dice (1 to 6)", examples=[6])
    position: int = Field(..., description="The new position of the player after movement/snakes/ladders", examples=[1])
    seq: int = Field(..., description="Sequence number of this roll within the game", examples=[1])
    turn: str = Field(..., description="The player ID whose turn it is next", examples=["7a5d3f82-3d84-482a-a92c-63cf3a908a8f"])

class ThrowDiceResponse(BaseModel):
    message: str = Field(..., description="Success message confirming dice roll", examples=["Dice thrown"])
    game: ThrowDiceResult = Field(..., description="The details of the dice throw and resultant state")

class GameModel(BaseModel):
    game_id: str = Field(..., description="Unique game session ID", examples=["550e8400-e29b-41d4-a716-446655440000"])
    player_statuses: Dict[str, PlayerStatusModel] = Field(..., description="Map of player ID to their status")
    current_turn: str = Field(..., description="The player ID who has the current turn", examples=["7a5d3f82-3d84-482a-a92c-63cf3a908a8f"])
    player_size: int = Field(..., description="Total players allowed in the game", examples=[2])
    game_started: bool = Field(..., description="Whether the game has started (lobby is full)", examples=[True])
    winner: Optional[str] = Field(None, description="The player ID of the winner, if game is finished", examples=["7a5d3f82-3d84-482a-a92c-63cf3a908a8f"])
    last_roll_value: int = Field(0, description="The value of the last dice roll")
    last_roll_player: str = Field("", description="The player ID who made the last roll")
    is_extra_roll: bool = Field(False, description="The current player rolled a 6 and may roll again")
    recent_rolls: list[RollModel] = Field(default_factory=list, description="The latest rolls, oldest first")
    recent_reactions: list[ReactionModel] = Field(default_factory=list, description="The latest reactions, oldest first")
    round: int = Field(1, description="Goes up by one with every rematch")
    quick_start: bool = Field(False, description="Whether everyone starts on cell 1")

class SystemStatusResponse(BaseModel):
    status: str = Field(..., description="System status", examples=["healthy"])
    total_games: int = Field(..., description="Total game sessions in memory", examples=[5])
    active_games: int = Field(..., description="Lobbies currently in progress", examples=[2])
    completed_games: int = Field(..., description="Completed game sessions", examples=[1])
    total_players: int = Field(..., description="Total registered players", examples=[12])
    memory_usage_mb: float = Field(..., description="Current memory usage in MB", examples=[42.5])
    totals: Dict[str, int] = Field(default_factory=dict, description="Room and game totals since the server last started")

class IndexResponse(BaseModel):
    message: str = Field(..., description="Welcome message", examples=["Hello World"])

class GamePlayerInfo(BaseModel):
    name: str = Field(..., description="The name of the player", examples=["Player 1"])
    id: str = Field(..., description="The index key from 1-4", examples=["1"])

class GameDetailResponse(BaseModel):
    game_id: str = Field(..., description="The unique session ID", examples=["550e8400-e29b-41d4-a716-446655440000"])
    players: list[GamePlayerInfo] = Field(..., description="List of players currently in this game")
    game_size: int = Field(..., description="The maximum player capacity", examples=[2])

class OpenRoomInfo(BaseModel):
    gameId: str = Field(..., description="The unique session ID", examples=["550e8400-e29b-41d4-a716-446655440000"])
    game_id: str = Field(..., description="The unique session ID (snake_case)", examples=["550e8400-e29b-41d4-a716-446655440000"])
    players: list[str] = Field(..., description="List of participated player names", examples=[["VijayAlpha"]])
    player_count: int = Field(..., description="Current count of joined players", examples=[1])
    game_size: int = Field(..., description="Maximum room capacity", examples=[2])
    ready: bool = Field(False, description="Whether one more player starts the game right away")

class LeaderboardEntry(BaseModel):
    rank: int = Field(..., description="Place on the board, from 1")
    name: Optional[str] = Field(None, description="Nickname, or nothing for an open place with a score to beat", examples=["VijayAlpha"])
    turns: int = Field(..., description="Turns taken to win", examples=[28])
    is_you: bool = Field(False, description="Whether this is the player who asked")

class MonthlyEntry(BaseModel):
    rank: int = Field(..., description="Place on the board, from 1")
    name: str = Field(..., description="Nickname", examples=["VijayAlpha"])
    turns: int = Field(..., description="Turns taken to win", examples=[21])
    day: date = Field(..., description="The day of the win")
    is_you: bool = Field(False, description="Whether this is the player who asked")

class LeaderboardResponse(BaseModel):
    locked: bool = Field(..., description="Today's board is hidden, and yesterday's is shown instead")
    opens_at_hour: int = Field(..., description="Hour, in India, when today's board appears")
    day: date = Field(..., description="The day the entries belong to, in India")
    entries: list[LeaderboardEntry] = Field(..., description="The 20 fastest wins of the day")
    month: date = Field(..., description="First day of the month shown in the monthly board")
    monthly: list[MonthlyEntry] = Field(..., description="The best of the daily winners this month")
    last_month: date = Field(..., description="First day of the month before")
    champions: list[MonthlyEntry] = Field(..., description="The top 3 of the month before")

class GameResultResponse(BaseModel):
    counted: bool = Field(..., description="Whether this win was saved for the leaderboard")
    turns: Optional[int] = Field(None, description="Turns the winner took")
    locked: bool = Field(..., description="Today's board is still hidden")
    rank: Optional[int] = Field(None, description="Your place today, if you are in the top 20")
    best_turns: Optional[int] = Field(None, description="Your fastest win today")
    first_turns: Optional[int] = Field(None, description="Turns of the first place today")
    last_turns: Optional[int] = Field(None, description="Turns of the last place in the top 20")

class ChallengeMove(BaseModel):
    value: int = Field(..., description="The value rolled (1 to 6)")
    from_position: int = Field(..., description="Position before the roll")
    to_position: int = Field(..., description="Position after the roll, including any snake or ladder")

class ChallengeResponse(BaseModel):
    day: date = Field(..., description="The day of this challenge, in India")
    min_guess: int = Field(..., description="Fewest turns a challenge game can take")
    max_guess: int = Field(..., description="Most turns a challenge game can take")
    guess: Optional[int] = Field(None, description="Your guess, once you have made it")
    turns: Optional[int] = Field(None, description="How many turns the game takes. Only sent after your guess.")
    rolls: Optional[list[ChallengeMove]] = Field(None, description="The whole game. Only sent after your guess.")
    closer_than: Optional[int] = Field(None, description="Percentage of today's other players whose guess was further off")
    streak: int = Field(..., description="Days in a row you have played")
    best_streak: int = Field(..., description="Your longest streak")
    played: int = Field(..., description="Challenges you have played")
    token: Optional[str] = Field(None, description="Your secret, sent once after your first guess")

class ChallengeGuessRequestBody(BaseModel):
    guess: int = Field(..., description="How many turns you think the game takes", ge=8, le=30)
    token: Optional[str] = Field(None, description="The secret from your first guess", max_length=128)


class PlayedPlayer(BaseModel):
    first: Optional[date] = Field(None, description="The first day this browser played")
    days_before: int = Field(0, ge=0, description="Number of earlier days it played on")
    from_share: bool = False


class PlayedRequestBody(BaseModel):
    counts: list[str] = Field(default_factory=list)
    player: Optional[PlayedPlayer] = None


class FeedbackRequestBody(BaseModel):
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)] = Field(
        ..., description="Feedback or feature suggestion from the player"
    )
    mode: Optional[Literal["offline", "computer", "online"]] = Field(
        None, description="Which game mode the player just finished"
    )


class FeedbackResponse(BaseModel):
    message: str = Field(..., description="Confirmation message", examples=["Thank you for your feedback!"])


class PlayersOnlineResponse(BaseModel):
    online: Optional[int] = Field(None, description="People playing now, or null when it isn't known", examples=[27823])
