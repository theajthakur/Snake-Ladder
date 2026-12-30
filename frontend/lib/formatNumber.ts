const UNITS = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const

/** A short number: 999 stays 999, 1029 becomes 1.02K, 2500000 becomes 2.5M. Cut, never rounded up. */
export function formatNumber(n: number): string {
  for (const [size, letter] of UNITS) {
    if (Math.abs(n) >= size) return `${Math.trunc(n / (size / 100)) / 100}${letter}`
  }
  return String(n)
}
