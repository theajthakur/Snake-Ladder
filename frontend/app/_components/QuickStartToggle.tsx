'use client'

import React from 'react'

interface QuickStartToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

export default function QuickStartToggle({ checked, onChange }: QuickStartToggleProps) {
  return (
    <label className="flex items-center gap-3 mb-4 px-3.5 py-2.5 bg-secondary-900/50 border border-secondary-700 rounded-xl cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 shrink-0 accent-primary-500 cursor-pointer"
      />
      <span>
        <span className="block text-xs font-bold text-secondary-100">Quick start</span>
        <span className="block text-[0.7rem] text-secondary-400">Everyone starts on the board, no 6 needed</span>
      </span>
    </label>
  )
}
