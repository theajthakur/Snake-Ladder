/** Where each special square sends you: start square → end square. */
export type Jumps = Record<number, number>

export const LAST_CELL = 100

/** The square you end on after a roll. A roll past 100 leaves you where you are. */
export function squareAfterRoll(from: number, roll: number, jumps: Jumps): number {
  const target = from + roll
  if (target > LAST_CELL) return from
  return jumps[target] ?? target
}

/**
 * The exact average number of rolls one player needs from square 1 to 100.
 * Returns null when the board can't be finished, for example when six snakes in a row block the way.
 */
export function averageRolls(jumps: Jumps): number | null {
  // Can every square a player reaches still get to 100?
  const canFinish = new Set([LAST_CELL])
  for (let size = 0; size !== canFinish.size;) {
    size = canFinish.size
    for (let cell = 1; cell < LAST_CELL; cell++) {
      for (let roll = 1; roll <= 6; roll++) {
        if (canFinish.has(squareAfterRoll(cell, roll, jumps))) canFinish.add(cell)
      }
    }
  }
  const reached = new Set([1])
  for (const cell of reached) {
    for (let roll = 1; roll <= 6; roll++) reached.add(squareAfterRoll(cell, roll, jumps))
  }
  for (const cell of reached) if (!canFinish.has(cell)) return null

  // Solve "average = 1 + the average of the six squares you could land on" for every reached square
  const cells = [...reached].filter((c) => c !== LAST_CELL)
  const index = new Map(cells.map((c, i) => [c, i]))
  const rows = cells.map((cell, i) => {
    const row = new Array<number>(cells.length + 1).fill(0)
    row[i] = 1
    row[cells.length] = 1
    for (let roll = 1; roll <= 6; roll++) {
      const next = index.get(squareAfterRoll(cell, roll, jumps))
      if (next !== undefined) row[next] -= 1 / 6
    }
    return row
  })
  for (let c = 0; c < cells.length; c++) {
    let pivot = c
    for (let r = c + 1; r < rows.length; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r
    ;[rows[c], rows[pivot]] = [rows[pivot], rows[c]]
    for (let r = 0; r < rows.length; r++) {
      if (r === c) continue
      const factor = rows[r][c] / rows[c][c]
      if (factor) for (let k = c; k <= cells.length; k++) rows[r][k] -= factor * rows[c][k]
    }
  }
  const first = index.get(1)!
  return rows[first][cells.length] / rows[first][first]
}

/** Plays one game with fair dice, where a 6 gives another roll, and returns how many rounds it took. */
export function simulateGame(players: number, jumps: Jumps): number {
  const positions = new Array<number>(players).fill(1)
  for (let round = 1; ; round++) {
    for (let p = 0; p < players; p++) {
      let roll: number
      do {
        roll = Math.floor(Math.random() * 6) + 1
        positions[p] = squareAfterRoll(positions[p], roll, jumps)
        if (positions[p] === LAST_CELL) return round
      } while (roll === 6)
    }
  }
}
