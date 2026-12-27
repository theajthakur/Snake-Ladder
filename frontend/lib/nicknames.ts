const NICKNAMES = [
  'AlphaLobo', 'BetaSnake', 'PixelMax', 'NeoClimber',
  'ApexRoller', 'CyberFang', 'DoomLadder', 'HyperStep',
  'OmegaRider', 'SonicCube', 'Toxico', 'SkyHigh',
  'NovaRacer', 'DeltaDash', 'RogueDie', 'VoltGrip',
]

/** A name for players who don't want to think of one. */
export function randomNickname(): string {
  return NICKNAMES[Math.floor(Math.random() * NICKNAMES.length)]
}
