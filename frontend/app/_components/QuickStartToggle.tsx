import React from 'react'

interface QuickStartToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

export default function QuickStartToggle({ checked, onChange }: QuickStartToggleProps) {
  return (
    <label className="flex cursor-pointer select-none items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-board-500"
      />
      <span className="text-base leading-snug">
        <span className="block font-bold">Quick start</span>
        <span className="text-secondary-400">Everyone starts on the board. No 6 needed.</span>
      </span>
    </label>
  )
}
