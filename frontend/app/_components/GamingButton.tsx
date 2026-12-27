import React from 'react'

type Theme = 'primary' | 'secondary'
type Size = 'sm' | 'lg' | 'xl'

const SIZES: Record<Size, string> = {
  sm: 'min-h-11 px-4 text-sm rounded-lg',
  lg: 'min-h-12 px-6 text-base rounded-xl',
  xl: 'min-h-14 px-8 text-lg rounded-xl',
}

const THEMES: Record<Theme, string> = {
  primary: 'border-transparent bg-board-500 text-secondary-900 hover:bg-board-400',
  secondary: 'border-secondary-600 bg-transparent text-secondary-100 hover:bg-secondary-800',
}

/** The look of a button, for links that should match. */
export function buttonClass(theme: Theme = 'primary', size: Size = 'lg'): string {
  return `inline-flex cursor-pointer select-none items-center justify-center gap-2 border py-2 text-center font-bold no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${SIZES[size]} ${THEMES[theme]}`
}

interface GamingButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: Size
  theme?: Theme
}

export default function GamingButton({ size = 'lg', theme = 'primary', className = '', type = 'button', ...props }: GamingButtonProps) {
  return <button type={type} className={`${buttonClass(theme, size)} ${className}`} {...props} />
}
