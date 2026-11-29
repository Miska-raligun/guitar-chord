import type { ChordEntry, ChordPosition } from '../types/chord'
import { OPEN_STRING_MIDI } from '../types/chord'

const ROOTS_SEMI: Record<string, number> = {
  C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5,
  'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11,
}

// 由"根音弦 + 根音品位"生成强力和弦（根音、五度、高八度根音）。
// frets 按 chords-db 约定相对 baseFret 存储，便于指法图正确绘制。
function makeShape(rootString: 0 | 1, rootFret: number): ChordPosition {
  const abs = [-1, -1, -1, -1, -1, -1]
  abs[rootString] = rootFret
  abs[rootString + 1] = rootFret + 2
  abs[rootString + 2] = rootFret + 2
  const baseFret = rootFret > 0 ? rootFret : 1
  const frets = abs.map(f => (f < 0 ? -1 : f === 0 ? 0 : f - baseFret + 1))
  const fingers = abs.map((f, i) => (f <= 0 ? 0 : i === rootString ? 1 : i === rootString + 1 ? 3 : 4))
  const midi = abs.map((f, i) => (f < 0 ? -1 : OPEN_STRING_MIDI[i] + f))
  return { frets, fingers, baseFret, barres: [], midi }
}

export const POWER_CHORD_DB: Record<string, ChordEntry> = Object.fromEntries(
  Object.entries(ROOTS_SEMI).map(([root, semi]) => [
    root,
    {
      key: root,
      suffix: '5',
      positions: [
        makeShape(0, (semi - 4 + 12) % 12),   // 根音在 6 弦
        makeShape(1, (semi - 9 + 12) % 12),   // 根音在 5 弦
      ],
    },
  ])
)
