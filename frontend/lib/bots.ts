/**
 * Bot opponents for quick matches. Each game gets a different name and
 * personality: how fast it rolls, how often it reacts and with what.
 * The interface always labels them as bots.
 */
import type { ReactionKey } from './reactions'

/** Things a bot can react to */
export type BotMoment =
  | 'start' | 'ownLadder' | 'ownSnake' | 'rivalLadder' | 'rivalSnake' | 'won' | 'lost' | 'rivalReacted'

type Moods = Record<BotMoment, ReactionKey[]>

export interface Bot {
  name: string
  style: string
  /** Chance of reacting to a moment, from 0 to 1 */
  talk: number
  /** Shortest and longest pause before rolling, in ms */
  pace: [number, number]
}

const KIND: Moods = {
  start: ['clap'],
  ownLadder: ['wow'],
  ownSnake: ['laugh', 'cry'],
  rivalLadder: ['clap', 'fire'],
  rivalSnake: ['cry', 'wow'],
  won: ['clap'],
  lost: ['clap', 'fire'],
  rivalReacted: ['clap', 'laugh'],
}

const CHEEKY: Moods = {
  start: ['fire'],
  ownLadder: ['fire', 'laugh'],
  ownSnake: ['wow', 'cry'],
  rivalLadder: ['wow', 'cry'],
  rivalSnake: ['laugh'],
  won: ['laugh', 'fire'],
  lost: ['cry', 'wow'],
  rivalReacted: ['laugh', 'fire'],
}

const DRAMATIC: Moods = {
  start: ['wow'],
  ownLadder: ['wow', 'fire'],
  ownSnake: ['cry'],
  rivalLadder: ['cry', 'wow'],
  rivalSnake: ['wow', 'laugh'],
  won: ['fire', 'cry'],
  lost: ['cry'],
  rivalReacted: ['wow', 'laugh'],
}

const STYLES: Record<string, { talk: number; pace: [number, number]; moods: Moods }> = {
  silent: { talk: 0.04, pace: [500, 1100], moods: KIND },
  shy: { talk: 0.15, pace: [1000, 2200], moods: KIND },
  friendly: { talk: 0.45, pace: [700, 1700], moods: KIND },
  cheeky: { talk: 0.55, pace: [500, 1300], moods: CHEEKY },
  dramatic: { talk: 0.7, pace: [900, 2400], moods: DRAMATIC },
  chatty: { talk: 0.85, pace: [600, 1500], moods: CHEEKY },
}

const NAMES = [
  'Mango', 'Ziggy', 'Pixel', 'Biscuit', 'Turbo', 'Momo', 'Rocket', 'Pepper',
  'Waffle', 'Comet', 'Noodle', 'Jazz', 'Bubbles', 'Sunny', 'Pickle', 'Dash',
]

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]
const between = (min: number, max: number) => min + Math.random() * (max - min)

/** A new opponent, never the same name or style as the previous one. */
export function createBot(previous?: Bot): Bot {
  const style = pick(Object.keys(STYLES).filter((s) => s !== previous?.style))
  const { talk, pace } = STYLES[style]
  // Two bots of the same style still differ a little
  const tempo = between(0.85, 1.2)
  return {
    name: pick(NAMES.filter((n) => n !== previous?.name)),
    style,
    talk: Math.min(0.9, talk * between(0.75, 1.25)),
    pace: [pace[0] * tempo, pace[1] * tempo],
  }
}

/** How long the bot waits before its next roll. */
export function thinkTime(bot: Bot): number {
  return between(...bot.pace)
}

/** What the bot sends for this moment and after how long, or null to stay quiet. */
export function botReaction(bot: Bot, moment: BotMoment): { key: ReactionKey; delay: number } | null {
  if (Math.random() >= bot.talk) return null
  const moods = (STYLES[bot.style] ?? STYLES.friendly).moods
  return { key: pick(moods[moment]), delay: between(500, 1800) }
}
