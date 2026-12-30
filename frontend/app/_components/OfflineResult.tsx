import React from 'react'
import { Trophy } from 'lucide-react'
import type { GamePlayer, GameState } from '@/app/_store/gameStore'
import FeedbackSection from './FeedbackModal'
import GamingButton from './GamingButton'
import ResultCard, { ResultTitle } from './ResultCard'
import { ScoreLine, StatsLine } from './ResultSummary'
import ShareResult from './ShareResult'

const turnCount = (n: number) => `${n} ${n === 1 ? 'turn' : 'turns'}`

interface OfflineResultProps {
  game: GameState
  winner: GamePlayer
  onRematch: () => void
  onNewOpponent: () => void
  onHome: () => void
}

/** The end of a game on one device or against a bot. */
export default function OfflineResult({ game, winner, onRematch, onNewOpponent, onHome }: OfflineResultProps) {
  const hasBot = game.players.some((p) => p.bot)
  const winnerTurns = game.turns[winner.id]
  const { beat } = game
  const resultLine = !winnerTurns ? null
    : !beat || winner.bot ? `${hasBot && !winner.bot ? 'You' : winner.name} won in ${turnCount(winnerTurns)}.`
      : winnerTurns < beat ? `You won in ${turnCount(winnerTurns)} and beat your friend’s ${beat}!`
        : winnerTurns === beat ? `You won in ${turnCount(winnerTurns)}, exactly like your friend.`
          : `You won in ${turnCount(winnerTurns)}. Your friend needed ${beat}.`
  const shareText = !winnerTurns || winner.bot
    ? { text: 'I just lost to a bot at Snake & Ladder. Can you do better?', path: '/play/offline?play=1&shared=1' }
    : {
        text: `${hasBot ? 'I' : winner.name} won Snake & Ladder in ${turnCount(winnerTurns)}. Can you beat that?`,
        path: `/play/offline?play=1&beat=${winnerTurns}`,
      }

  return (
    <ResultCard>
      <Trophy size={48} className="shrink-0 text-board-500" />
      <ResultTitle>{hasBot && !winner.bot ? 'You win!' : `${winner.name} wins!`}</ResultTitle>
      {resultLine && <p className="max-w-full text-base text-secondary-300 [overflow-wrap:anywhere]">{resultLine}</p>}
      {game.players.length > 1 && (
        <ScoreLine
          players={game.players.map((p) => ({
            name: p.bot ? `${p.name} (bot)` : p.name,
            wins: game.wins[p.id] ?? 0,
            highlight: p.id === winner.id,
          }))}
        />
      )}
      {hasBot && <StatsLine />}
      <GamingButton onClick={onRematch} className="min-h-13! w-full">
        Rematch
      </GamingButton>
      {!game.bigScreen && <ShareResult {...shareText} mode={hasBot ? 'computer' : 'offline'} />}
      <div className="flex w-full gap-3">
        {hasBot && (
          <GamingButton onClick={onNewOpponent} theme="secondary" className="min-w-0 flex-1 px-2! max-[359px]:text-sm!">
            New opponent
          </GamingButton>
        )}
        <GamingButton onClick={onHome} theme="secondary" className="min-w-0 flex-1 px-2! max-[359px]:text-sm!">
          Home
        </GamingButton>
      </div>
      <FeedbackSection mode={hasBot ? 'computer' : 'offline'} />
    </ResultCard>
  )
}
