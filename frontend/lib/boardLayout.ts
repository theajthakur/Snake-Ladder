/** Where squares sit on the board. Row 1 is at the bottom and runs left to right, row 2 right to left, and so on. */
export const SQUARE = 100 // one square, in drawing units: the whole board is 1000 x 1000

export interface Point { x: number; y: number }

/** Column and row of a square, counted from the top left. */
export function squarePlace(cell: number): { col: number; row: number } {
  const fromBottom = Math.floor((cell - 1) / 10)
  const step = (cell - 1) % 10
  return { col: fromBottom % 2 === 0 ? step : 9 - step, row: 9 - fromBottom }
}

/** Middle of a square, in drawing units. */
export function squareCentre(cell: number): Point {
  const { col, row } = squarePlace(cell)
  return { x: (col + 0.5) * SQUARE, y: (row + 0.5) * SQUARE }
}

/** All 100 square numbers in reading order, from the top left. */
export const SQUARES_FROM_TOP = Array.from({ length: 100 }, (_, i) => {
  const fromBottom = 9 - Math.floor(i / 10)
  const col = i % 10
  return fromBottom * 10 + (fromBottom % 2 === 0 ? col + 1 : 10 - col)
})
