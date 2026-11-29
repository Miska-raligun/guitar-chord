export interface ChordPosition {
  frets: number[]
  fingers: number[]
  baseFret: number
  barres: number[]
  capo?: boolean
  midi?: number[]
}

export interface ChordEntry {
  key: string
  suffix: string
  positions: ChordPosition[]
}

export interface GuitarDb {
  main: {
    strings: number
    fretsOnChord: number
    name: string
    numberOfChords: number
  }
  tunings: { standard: string[] }
  keys: string[]
  suffixes: string[]
  chords: Record<string, ChordEntry[]>
}

export const GUITAR_INSTRUMENT = {
  strings: 6,
  fretsOnChord: 4,
  tunings: { standard: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
}

// Open string frequencies in Hz (E2, A2, D3, G3, B3, E4)
export const OPEN_STRING_FREQS = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63]

// 标准调音各弦空弦 MIDI（0=低音E … 5=高音e）
export const OPEN_STRING_MIDI = [40, 45, 50, 55, 59, 64]

/**
 * 某根弦的绝对品位（null=闷弦，0=空弦）。
 * chords-db 与 react-chords 的约定：frets 是相对 baseFret 的品位（1 = baseFret 那一品），
 * 0 始终表示空弦。直接把 frets 当绝对品位用会让高把位和弦整体偏低。
 */
export function absoluteFret(pos: ChordPosition, strIdx: number): number | null {
  const f = pos.frets[strIdx]
  if (f === undefined || f < 0) return null
  if (f === 0) return 0
  return f + Math.max(1, pos.baseFret) - 1
}
