import type { ChordPosition } from '../types/chord'
import { OPEN_STRING_MIDI } from '../types/chord'

// chords-db 每个和弦只收 4 个把位，漏掉了一些最常用的第一把位开放按法。
// 这里补上（每条都与和弦公式核对过，见 extraVoicings.test.ts），显示在最前面。
// 写法：6 弦 → 1 弦的绝对品位，x = 闷弦，0 = 空弦。key: `${根音}|${后缀}`
export const EXTRA_SHAPES: Record<string, string[]> = {
  'E|sus2':  ['0 2 4 4 0 0'],
  'F|sus2':  ['x x 3 0 1 3'],
  'G|sus2':  ['3 0 0 2 3 3'],
  'B|sus2':  ['x 2 4 4 2 2'],
  'F|sus4':  ['x x 3 3 1 1'],
  'C|maj7':  ['x 3 2 0 0 0'],
  'G|maj7':  ['3 x 0 0 0 2'],
  'B|m7':    ['x 2 0 2 0 2'],
  'E|madd9': ['0 2 4 0 0 0'],
}

export function parseShape(shape: string): number[] {
  return shape.trim().split(/\s+/).map(t => (t === 'x' ? -1 : Number(t)))
}

/** 按"一指一品"分配手指，同一品被占时顺延到下一根手指；超过 4 指的标 0（不显示数字） */
function assignFingers(abs: number[]): number[] {
  const fretted = abs.map((f, i) => ({ f, i })).filter(x => x.f > 0)
  if (!fretted.length) return abs.map(() => 0)
  const minF = Math.min(...fretted.map(x => x.f))
  const used = new Set<number>()
  const fingers = abs.map(() => 0)
  for (const { f, i } of [...fretted].sort((a, b) => a.f - b.f || a.i - b.i)) {
    let fg = f - minF + 1
    while (used.has(fg)) fg++
    if (fg <= 4) { fingers[i] = fg; used.add(fg) }
  }
  return fingers
}

/** 由绝对品位生成 ChordPosition（frets 相对 baseFret，另附 6 位对齐的 midi） */
export function positionFromAbsolute(abs: number[]): ChordPosition {
  const fretted = abs.filter(f => f > 0)
  const minF = fretted.length ? Math.min(...fretted) : 1
  const maxF = fretted.length ? Math.max(...fretted) : 1
  // 能放进前 4 品就从第 1 品画起（显示琴枕），否则从最低按弦处起
  const baseFret = maxF <= 4 ? 1 : minF
  return {
    frets: abs.map(f => (f < 0 ? -1 : f === 0 ? 0 : f - baseFret + 1)),
    fingers: assignFingers(abs),
    baseFret,
    barres: [],
    midi: abs.map((f, i) => (f < 0 ? -1 : OPEN_STRING_MIDI[i] + f)),
  }
}

export const EXTRA_VOICINGS: Record<string, ChordPosition[]> = Object.fromEntries(
  Object.entries(EXTRA_SHAPES).map(([k, shapes]) => [k, shapes.map(s => positionFromAbsolute(parseShape(s)))]),
)
