'use client'

import { useSyncExternalStore } from 'react'
import { BOARD_THEMES, DEFAULT_THEME, type BoardTheme } from '@/lib/boardThemes'

const KEY = 'snl_board_theme'
const listeners = new Set<() => void>()
// Keeps the choice for this visit when the browser blocks storage
let chosen: string | null = null

function read(): BoardTheme {
  let key = chosen
  try {
    key = localStorage.getItem(KEY) ?? chosen
  } catch { /* storage is blocked */ }
  return BOARD_THEMES.find((t) => t.key === key) ?? DEFAULT_THEME
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // A change made in another tab
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function setTheme(key: string) {
  chosen = key
  try {
    localStorage.setItem(KEY, key)
  } catch { /* storage is blocked */ }
  listeners.forEach((listener) => listener())
}

/** The player's saved board theme, and a function that changes and saves it. */
export function useBoardTheme(): [BoardTheme, (key: string) => void] {
  return [useSyncExternalStore(subscribe, read, () => DEFAULT_THEME), setTheme]
}
