import React from 'react'

export const FIELD =
  'block w-full rounded-lg border border-secondary-600 bg-secondary-950 px-4 py-3 text-base text-secondary-100 placeholder:text-secondary-500 outline-none focus:border-board-500'

export const LABEL = 'mb-2 block text-base font-bold text-secondary-100'

interface ChoiceGroupProps<T> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** A row of options where exactly one is chosen. */
export function ChoiceGroup<T extends string | number | boolean>({ label, options, value, onChange }: ChoiceGroupProps<T>) {
  return (
    <div role="group" aria-label={label}>
      <p className={`${LABEL}`}>{label}</p>
      <div className="flex gap-3">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={`min-h-12 flex-1 cursor-pointer rounded-lg border px-2 text-base font-bold transition-colors ${
              option.value === value
                ? 'border-board-500 bg-secondary-800 text-board-400'
                : 'border-secondary-600 bg-transparent text-secondary-300 hover:border-secondary-400'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="border-l-4 border-primary-500 py-1 pl-4 text-base leading-relaxed text-primary-400">
      {children}
    </p>
  )
}
