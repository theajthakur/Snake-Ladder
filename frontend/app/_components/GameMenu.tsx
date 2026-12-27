'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import PlayerToken from '@/app/_components/PlayerToken'
import GamingButton from '@/app/_components/GamingButton'
import GamingModeButton from '@/app/_components/GamingModeButton'
import OfflineSetup from '@/app/_components/OfflineSetup'
import InviteShare from '@/app/_components/InviteShare'
import QuickStartToggle from '@/app/_components/QuickStartToggle'
import { Globe, AlertTriangle, RotateCw } from 'lucide-react'
import { PLAYERS } from '@/app/data/players'
import { createBotGame, createNewGame, saveGameState, type GamePlayer } from '@/app/_store/gameStore'
import {
  startGame,
  joinGame,
  joinWaitingPlayer,
  leaveGame,
  isGameGone,
  getGameDetail,
  getOpenRooms,
  type GamePlayerInfo,
  type OpenRoomInfo,
} from '@/lib/game'
import { savePlayerToken } from '@/lib/playerSession'
import { trackEvent } from '@/lib/analytics'

const COUNT_OPTIONS = [1, 2, 3, 4] as const

const GAMING_NAMES = [
  'AlphaLobo', 'BetaSnake', 'PixelMax', 'NeoClimber',
  'ApexRoller', 'CyberFang', 'DoomLadder', 'HyperStep',
  'OmegaRider', 'SonicCube', 'Toxico', 'SkyHigh',
  'NovaRacer', 'DeltaDash', 'RogueDie', 'VoltGrip'
]

/** The home page menu: play now, set up a local game, or create and join online rooms. */
export default function GameMenu() {
  const router = useRouter()

  // Wizard state: 0=Welcome, 2=OfflineConfig, 3=OnlineChoice, 4=CreateRoom, 5=JoinRoom, 6=WaitingRoom
  const [step, setStep] = useState<number>(0)

  // Offline State
  const [selectedCount, setSelectedCount] = useState<number>(2)
  // Shared by local games and online rooms
  const [quickStart, setQuickStart] = useState(true)
  const [names, setNames] = useState<string[]>(['', '', '', ''])

  // Online Config State
  const [onlineName, setOnlineName] = useState<string>(() => {
    const randomIdx = Math.floor(Math.random() * GAMING_NAMES.length);
    return GAMING_NAMES[randomIdx];
  })
  const [onlineSize, setOnlineSize] = useState<number>(2)
  const [onlineIsPublic, setOnlineIsPublic] = useState<boolean>(false)
  const [joinRoomId, setJoinRoomId] = useState<string>('')

  // Open Lobbies State
  const [openRooms, setOpenRooms] = useState<OpenRoomInfo[]>([])
  const [loadingRooms, setLoadingRooms] = useState<boolean>(false)

  const loadOpenRooms = async () => {
    setLoadingRooms(true)
    try {
      const rooms = await getOpenRooms()
      setOpenRooms(rooms)
    } catch (err) {
      console.error('Failed to load open rooms:', err)
    } finally {
      setLoadingRooms(false)
    }
  }

  useEffect(() => {
    if (step === 5) {
      loadOpenRooms()
    }
  }, [step])

  const handleDirectJoin = async (targetGameId: string) => {
    if (!onlineName.trim()) {
      setErrorMsg('Please enter your nickname.')
      return
    }
    setErrorMsg(null)
    setLoading(true)
    try {
      const joinRes = await joinGame(targetGameId, onlineName.trim())
      const pId = joinRes.game.player_id
      const gId = targetGameId
      const token = joinRes.game.token ?? ''
      savePlayerToken(gId, pId, token)
      trackEvent('room_joined', { source: 'open_list' })

      localStorage.setItem('gameId', gId)
      localStorage.setItem('curPlayerId', pId)
      localStorage.setItem('currentUserId', pId)

      setWaitingGameId(gId)
      setPlayerId(pId)
      setPlayerToken(token)
      setRoomClosed(false)

      // Fetch lobby details to get size
      const detail = await getGameDetail(gId)
      localStorage.setItem('game_player_size', String(detail.game_size))
      setWaitingGameSize(detail.game_size)
      setWaitingPlayers(detail.players)

      setStep(6) // Transition to waiting room
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to join online room.')
    } finally {
      setLoading(false)
    }
  }

  // Waiting Room State
  const [waitingPlayers, setWaitingPlayers] = useState<GamePlayerInfo[]>([])
  const [waitingGameSize, setWaitingGameSize] = useState<number>(2)
  const [waitingGameId, setWaitingGameId] = useState<string>('')
  const [playerId, setPlayerId] = useState<string>('')
  const [playerToken, setPlayerToken] = useState<string>('')
  const [roomClosed, setRoomClosed] = useState<boolean>(false)

  // Status State
  const [loading, setLoading] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // ── Offline logic ──────────────────────────────────────────────────────────
  const setName = (idx: number, val: string) =>
    setNames((prev) => Object.assign([...prev], { [idx]: val }))

  const handleSkipAll = () => setNames(['', '', '', ''])

  const handleLaunchOffline = () => {
    const players: GamePlayer[] = Array.from(
      { length: selectedCount },
      (_, i) => ({
        id: i as 0 | 1 | 2 | 3,
        name: names[i].trim() || PLAYERS[i].name,
      }),
    )
    saveGameState(createNewGame(players, quickStart))
    trackEvent('game_started', { mode: 'offline', players: selectedCount })
    router.push('/play/offline')
  }

  const handlePlayBot = () => {
    saveGameState(createBotGame())
    trackEvent('game_started', { mode: 'computer', players: 2 })
    router.push('/play/offline')
  }

  /** A real opponent if one is waiting, otherwise a bot. */
  const handlePlayNow = async () => {
    setLoading(true)
    const match = await joinWaitingPlayer(onlineName.trim() || GAMING_NAMES[0])
    if (!match) {
      handlePlayBot()
      return
    }
    const { gameId, player } = match
    savePlayerToken(gameId, player.player_id, player.token ?? '')
    trackEvent('room_joined', { source: 'play_now' })
    router.push(`/play/online?game_id=${gameId}&player_id=${player.player_id}`)
  }

  const handleLeaveWaiting = (next: 'menu' | 'computer') => {
    if (!roomClosed) {
      // Don't make the player wait: if this fails, the room expires by itself
      if (playerToken) leaveGame(waitingGameId, playerToken).catch(() => {})
      trackEvent('room_left_waiting', { next })
    }
    setWaitingGameId('')
    if (next === 'computer') handlePlayBot()
    else setStep(3)
  }

  // ── Online API Create Room ──────────────────────────────────────────────────
  const handleCreateRoom = async () => {
    if (!onlineName.trim()) {
      setErrorMsg('Please enter your nickname.')
      return
    }
    setErrorMsg(null)
    setLoading(true)
    try {
      const roomRes = await startGame(onlineSize, onlineIsPublic, quickStart)
      const gId = roomRes.game_id
      const pSize = roomRes.player_size

      // Join game after creating
      const joinRes = await joinGame(gId, onlineName.trim())
      const pId = joinRes.game.player_id
      const token = joinRes.game.token ?? ''
      savePlayerToken(gId, pId, token)
      trackEvent('room_created', { players: pSize, visibility: onlineIsPublic ? 'public' : 'private' })

      // Store credentials in localStorage
      localStorage.setItem('gameId', gId)
      localStorage.setItem('curPlayerId', pId)
      localStorage.setItem('currentUserId', pId)
      localStorage.setItem('game_player_size', String(pSize))

      setWaitingGameId(gId)
      setPlayerId(pId)
      setPlayerToken(token)
      setRoomClosed(false)
      setWaitingGameSize(pSize)

      // Fetch initial lobby details
      const detail = await getGameDetail(gId)
      setWaitingPlayers(detail.players)

      setStep(6) // Transition to waiting room
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create online room.')
    } finally {
      setLoading(false)
    }
  }

  // ── Online API Join Room ────────────────────────────────────────────────────
  const handleJoinRoom = async () => {
    if (!onlineName.trim()) {
      setErrorMsg('Please enter your nickname.')
      return
    }
    if (!joinRoomId.trim()) {
      setErrorMsg('Please enter a Room Invite Code.')
      return
    }
    setErrorMsg(null)
    setLoading(true)
    try {
      const gId = joinRoomId.trim().toLowerCase()
      const joinRes = await joinGame(gId, onlineName.trim())
      const pId = joinRes.game.player_id
      const token = joinRes.game.token ?? ''
      savePlayerToken(gId, pId, token)
      trackEvent('room_joined', { source: 'code' })

      localStorage.setItem('gameId', gId)
      localStorage.setItem('curPlayerId', pId)
      localStorage.setItem('currentUserId', pId)

      setWaitingGameId(gId)
      setPlayerId(pId)
      setPlayerToken(token)
      setRoomClosed(false)

      // Fetch lobby details to get size
      const detail = await getGameDetail(gId)
      localStorage.setItem('game_player_size', String(detail.game_size))
      setWaitingGameSize(detail.game_size)
      setWaitingPlayers(detail.players)

      setStep(6) // Transition to waiting room
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to join online room.')
    } finally {
      setLoading(false)
    }
  }

  // ── Polling / Refresh Waiting Room details ──────────────────────────────────
  const refreshLobby = async () => {
    if (!waitingGameId || roomClosed) return
    try {
      const detail = await getGameDetail(waitingGameId, playerToken)
      setWaitingPlayers(detail.players)
      setWaitingGameSize(detail.game_size)

      // If full, redirect to online game board
      if (detail.players.length === detail.game_size) {
        router.push(`/play/online?game_id=${waitingGameId}&player_id=${playerId}`)
      }
    } catch (err) {
      if (isGameGone(err)) setRoomClosed(true)
      else console.error('Failed to sync waiting lobby:', err)
    }
  }

  // Auto-poll Waiting Room lobby every 2.5 seconds when active
  useEffect(() => {
    if (step !== 6 || !waitingGameId) return
    const interval = setInterval(refreshLobby, 2500)
    return () => clearInterval(interval)
  }, [step, waitingGameId, playerId, playerToken, roomClosed])

  return (
      <div className="flex-1 flex items-center justify-center w-full max-w-md py-6">
        <div className="relative z-10 w-full bg-secondary-800 border border-secondary-700 rounded-2xl p-8 shadow-sm min-h-[480px] flex flex-col justify-between">
        
        {/* ── STEP 0: Welcome Screen ── */}
        {step === 0 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="text-center mt-6 flex flex-col items-center">
              <img
                src="/icon-192.png"
                alt="Snake & Ladder logo"
                width={100}
                height={100}
                className="w-[100px] h-[100px] mb-4 object-contain rounded-2xl border border-secondary-700 shadow-md select-none pointer-events-none"
              />
              <h1 className="text-2xl font-black tracking-wider text-secondary-100 font-orbitron">
                Snake &amp; Ladder
              </h1>
              <p className="text-xs text-secondary-400 mt-2.5 leading-relaxed max-w-xs mx-auto">
                Play Snake and Ladder online for free. No download, no sign-up.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 mt-8 w-full">
              <GamingButton
                onClick={handlePlayNow}
                disabled={loading}
                size="xl"
                theme="golden"
                className="w-full"
              >
                {loading ? 'Finding a game...' : 'Play Now'}
              </GamingButton>
              <p className="m-0 mb-2 text-center text-xs text-secondary-400">
                Joins a waiting player, or starts against a bot
              </p>
              <GamingButton
                onClick={() => setStep(3)}
                disabled={loading}
                size="lg"
                theme="primary"
                className="w-full"
              >
                Play with Friends Online
              </GamingButton>
              <GamingButton
                onClick={() => setStep(2)}
                disabled={loading}
                size="lg"
                theme="classic"
                className="w-full"
              >
                Share This Device
              </GamingButton>
              <GamingButton
                onClick={() => router.push('/blog')}
                size="sm"
                theme="classic"
                className="w-full"
              >
                Rules, Odds & More
              </GamingButton>
            </div>
          </div>
        )}

        {/* ── STEP 2: Offline Configuration ── */}
        {step === 2 && (
          <OfflineSetup
            selectedCount={selectedCount}
            setSelectedCount={setSelectedCount}
            names={names}
            setName={setName}
            handleSkipAll={handleSkipAll}
            handleLaunch={handleLaunchOffline}
            quickStart={quickStart}
            setQuickStart={setQuickStart}
            onBack={() => setStep(0)}
          />
        )}

        {/* ── STEP 3: Online Choice ── */}
        {step === 3 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="text-center mt-6 flex flex-col items-center">
              <Globe size={40} className="text-primary-500 mb-3" />
              <h1 className="text-xl font-black tracking-wider text-secondary-100 font-orbitron">
                Online Multiplayer
              </h1>
              <p className="text-xs text-secondary-400 mt-1.5">
                Host a new session or join an invite code
              </p>
            </div>

            <div className="flex flex-col gap-3 my-auto">
              <GamingModeButton
                onClick={() => setStep(4)}
                title="Create Room"
                description="Initialize a new lobby session"
                theme="classic"
              />

              <GamingModeButton
                onClick={() => setStep(5)}
                title="Join Room"
                description="Connect to an invite lobby"
                theme="classic"
              />
            </div>

            <GamingButton
              onClick={() => setStep(0)}
              theme="classic"
              size="sm"
              className="w-full mt-4"
            >
              Back
            </GamingButton>
          </div>
        )}

        {/* ── STEP 4: Create Room Form ── */}
        {step === 4 && (
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="text-center mb-6">
                <h1 className="text-lg font-black text-secondary-100 font-orbitron tracking-wider">Create Room</h1>
                <p className="text-[0.7rem] text-secondary-400">Configure team size and name</p>
              </div>

              {errorMsg && (
                <div className="mb-4 p-2.5 text-[0.7rem] bg-primary-950/20 border border-primary-800/40 text-primary-400 rounded-lg font-bold flex items-center gap-1.5">
                  <AlertTriangle size={11} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Nickname */}
              <div className="mb-4">
                <label className="block mb-1.5 text-[0.6rem] font-bold uppercase text-secondary-500">
                  Your Nickname
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={onlineName}
                  onChange={(e) => setOnlineName(e.target.value)}
                  placeholder="Player 1"
                  className="w-full bg-secondary-900 border border-secondary-700 focus:border-secondary-600 rounded-xl px-3 py-2 text-xs font-semibold outline-none text-white"
                />
              </div>

              {/* Game Size */}
              <div className="mb-4">
                <label className="block mb-1.5 text-[0.6rem] font-bold uppercase text-secondary-500">
                  Room Size (Players limit)
                </label>
                <div className="flex gap-2">
                  {[2, 3, 4].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setOnlineSize(sz)}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                        onlineSize === sz
                          ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                          : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                      }`}
                    >
                      {sz} Players
                    </button>
                  ))}
                </div>
              </div>

              {/* Lobby Visibility */}
              <div className="mb-4">
                <label className="block mb-1.5 text-[0.6rem] font-bold uppercase text-secondary-500">
                  Who can join
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setOnlineIsPublic(true)}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                      onlineIsPublic
                        ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                        : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                    }`}
                  >
                    Anyone Can Join
                  </button>
                  <button
                    onClick={() => setOnlineIsPublic(false)}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                      !onlineIsPublic
                        ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                        : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                    }`}
                  >
                    Friends Only
                  </button>
                </div>
              </div>

              <QuickStartToggle checked={quickStart} onChange={setQuickStart} />
            </div>

            <div className="flex gap-2.5 mt-4">
              <GamingButton
                disabled={loading}
                onClick={() => { setErrorMsg(null); setStep(3) }}
                theme="classic"
                size="lg"
                className="flex-1"
              >
                Back
              </GamingButton>
              <GamingButton
                disabled={loading}
                onClick={handleCreateRoom}
                theme="primary"
                size="lg"
                className="flex-1"
              >
                {loading ? 'Creating...' : 'Create & Join'}
              </GamingButton>
            </div>
          </div>
        )}

        {/* ── STEP 5: Join Room Form ── */}
        {step === 5 && (
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="text-center mb-6">
                <h1 className="text-lg font-black text-secondary-100 font-orbitron tracking-wider">Join Room</h1>
                <p className="text-[0.7rem] text-secondary-400">Connect using invite details</p>
              </div>

              {errorMsg && (
                <div className="mb-4 p-2.5 text-[0.7rem] bg-primary-950/20 border border-primary-800/40 text-primary-400 rounded-lg font-bold flex items-center gap-1.5">
                  <AlertTriangle size={11} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Nickname */}
              <div className="mb-4">
                <label className="block mb-1.5 text-[0.6rem] font-bold uppercase text-secondary-500">
                  Your Nickname
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={onlineName}
                  onChange={(e) => setOnlineName(e.target.value)}
                  placeholder="Player 2"
                  className="w-full bg-secondary-900 border border-secondary-700 focus:border-secondary-600 rounded-xl px-3 py-2 text-xs font-semibold outline-none text-white"
                />
              </div>

              {/* Room ID */}
              <div className="mb-4">
                <label className="block mb-1.5 text-[0.6rem] font-bold uppercase text-secondary-500">
                  Invite Code (Game ID)
                </label>
                <input
                  type="text"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value)}
                  placeholder="Enter invite code"
                  className="w-full bg-secondary-900 border border-secondary-700 focus:border-secondary-600 rounded-xl px-3 py-2.5 text-xs font-mono outline-none text-white"
                />
              </div>

              {/* Open Rooms Table */}
              <div className="mt-6 border-t border-secondary-700/50 pt-5">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[0.65rem] font-black uppercase text-secondary-400 tracking-wider">
                    Available Open Lobbies
                  </label>
                  <button
                    onClick={loadOpenRooms}
                    disabled={loadingRooms}
                    className="text-[0.58rem] font-bold text-primary-400 hover:text-primary-300 bg-transparent border-0 outline-none cursor-pointer flex items-center gap-1"
                  >
                    {loadingRooms ? 'Refreshing...' : 'Refresh list'}
                  </button>
                </div>

                {openRooms.length === 0 ? (
                  <div className="text-[0.62rem] text-secondary-500 italic py-4 bg-secondary-900/40 rounded-xl text-center border border-secondary-700/30">
                    No open lobbies found. Host one, or{' '}
                    <button
                      onClick={handlePlayBot}
                      className="p-0 bg-transparent border-0 text-primary-400 hover:text-primary-300 underline cursor-pointer"
                    >
                      play a bot
                    </button>
                    .
                  </div>
                ) : (
                  <div className="border border-secondary-700/50 rounded-xl overflow-hidden bg-secondary-900/30 max-h-48 overflow-y-auto">
                    <table className="w-full border-collapse text-left text-[0.65rem]">
                      <thead>
                        <tr className="bg-secondary-900/80 border-b border-secondary-700/60 text-secondary-400 font-bold uppercase text-[0.55rem] tracking-wider">
                          <th className="py-2 px-3">Room ID</th>
                          <th className="py-2 px-2 text-center">Players</th>
                          <th className="py-2 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-secondary-700/35">
                        {openRooms.map((room) => (
                          <tr key={room.game_id} className="hover:bg-secondary-850/40 transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-primary-400 max-w-[120px] truncate" title={room.game_id}>
                              {room.game_id}
                            </td>
                            <td className="py-2.5 px-2 text-center text-secondary-300 font-semibold">
                              {room.player_count} / {room.game_size}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                onClick={() => handleDirectJoin(room.game_id)}
                                disabled={loading}
                                className="px-3 py-1 bg-primary-600 hover:bg-primary-500 text-white font-extrabold rounded-lg cursor-pointer transition-colors border-0 text-[0.55rem]"
                              >
                                Join
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2.5 mt-4">
              <GamingButton
                disabled={loading}
                onClick={() => { setErrorMsg(null); setStep(3) }}
                theme="classic"
                size="lg"
                className="flex-1"
              >
                Back
              </GamingButton>
              <GamingButton
                disabled={loading}
                onClick={handleJoinRoom}
                theme="primary"
                size="lg"
                className="flex-1"
              >
                {loading ? 'Joining...' : 'Join Room'}
              </GamingButton>
            </div>
          </div>
        )}

        {/* ── STEP 6: Waiting Room Lobby ── */}
        {step === 6 && (
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="text-center mb-5">
                <h1 className="text-lg font-black text-secondary-100 font-orbitron tracking-wider flex items-center justify-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Lobby Waiting Room
                </h1>
                <p className="text-[0.7rem] text-secondary-400">Lobby syncing in progress...</p>
              </div>

              {/* Invite Code display */}
              <div className="bg-secondary-900 border border-secondary-700 rounded-xl p-3 mb-5 text-center flex flex-col items-center justify-center relative">
                <span className="text-[0.55rem] font-bold text-secondary-500 uppercase tracking-wider block mb-1">
                  Invite Code
                </span>
                <span className="text-2xl font-mono font-bold text-primary-400 break-all select-all">
                  {waitingGameId}
                </span>
              </div>

              {!roomClosed && (
                <div className="mb-5">
                  <InviteShare gameId={waitingGameId} />
                </div>
              )}

              {/* Skeletons Slot Layout */}
              <div className="flex flex-col gap-2.5">
                <label className="text-[0.6rem] font-bold uppercase text-secondary-500 block mb-0.5">
                  Lobby slots ({waitingPlayers.length} / {waitingGameSize})
                </label>
                {Array.from({ length: waitingGameSize }, (_, idx) => {
                  const player = waitingPlayers[idx]
                  if (player) {
                    return (
                      <div
                        key={idx}
                        className="bg-secondary-900/60 border border-secondary-750 rounded-xl px-4 py-2 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <PlayerToken playerId={idx as 0 | 1 | 2 | 3} size={20} />
                          <span className="text-xs font-bold text-secondary-200">
                            {player.name}
                          </span>
                        </div>
                        <span className="text-[0.62rem] text-emerald-500 font-bold bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-900/40">
                          Joined
                        </span>
                      </div>
                    )
                  } else {
                    return (
                      <div
                        key={idx}
                        className="animate-pulse bg-secondary-900/30 border border-secondary-800/40 h-[38px] rounded-xl flex items-center justify-between px-4 text-[0.65rem] text-secondary-500 font-medium"
                      >
                        <span>Waiting for player slot...</span>
                        <div className="w-1.5 h-1.5 rounded-full bg-secondary-700" />
                      </div>
                    )
                  }
                })}
              </div>
            </div>

            {roomClosed && (
              <div className="mt-4 p-2.5 text-[0.7rem] bg-primary-950/20 border border-primary-800/40 text-primary-400 rounded-lg font-bold flex items-center gap-1.5">
                <AlertTriangle size={11} className="shrink-0" />
                <span>This room has closed. Go back and create a new one.</span>
              </div>
            )}

            <GamingButton
              onClick={() => handleLeaveWaiting('computer')}
              theme="classic"
              size="sm"
              className="w-full mt-6"
            >
              Nobody joining? Play a Bot
            </GamingButton>

            <div className="flex gap-2.5 mt-2.5">
              <GamingButton
                onClick={() => handleLeaveWaiting('menu')}
                theme="classic"
                size="lg"
                className="flex-1"
              >
                Leave
              </GamingButton>
              <GamingButton
                onClick={refreshLobby}
                disabled={roomClosed}
                theme="primary"
                size="lg"
                className="flex-1 gap-2"
              >
                <RotateCw size={12} />
                <span>Refresh</span>
              </GamingButton>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
