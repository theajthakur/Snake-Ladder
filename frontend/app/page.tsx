'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import PlayerToken from '@/app/_components/PlayerToken'
import GamingButton from '@/app/_components/GamingButton'
import GamingModeButton from '@/app/_components/GamingModeButton'
import OfflineSetup from '@/app/_components/OfflineSetup'
import PeerlistFloatingBadge from '@/app/_components/PeerlistFloatingBadge'
import { Gamepad2, Globe, AlertTriangle, RotateCw, Dices, Users, Zap, Sparkles, Volume2, Laptop, Star } from 'lucide-react'
import { PLAYERS } from '@/app/data/players'
import { createNewGame, saveGameState, type GamePlayer } from '@/app/_store/gameStore'
import {
  startGame,
  joinGame,
  getGameDetail,
  getOpenRooms,
  type GamePlayerInfo,
  type OpenRoomInfo,
} from '@/lib/game'

const COUNT_OPTIONS = [1, 2, 3, 4] as const

const GAMING_NAMES = [
  'AlphaLobo', 'BetaSnake', 'PixelMax', 'NeoClimber',
  'ApexRoller', 'CyberFang', 'DoomLadder', 'HyperStep',
  'OmegaRider', 'SonicCube', 'Toxico', 'SkyHigh',
  'NovaRacer', 'DeltaDash', 'RogueDie', 'VoltGrip'
]

export default function LandingPage() {
  const router = useRouter()

  // Wizard state: 0=Welcome, 1=Mode, 2=OfflineConfig, 3=OnlineChoice, 4=CreateRoom, 5=JoinRoom, 6=WaitingRoom
  const [step, setStep] = useState<number>(0)

  // GitHub Stars State
  const [githubStars, setGithubStars] = useState<number | null>(null)

  useEffect(() => {
    const fetchStars = async () => {
      try {
        const response = await fetch('https://api.github.com/repos/theajthakur/Snake-Ladder')
        if (response.ok) {
          const data = await response.json()
          if (data && typeof data.stargazers_count === 'number') {
            setGithubStars(data.stargazers_count)
          }
        }
      } catch (error) {
        console.error('Failed to fetch GitHub stars:', error)
      }
    }
    fetchStars()
  }, [])

  // FAQ Accordion State for SEO Section
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx)
  }
  
  // Offline State
  const [selectedCount, setSelectedCount] = useState<number>(2)
  const [names, setNames] = useState<string[]>(['', '', '', ''])

  // Online Config State
  const [onlineName, setOnlineName] = useState<string>(() => {
    const randomIdx = Math.floor(Math.random() * GAMING_NAMES.length);
    return GAMING_NAMES[randomIdx];
  })
  const [onlineSize, setOnlineSize] = useState<number>(2)
  const [onlineIsPublic, setOnlineIsPublic] = useState<boolean>(true)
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

      localStorage.setItem('gameId', gId)
      localStorage.setItem('curPlayerId', pId)
      localStorage.setItem('currentUserId', pId)

      setWaitingGameId(gId)
      setPlayerId(pId)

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
    saveGameState(createNewGame(players))
    router.push('/play/offline')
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
      const roomRes = await startGame(onlineSize, onlineIsPublic)
      const gId = roomRes.game_id
      const pSize = roomRes.player_size

      // Join game after creating
      const joinRes = await joinGame(gId, onlineName.trim())
      const pId = joinRes.game.player_id

      // Store credentials in localStorage
      localStorage.setItem('gameId', gId)
      localStorage.setItem('curPlayerId', pId)
      localStorage.setItem('currentUserId', pId)
      localStorage.setItem('game_player_size', String(pSize))

      setWaitingGameId(gId)
      setPlayerId(pId)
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
      const joinRes = await joinGame(joinRoomId.trim(), onlineName.trim())
      const pId = joinRes.game.player_id
      const gId = joinRoomId.trim()

      localStorage.setItem('gameId', gId)
      localStorage.setItem('curPlayerId', pId)
      localStorage.setItem('currentUserId', pId)

      setWaitingGameId(gId)
      setPlayerId(pId)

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
    if (!waitingGameId) return
    try {
      const detail = await getGameDetail(waitingGameId)
      setWaitingPlayers(detail.players)
      setWaitingGameSize(detail.game_size)

      // If full, redirect to online game board
      if (detail.players.length === detail.game_size) {
        router.push(`/play/online?game_id=${waitingGameId}&player_id=${playerId}`)
      }
    } catch (err) {
      console.error('Failed to sync waiting lobby:', err)
    }
  }

  // Auto-poll Waiting Room lobby every 2.5 seconds when active
  useEffect(() => {
    if (step !== 6 || !waitingGameId) return
    const interval = setInterval(refreshLobby, 2500)
    return () => clearInterval(interval)
  }, [step, waitingGameId, playerId])

  return (
    <div className="flex flex-col items-center justify-start min-h-screen w-full bg-secondary-900 py-8 px-4 font-sans text-secondary-100 overflow-x-hidden">
      {/* ── Main Interactive Section ── */}
      <main className="flex-1 flex items-center justify-center w-full max-w-md py-6">
        <div className="relative z-10 w-full bg-secondary-800 border border-secondary-700 rounded-2xl p-8 shadow-sm min-h-[480px] flex flex-col justify-between">
        
        {/* ── STEP 0: Welcome Screen ── */}
        {step === 0 && (
          <div className="flex-1 flex flex-col justify-between">
            {/* GitHub Star Button */}
            <a
              href="https://github.com/theajthakur/Snake-Ladder"
              target="_blank"
              rel="noopener noreferrer"
              className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-2.5 py-1.5 bg-secondary-900/80 hover:bg-secondary-900 border border-secondary-700 hover:border-primary-500/50 rounded-xl text-[0.65rem] font-bold text-secondary-200 hover:text-white transition-all duration-200 hover:scale-[1.03] group shadow-lg"
            >
              <svg className="w-3 h-3 fill-current text-secondary-400 group-hover:text-white transition-colors" viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
              </svg>
              <span>Star</span>
              <span className="w-[1px] h-3 bg-secondary-700" />
              <Star size={11} className="text-amber-400 fill-amber-400 group-hover:scale-110 transition-transform duration-200" />
              <span className="font-mono text-secondary-300 group-hover:text-amber-300 transition-colors">
                {githubStars !== null ? githubStars : '...'}
              </span>
            </a>

            <div className="text-center mt-6 flex flex-col items-center">
              <img
                src="/logo.png"
                alt="Snake & Ladder Logo"
                className="w-[100px] h-[100px] mb-4 object-contain rounded-2xl border border-secondary-700 shadow-md select-none pointer-events-none"
              />
              <h1 className="text-2xl font-black tracking-wider text-secondary-100 font-orbitron">
                Snake &amp; Ladder
              </h1>
              <p className="text-xs text-secondary-400 mt-2.5 leading-relaxed max-w-xs mx-auto">
                Roll the dice, avoid the snakes, and climb to the top. Play local offline matches or connect online with other players.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 mt-8 w-full">
              <GamingButton
                onClick={() => setStep(1)}
                size="lg"
                theme="golden"
                className="w-full"
              >
                Get Started
              </GamingButton>
              <GamingButton
                onClick={() => router.push('/blog')}
                size="sm"
                theme="classic"
                className="w-full"
              >
                Read Blog Hub
              </GamingButton>
            </div>
          </div>
        )}

        {/* ── STEP 1: Mode Selection ── */}
        {step === 1 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="text-center mt-6 flex flex-col items-center">
              <Gamepad2 size={40} className="text-primary-500 mb-3" />
              <h1 className="text-xl font-black tracking-wider text-secondary-100 font-orbitron">
                Select Game Mode
              </h1>
              <p className="text-xs text-secondary-400 mt-1.5">
                Choose how you want to play
              </p>
            </div>
            
            <div className="flex flex-col gap-3 my-auto">
              <GamingModeButton
                onClick={() => setStep(2)}
                title="Local Offline"
                description="Play locally with friends on this screen"
                theme="classic"
              />
              
              <GamingModeButton
                onClick={() => setStep(3)}
                title="Online Multiplayer"
                description="Connect and host/join server rooms"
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

        {/* ── STEP 2: Offline Configuration ── */}
        {step === 2 && (
          <OfflineSetup
            selectedCount={selectedCount}
            setSelectedCount={setSelectedCount}
            names={names}
            setName={setName}
            handleSkipAll={handleSkipAll}
            handleLaunch={handleLaunchOffline}
            onBack={() => setStep(1)}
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
              onClick={() => setStep(1)}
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
                  Lobby Visibility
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
                    Public Room
                  </button>
                  <button
                    onClick={() => setOnlineIsPublic(false)}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                      !onlineIsPublic
                        ? 'border-primary-500 bg-primary-950/20 text-primary-400'
                        : 'border-secondary-700 bg-secondary-900/50 text-secondary-400 hover:border-secondary-600'
                    }`}
                  >
                    Private Room
                  </button>
                </div>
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
                  placeholder="Enter Session UUID"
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
                    No open lobbies found. Host one to start!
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
                              {room.game_id.slice(0, 8)}...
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
                <span className="text-xs font-mono font-bold text-primary-400 break-all select-all">
                  {waitingGameId}
                </span>
              </div>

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

            <div className="flex gap-2.5 mt-6">
              <GamingButton
                onClick={() => setStep(3)}
                theme="classic"
                size="lg"
                className="flex-1"
              >
                Leave
              </GamingButton>
              <GamingButton
                onClick={refreshLobby}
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
    </main>

    {/* ── SEO Rich Content Section ── */}
    <section className="w-full max-w-4xl mt-16 pt-12 border-t border-secondary-800/80 font-inter text-secondary-300">
      
      {/* Row 1: Intro Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
        <div>
          <h2 className="text-xl font-bold font-sans text-primary-500 tracking-wide uppercase mb-3">
            Play Browser Snakes and Ladders No Download
          </h2>
          <p className="text-sm leading-relaxed text-secondary-400">
            Welcome to the ultimate web portal to <strong className="text-secondary-100">play browser snakes and ladders no download</strong> required! 
            Enjoy a seamless, instant-play experience right in your web browser. This classic dice game allows you to connect and play with friends 
            or family without the hassle of app stores or installations. Climb high, avoid the snakes, and race to cell 100 on any device!
          </p>
        </div>
        <div>
          <h2 className="text-xl font-bold font-sans text-primary-500 tracking-wide uppercase mb-3">
            Customizable Snakes and Ladders Game
          </h2>
          <p className="text-sm leading-relaxed text-secondary-400">
            Looking for a <strong className="text-secondary-100">customizable snakes and ladders game</strong>? Our digital board allows you 
            to set player counts (from 1 to 4 players) and customize nicknames for every participant. Whether you want to play a local offline 
            pass-and-play match or set up a private room for real-time multiplayer, it is fully tailorable to your group's preferences.
          </p>
        </div>
      </div>

      {/* Row 2: Features Grid */}
      <div className="bg-secondary-850/50 border border-secondary-800 rounded-2xl p-6 md:p-8 mb-12 shadow-sm">
        <h3 className="text-lg font-black font-sans text-secondary-100 tracking-wide uppercase mb-6 text-center">
          Exciting Game Features
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <div className="p-4 bg-secondary-900/60 border border-secondary-800 rounded-xl hover:border-secondary-750 transition-colors">
            <h4 className="text-sm font-bold text-secondary-100 uppercase mb-2 font-sans flex items-center gap-1.5">
              <Dices size={16} className="text-primary-500 shrink-0" />
              <span>Classic Dice Games</span>
            </h4>
            <p className="text-xs text-secondary-400 leading-relaxed">
              Enjoy authentic random physics-based dice rolls fully generated and synchronized by our backend server API.
            </p>
          </div>
          <div className="p-4 bg-secondary-900/60 border border-secondary-800 rounded-xl hover:border-secondary-750 transition-colors">
            <h4 className="text-sm font-bold text-secondary-100 uppercase mb-2 font-sans flex items-center gap-1.5">
              <Users size={16} className="text-primary-500 shrink-0" />
              <span>Play With Friends</span>
            </h4>
            <p className="text-xs text-secondary-400 leading-relaxed">
              Host online rooms for up to 4 players and send instant invite codes for fast matching across devices.
            </p>
          </div>
          <div className="p-4 bg-secondary-900/60 border border-secondary-800 rounded-xl hover:border-secondary-750 transition-colors">
            <h4 className="text-sm font-bold text-secondary-100 uppercase mb-2 font-sans flex items-center gap-1.5">
              <Zap size={16} className="text-primary-500 shrink-0" />
              <span>Real-time Play</span>
            </h4>
            <p className="text-xs text-secondary-400 leading-relaxed">
              Watch token movements step-by-cell and slide down snakes or climb ladders with seamless CSS animations.
            </p>
          </div>
          <div className="p-4 bg-secondary-900/60 border border-secondary-800 rounded-xl hover:border-secondary-750 transition-colors">
            <h4 className="text-sm font-bold text-secondary-100 uppercase mb-2 font-sans flex items-center gap-1.5">
              <Sparkles size={16} className="text-primary-500 shrink-0" />
              <span>Hover Predictions</span>
            </h4>
            <p className="text-xs text-secondary-400 leading-relaxed">
              Strategize your turns by previewing where potential dice rolls (2-6) will land your token on the board grid.
            </p>
          </div>
          <div className="p-4 bg-secondary-900/60 border border-secondary-800 rounded-xl hover:border-secondary-750 transition-colors">
            <h4 className="text-sm font-bold text-secondary-100 uppercase mb-2 font-sans flex items-center gap-1.5">
              <Volume2 size={16} className="text-primary-500 shrink-0" />
              <span>Immersive Sound</span>
            </h4>
            <p className="text-xs text-secondary-400 leading-relaxed">
              Toggle spatial audio sound effects for board steps, climbing ladders, snake bites, and wins.
            </p>
          </div>
          <div className="p-4 bg-secondary-900/60 border border-secondary-800 rounded-xl hover:border-secondary-750 transition-colors">
            <h4 className="text-sm font-bold text-secondary-100 uppercase mb-2 font-sans flex items-center gap-1.5">
              <Laptop size={16} className="text-primary-500 shrink-0" />
              <span>Offline Mode</span>
            </h4>
            <p className="text-xs text-secondary-400 leading-relaxed">
              No internet connection? Play a local pass-and-play match on a single screen with friends and family.
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12 items-center">
        <div className="order-2 md:order-1">
          <h3 className="text-lg font-bold font-sans text-secondary-100 uppercase mb-4 tracking-wide">
            Simple Snakes and Ladders for Students
          </h3>
          <p className="text-sm leading-relaxed text-secondary-400 mb-4">
            This platform acts as a <strong className="text-secondary-100">simple snakes and ladders for students</strong> and children. 
            It is a fantastic educational tool for learning basic counting, turn-taking, probability, and board coordination. 
            With no installations or accounts needed, teachers and students can load up the board in seconds and start playing immediately.
          </p>
          <h4 className="text-sm font-bold font-sans text-secondary-100 uppercase mb-2 tracking-wide">
            Official Game Rules
          </h4>
          <ol className="list-decimal list-inside text-sm text-secondary-400 space-y-3 leading-relaxed">
            <li>
              <strong className="text-secondary-200">Start of Game:</strong> All players begin off-board at position 0. You must roll a <strong className="text-primary-400">6</strong> to enter the board on cell 1.
            </li>
            <li>
              <strong className="text-secondary-200">Ladders:</strong> Landing on the bottom of a ladder automatically climbs you up to the designated target cell.
            </li>
            <li>
              <strong className="text-secondary-200">Snakes:</strong> Landing on a snake's head forces your token to slide down to the tip of its tail.
            </li>
            <li>
              <strong className="text-secondary-200">Winning:</strong> To win, you must reach cell 100 with an <strong className="text-primary-400">exact dice roll</strong>. If your roll exceeds the remaining distance, your token remains in place.
            </li>
          </ol>
        </div>
        <div className="order-1 md:order-2 flex justify-center">
          <img
            src="/MAIN_LOGO.png"
            alt="Snake and Ladder Game Board Mockup Illustration"
            className="w-full max-w-sm rounded-2xl border border-secondary-800 shadow-lg select-none"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      {/* Row 4: Accordion FAQ Section */}
      <div className="border-t border-secondary-800/80 pt-8 mb-16">
        <h3 className="text-lg font-black font-sans text-secondary-100 tracking-wide uppercase mb-6 text-center">
          Frequently Asked Questions
        </h3>
        <div className="space-y-3 max-w-3xl mx-auto">
          {[
            {
              q: "Is this online multiplayer board game free to play?",
              a: "Yes! Our Snake & Ladder board game is entirely free to play. You can play both local offline pass-and-play sessions and real-time online multiplayer games without paying anything or downloading any additional client software."
            },
            {
              q: "How do I play with friends in online multiplayer rooms?",
              a: "Simply select 'Online Multiplayer' mode, enter your preferred nickname, and select 'Create Room'. You will receive a unique lobby invite code. Share this code with your friends so they can input it in the 'Join Room' screen to connect to your lobby instantly."
            },
            {
              q: "What are hover predictions?",
              a: "The prediction system is a strategic tool designed to help you plan your moves. When it is your turn, hovering over the board highlights the outcome cells for all prospective dice roll values (1 to 6). It will highlight ladder climbs in green and snake traps in red."
            },
            {
              q: "What devices are supported?",
              a: "Since the game is built using Next.js and fully optimized for web browsers, you can play it on any modern desktop, laptop, tablet, or mobile phone device."
            }
          ].map((item, idx) => (
            <div key={idx} className="bg-secondary-850 border border-secondary-800 rounded-xl overflow-hidden">
              <button
                onClick={() => toggleFaq(idx)}
                className="w-full text-left px-5 py-4 font-sans font-bold text-sm text-secondary-200 hover:text-secondary-100 flex justify-between items-center transition-colors cursor-pointer border-0 bg-transparent outline-none"
              >
                <span>{item.q}</span>
                <span className="text-primary-500 font-mono text-base ml-2">
                  {openFaq === idx ? "−" : "+"}
                </span>
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-xs text-secondary-400 leading-relaxed border-t border-secondary-800/40 pt-2 bg-secondary-900/30">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Multi-Column SEO Link Grid Footer ── */}
      <footer className="w-full mt-16 pt-8 border-t border-secondary-800/80 font-sans text-xs text-secondary-400">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8 text-left">
          <div>
            <h4 className="text-secondary-100 font-bold uppercase tracking-wider mb-3">Game Guides</h4>
            <ul className="space-y-2 p-0 m-0 list-none">
              <li><Link href="/how-to-play" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">How to Play & Rules</Link></li>
              <li><Link href="/multiplayer-guide" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Multiplayer & Fair Play</Link></li>
              <li><Link href="/about" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">About Us & Roadmap</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-secondary-100 font-bold uppercase tracking-wider mb-3">Legal &amp; Policy</h4>
            <ul className="space-y-2 p-0 m-0 list-none">
              <li><Link href="/privacy" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Privacy & Cookies</Link></li>
              <li><Link href="/terms" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Terms & Disclaimer</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-secondary-100 font-bold uppercase tracking-wider mb-3">Platform &amp; Dev</h4>
            <ul className="space-y-2 p-0 m-0 list-none">
              <li><Link href="/compatibility" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Technical Specs</Link></li>
              <li><Link href="/changelog" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Game Changelog</Link></li>
              <li><Link href="/blog" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Blog Hub</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-secondary-100 font-bold uppercase tracking-wider mb-3">Support &amp; Help</h4>
            <ul className="space-y-2 p-0 m-0 list-none">
              <li><Link href="/contact" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">Support & Feedback</Link></li>
              <li><Link href="/faq" className="hover:text-primary-500 transition-colors no-underline text-secondary-400">FAQ Hub</Link></li>
            </ul>
          </div>
        </div>
        
        {/* ── Community Badges Section (Peerlist & GitHub Star) ── */}
        <div className="my-8 py-5 px-6 bg-secondary-850/60 border border-secondary-800/80 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left shadow-sm">
          <div>
            <h4 className="text-xs font-bold text-secondary-100 uppercase tracking-wider font-sans mb-1">
              Support Our Open-Source Project
            </h4>
            <p className="text-[0.7rem] text-secondary-400 font-medium">
              Upvote us on Peerlist or star our repository on GitHub!
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
            <a
              href="https://peerlist.io/theajthakur/project/snake--ladder--online-multiplayer-game"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center hover:scale-[1.02] transition-transform"
            >
              <img
                src="https://peerlist.io/api/v1/projects/embed/PRJHBARQADJDB8BK73O7ERP8D7KMQR?showUpvote=true&theme=light"
                alt="Snake & Ladder - Online Multiplayer Game"
                style={{ width: 'auto', height: '48px' }}
                className="rounded-xl shadow-sm"
              />
            </a>
            <a
              href="https://github.com/theajthakur/Snake-Ladder"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2.5 bg-secondary-900 hover:bg-secondary-800 border border-secondary-700 hover:border-primary-500/50 rounded-xl text-xs font-bold text-secondary-200 hover:text-white transition-all duration-200 hover:scale-[1.02] group shadow-sm h-[48px]"
            >
              <svg className="w-4 h-4 fill-current text-secondary-300 group-hover:text-white transition-colors" viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.137 20.162 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
              </svg>
              <span>Star on GitHub</span>
              <span className="w-[1px] h-3.5 bg-secondary-700" />
              <Star size={13} className="text-amber-400 fill-amber-400 group-hover:scale-110 transition-transform duration-200" />
              <span className="font-mono text-secondary-300 group-hover:text-amber-300 transition-colors">
                {githubStars !== null ? githubStars : '...'}
              </span>
            </a>
          </div>
        </div>

        {/* Under-Footer */}
        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-secondary-800/40 text-[0.7rem] text-secondary-500 tracking-wide gap-4">
          <p>© {new Date().getFullYear()} Snake &amp; Ladder Online. All Rights Reserved. Play the ultimate free online multiplayer games.</p>
          <div className="flex gap-4">
            <Link href="/blog" className="hover:text-secondary-400 no-underline text-secondary-500 font-bold">Blog Hub</Link>
            <Link href="/about" className="hover:text-secondary-400 no-underline text-secondary-500">About Us</Link>
            <Link href="/privacy" className="hover:text-secondary-400 no-underline text-secondary-500">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-secondary-400 no-underline text-secondary-500">Terms of Service</Link>
            <Link href="/contact" className="hover:text-secondary-400 no-underline text-secondary-500">Contact</Link>
          </div>
        </div>
      </footer>

    </section>

    {/* Floating Peerlist Upvote Widget (Desktop: Bottom-Right, Mobile: Bottom-Center Full Width with Close button) */}
    <PeerlistFloatingBadge />
  </div>
)
}