/** The five reactions players can send. Keys must match the backend's ReactionRequestBody. */
export const REACTIONS = [
  { key: 'laugh', emoji: '😂', label: 'Laugh' },
  { key: 'clap', emoji: '👏', label: 'Clap' },
  { key: 'wow', emoji: '😮', label: 'Wow' },
  { key: 'cry', emoji: '😭', label: 'Cry' },
  { key: 'fire', emoji: '🔥', label: 'Fire' },
] as const

export type ReactionKey = (typeof REACTIONS)[number]['key']

/** Undefined for a reaction this version of the site doesn't know. */
export function reactionEmoji(key: string): string | undefined {
  return REACTIONS.find((r) => r.key === key)?.emoji
}
