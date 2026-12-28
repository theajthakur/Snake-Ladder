'use client'

/** The daily challenge. The server knows the dice, and sends them once the guess is saved. */
import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import DiceRoller from '@/app/_components/DiceRoller'
import { ErrorNote, LABEL } from '@/app/_components/FormControls'
import GameRoom from '@/app/_components/GameRoom'
import GamingButton from '@/app/_components/GamingButton'
import LobbyShell from '@/app/_components/LobbyShell'
import ShareResult from '@/app/_components/ShareResult'
import type { GamePlayer } from '@/app/_store/gameStore'
import { soundManager } from '@/app/_utils/sound'
import { SLIDE_MS, useRollAnimation, wait } from '@/app/_utils/useRollAnimation'
import { trackEvent } from '@/lib/analytics'
import { countOpenedShare, countPlay } from '@/lib/playStats'
import { getChallenge, sendGuess, setWatched, wasWatched, type Challenge, type ChallengeMove } from '@/lib/challenge'

const TITLE = 'Daily Snake & Ladder challenge'
const YOU: GamePlayer = { id: 0, name: 'You' }
const ROLL_MS = 500
const AUTO_PAUSE_MS = 250

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Turns used after this many rolls. An extra roll after a 6 belongs to the same turn. */
const turnsAfter = (rolls: ChallengeMove[], done: number) =>
  rolls.slice(0, done).filter((_, i) => i === 0 || rolls[i - 1].value !== 6).length

function StreakText({ challenge }: { challenge: Challenge }) {
  if (challenge.streak === 0) return null
  if (challenge.streak === 1 && challenge.guess !== null) {
    return <p className="text-lg"><strong className="text-board-400">Day 1 of your streak.</strong> Play tomorrow to keep it going.</p>
  }
  return (
    <p className="text-lg">
      <strong className="text-board-400">{challenge.streak === 1 ? 'You played yesterday.' : `${challenge.streak} days in a row.`}</strong>{' '}
      {challenge.guess === null ? 'Play today to keep your streak going.'
        : challenge.best_streak > challenge.streak ? `Your best is ${challenge.best_streak}.` : 'That’s your best streak yet.'}
    </p>
  )
}

function GuessForm({ challenge, onPlayed }: { challenge: Challenge; onPlayed: (c: Challenge) => void }) {
  const { min_guess: min, max_guess: max } = challenge
  const [guess, setGuess] = useState(Math.round((min + max) / 2))
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    setFailed(false)
    try {
      const played = await sendGuess(guess)
      countPlay('started.daily')
      trackEvent('challenge_played', { streak: played.streak })
      onPlayed(played)
    } catch {
      setFailed(true)
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <StreakText challenge={challenge} />
      <div>
        <label htmlFor="guess" className={LABEL}>How many turns will it take to reach 100?</label>
        <p aria-hidden="true" className="my-5 text-center text-6xl font-bold tabular-nums text-board-400">{guess}</p>
        <input
          id="guess"
          type="range"
          min={min}
          max={max}
          value={guess}
          onChange={(e) => setGuess(Number(e.target.value))}
          className="h-11 w-full cursor-pointer accent-board-500"
        />
        <div aria-hidden="true" className="flex justify-between text-base text-secondary-400"><span>{min}</span><span>{max}</span></div>
      </div>
      {failed && <ErrorNote>Your guess could not be saved. Please try again.</ErrorNote>}
      <GamingButton type="submit" size="xl" disabled={sending} className="w-full">
        {sending ? 'One moment...' : 'Lock in my guess'}
      </GamingButton>
    </form>
  )
}

/** Plays today's game on the board, one tap per roll or all by itself. */
function ChallengeGame({ guess, rolls, onEnd }: { guess: number; rolls: ChallengeMove[]; onEnd: () => void }) {
  const router = useRouter()
  const { visualState, animateRoll, clearVisual } = useRollAnimation()
  const [done, setDone] = useState(0)
  const [busy, setBusy] = useState(false)
  const [rolling, setRolling] = useState(false)
  const [auto, setAuto] = useState(false)
  const [diceValue, setDiceValue] = useState(1)

  useEffect(() => {
    soundManager.preload()
    return () => soundManager.stopDiceRoll()
  }, [])

  const handleRoll = useCallback(async () => {
    const roll = rolls[done]
    if (busy || !roll) return
    setBusy(true)
    setRolling(true)
    soundManager.playDiceRoll()
    await wait(ROLL_MS)
    soundManager.stopDiceRoll()
    setDiceValue(roll.value)
    setRolling(false)
    await animateRoll('0', roll.from_position, roll.value, roll.to_position)
    clearVisual()
    setDone(done + 1)
    setBusy(false)
    if (done + 1 === rolls.length) {
      soundManager.play('win')
      await wait(700)
      onEnd()
    }
  }, [animateRoll, busy, clearVisual, done, onEnd, rolls])

  useEffect(() => {
    if (!auto || busy) return
    const timer = setTimeout(handleRoll, AUTO_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [auto, busy, handleRoll])

  const last = done > 0 ? rolls[done - 1] : null
  const square = visualState.type === 'stepping' ? visualState.pos
    : visualState.type === 'sliding' ? visualState.toCell
      : last?.to_position ?? 1
  const finished = done === rolls.length

  return (
    <GameRoom
      homeLabel="Home"
      onHome={() => router.push('/')}
      board={{ players: [YOU], positions: { 0: square }, moveMs: visualState.type === 'sliding' ? SLIDE_MS : undefined }}
      feed={null}
      panel={
        <div className="flex flex-1 flex-col items-center gap-5 text-center lg:gap-10">
          <dl className="flex gap-12 text-base">
            <div><dt className="text-secondary-400">Your guess</dt><dd className="text-3xl font-bold tabular-nums">{guess}</dd></div>
            <div><dt className="text-secondary-400">Turns so far</dt><dd className="text-3xl font-bold tabular-nums text-board-400">{turnsAfter(rolls, done)}</dd></div>
          </dl>
          <DiceRoller
            currentPlayer={YOU}
            value={diceValue}
            rolling={rolling}
            onRoll={handleRoll}
            waitText="Moving..."
            extraRoll={!rolling && (busy ? diceValue === 6 : last?.value === 6 && !finished)}
            disabled={busy || auto || finished}
          />
          <div className="flex w-full max-w-xs flex-col gap-3">
            {!auto && <GamingButton onClick={() => setAuto(true)} theme="secondary" className="w-full">Roll for me</GamingButton>}
            <button type="button" onClick={onEnd} className="min-h-11 cursor-pointer border-0 bg-transparent text-base text-secondary-300 underline underline-offset-4">Skip to the result</button>
          </div>
        </div>
      }
    />
  )
}

function ChallengeResult({ challenge, guess, turns, onReplay }: { challenge: Challenge; guess: number; turns: number; onReplay: () => void }) {
  const off = Math.abs(guess - turns)
  const headline = off === 0 ? 'Exactly right!' : off <= 3 ? 'So close!' : `${count(off, 'turn')} off`
  return (
    <LobbyShell withGuide title={headline} intro={`Today’s game took ${turns} turns, and you guessed ${guess}.`}>
      <div className="space-y-8">
        {challenge.closer_than !== null && <p className="text-lg">You were closer than {challenge.closer_than}% of today’s players.</p>}
        <StreakText challenge={challenge} />
        <div className="space-y-4">
          <ShareResult
            mode="daily"
            path="/play/daily?shared=1"
            // Never give the answer away
            text={off === 0
              ? 'I guessed today’s Snake & Ladder challenge exactly right! Can you?'
              : `I was ${count(off, 'turn')} off in today’s Snake & Ladder challenge. Can you guess closer?`}
          />
          <GamingButton onClick={onReplay} theme="secondary" className="w-full">Watch the game again</GamingButton>
        </div>
        <p className="text-base text-secondary-400">The next challenge starts at midnight in India.</p>
      </div>
    </LobbyShell>
  )
}

export default function DailyChallengePage() {
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [failed, setFailed] = useState(false)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('shared')) countOpenedShare('daily')
  }, [])

  useEffect(() => {
    let stopped = false
    getChallenge().then(
      (c) => {
        if (stopped) return
        setChallenge(c)
        // Closed the page in the middle of the game: show it again from the start
        setPlaying(c.guess !== null && !wasWatched(c.day))
      },
      () => { if (!stopped) setFailed(true) },
    )
    return () => { stopped = true }
  }, [])

  const day = challenge?.day
  const handleEnd = useCallback(() => {
    if (day) {
      if (!wasWatched(day)) countPlay('finished.daily')
      setWatched(day)
    }
    setPlaying(false)
  }, [day])

  if (!challenge) {
    return (
      <LobbyShell withGuide title={TITLE} intro="Guess how many turns today’s game takes. Everyone gets the same dice.">
        {failed
          ? <ErrorNote>The challenge can’t be loaded right now. Please try again in a few minutes.</ErrorNote>
          : <p className="min-h-60 text-base text-secondary-400">Loading today’s challenge...</p>}
      </LobbyShell>
    )
  }
  const { guess, turns, rolls } = challenge
  if (guess === null || turns === null || rolls === null) {
    return (
      <LobbyShell withGuide title={TITLE} intro="Guess how many turns today’s game takes. Everyone gets the same dice.">
        <GuessForm challenge={challenge} onPlayed={(c) => { setChallenge(c); setPlaying(true) }} />
      </LobbyShell>
    )
  }
  if (playing) return <ChallengeGame guess={guess} rolls={rolls} onEnd={handleEnd} />
  return <ChallengeResult challenge={challenge} guess={guess} turns={turns} onReplay={() => setPlaying(true)} />
}
