import type { CSSProperties } from 'react'

export interface BoardTheme {
  key: string
  name: string
  frame: string
  /** The two square colours */
  light: string
  dark: string
  number: string
  ladder: string
  outline: string
  /** Snakes take turns using these */
  snakes: [string, string, string]
  /** Room colours, darkest first: board area, panel, raised parts, borders */
  room: [string, string, string, string]
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    key: 'classic', name: 'Classic',
    frame: '#f7b916', light: '#fff3bf', dark: '#ffd255', number: '#3a2c05',
    ladder: '#2f7fd0', outline: '#14263a', snakes: ['#3f9b57', '#d95f43', '#7d55b5'],
    room: ['#0c1825', '#122132', '#1e3044', '#33475c'],
  },
  {
    key: 'ocean', name: 'Ocean',
    frame: '#2b78a8', light: '#e6f5fb', dark: '#9bd3ea', number: '#0f3448',
    ladder: '#d08a35', outline: '#0e2f40', snakes: ['#e0674f', '#8a5fc2', '#2f8f74'],
    room: ['#06202e', '#0a2b3c', '#143d52', '#2a5b74'],
  },
  {
    key: 'forest', name: 'Forest',
    frame: '#4f7a3a', light: '#f0f7e2', dark: '#b2d494', number: '#22371a',
    ladder: '#a86f38', outline: '#1f2d18', snakes: ['#c2533c', '#7b4b94', '#2f79a3'],
    room: ['#0d1c12', '#14281a', '#213c28', '#3a5c43'],
  },
  {
    key: 'berry', name: 'Berry',
    frame: '#b84a78', light: '#fdeef4', dark: '#f5b3cb', number: '#4a1730',
    ladder: '#5f58b5', outline: '#3a1428', snakes: ['#2f9079', '#7a4bb0', '#d0722f'],
    room: ['#220f1d', '#301628', '#47243c', '#6b415d'],
  },
  {
    key: 'wood', name: 'Wood',
    frame: '#6b4426', light: '#f6e7cf', dark: '#d9b185', number: '#3b2412',
    ladder: '#2f7c80', outline: '#2c1a0c', snakes: ['#4c8a52', '#a83f32', '#35607f'],
    room: ['#1b120b', '#281b11', '#3d2b1d', '#5f4735'],
  },
  {
    key: 'night', name: 'Night',
    frame: '#43536d', light: '#2b3a52', dark: '#1d2839', number: '#e8eef6',
    ladder: '#e3b04b', outline: '#080d14', snakes: ['#45b8a0', '#e0705a', '#9b7fe0'],
    room: ['#07090e', '#0e131c', '#1b2331', '#38455a'],
  },
]

export const DEFAULT_THEME = BOARD_THEMES[0]

/** Recolours everything inside an element that uses the site's navy shades. */
export function roomStyle({ room }: BoardTheme): CSSProperties {
  return {
    '--color-secondary-950': room[0],
    '--color-secondary-900': room[1],
    '--color-secondary-800': room[2],
    '--color-secondary-700': room[3],
  } as CSSProperties
}
