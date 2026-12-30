import React from 'react'
import { Trophy } from 'lucide-react'
import type { GameState } from '@/lib/game'
import type { ReactionKey } from '@/lib/reactions'
import FeedbackSection from './FeedbackModal'
import GamingButton from './GamingButton'
import { ReactionBar } from './Reactions'
import ResultCard, { ResultTitle } from './ResultCard'
import { ScoreLine, StatsLine } from './ResultSummary'
import ShareResult from './ShareResult'

interface OnlineResultProps {
  game: GameState
  playerId: string
  /** The name of the winner, or 'You' */
  winner: string
  expired: boolean
  rematchAsked: boolean
  loserQuote: string
  leaderboard?: React.ReactNode
  onRematch: () => void
  onReact: (key: ReactionKey) => void
  onPlayBot: () => void
  onHome: () => void
}

/** The end of a game in an online room. */
export default function OnlineResult({
  game, playerId, winner, expired, rematchAsked, loserQuote, leaderboard, onRematch, onReact, onPlayBot, onHome,
}: OnlineResultProps) {
  const myStatus = game.player_statuses[playerId]
  // Everyone who could still play another game
  const staying = Object.values(game.player_statuses).filter((p) => !p.has_left)
  const othersReady = staying.filter((p) => p.wants_rematch && p !== myStatus)
  const rematchOver = expired || staying.length < 2
  const squaresAway = 100 - (myStatus?.position ?? 0)
  // The last player standing wins without having reached cell 100
  const wonByOthersLeaving = !!game.winner && game.player_statuses[game.winner]?.position !== 100

  const winnerTurns = game.winner ? game.player_statuses[game.winner]?.turn_count : 0
  const shareText = winner === 'You' && winnerTurns && !wonByOthersLeaving
    ? {
        text: `I won Snake & Ladder in ${winnerTurns} ${winnerTurns === 1 ? 'turn' : 'turns'}. Can you beat that?`,
        path: `/play/offline?play=1&beat=${winnerTurns}`,
      }
    : {
        text: !wonByOthersLeaving && squaresAway > 0 && squaresAway <= 20
          ? `I was ${squaresAway} ${squaresAway === 1 ? 'square' : 'squares'} from winning at Snake & Ladder. Can you do better?`
          : 'I just played Snake & Ladder. Fancy a game?',
        path: '/play/offline?play=1&shared=1',
      }

  return (
    <ResultCard>
      {winner === 'You' ? (
        <>
          <Trophy size={48} className="shrink-0 text-board-500" />
          <ResultTitle>You win!</ResultTitle>
          <p className="text-base text-secondary-300">
            {wonByOthersLeaving ? 'Everyone else left the game.' : 'You reached 100 first.'}
          </p>
        </>
      ) : (
        <>
          <ResultTitle>Game over</ResultTitle>
          <p className="max-w-full text-base text-secondary-300 [overflow-wrap:anywhere]">
            {wonByOthersLeaving ? `${winner} was the last player left.` : `${winner} reached 100 first.`}
          </p>
          {!wonByOthersLeaving && squaresAway > 0 && squaresAway < 100 && (
            <p className="text-lg font-bold">
              {squaresAway <= 20 && 'So close! '}You were {squaresAway} {squaresAway === 1 ? 'square' : 'squares'} away.
            </p>
          )}
          {loserQuote && <p className="text-sm text-secondary-300">{loserQuote}</p>}
        </>
      )}

      {leaderboard}

      <ScoreLine
        players={Object.entries(game.player_statuses).map(([pid, p]) => ({
          name: pid === playerId ? 'You' : p.name,
          wins: p.wins ?? 0,
          highlight: winner === 'You' ? pid === playerId : pid === game.winner,
        }))}
      />
      <StatsLine />

      <p aria-live="polite" className="min-h-5 max-w-full text-sm font-semibold text-secondary-200 [overflow-wrap:anywhere]">
        {rematchOver
          ? (expired ? 'This room has closed.' : 'Nobody else is left for a rematch.')
          : rematchAsked
            ? 'Waiting for the others to accept...'
            : othersReady.length > 0 && `${othersReady.map((p) => p.name).join(' and ')} ${othersReady.length > 1 ? 'want' : 'wants'} a rematch!`}
      </p>
      {rematchOver ? (
        <GamingButton onClick={onPlayBot} className="min-h-13! w-full">
          Play a bot
        </GamingButton>
      ) : (
        <>
          <GamingButton onClick={onRematch} disabled={rematchAsked} className="min-h-13! w-full">
            {rematchAsked ? 'Rematch requested' : 'Rematch'}
          </GamingButton>
          <ReactionBar onReact={onReact} />
        </>
      )}
      <ShareResult {...shareText} mode="online" />
      <GamingButton onClick={onHome} theme="secondary" className="w-full">
        Home
      </GamingButton>
      <FeedbackSection mode="online" />
    </ResultCard>
  )
}
