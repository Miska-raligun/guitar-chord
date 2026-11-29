import guitarDb from '@tombatossals/chords-db/lib/guitar.json'
import type { ChordEntry, ChordPosition, GuitarDb } from '../types/chord'
import { OPEN_STRING_MIDI, absoluteFret } from '../types/chord'

// chords-db 里有两组整条错误的数据，这里用相邻调的正确指法平移生成替换：
// - E madd9：四个指法都和 F madd9 一模一样（F Ab C G），整体高了半音
// - C#11：四个指法都含 G 还原（不在 C#11 里），实为 C#7b5 一类的错位数据

const db = guitarDb as unknown as GuitarDb

function find(dbKey: string, suffix: string): ChordEntry {
  const e = db.chords[dbKey].find(x => x.suffix === suffix)
  if (!e) throw new Error(`chords-db missing ${dbKey} ${suffix}`)
  return e
}

/** 整个指法沿指板平移 delta 品。空弦不动，所以只在空弦仍是和弦音时可用。 */
export function shiftPosition(pos: ChordPosition, delta: number): ChordPosition {
  const abs = pos.frets.map((f, i) => {
    const a = absoluteFret(pos, i)
    if (a === null) return -1
    if (f === 0) return 0
    const n = a + delta
    if (n < 0) throw new Error('shift below nut')
    return n
  })
  const fretted = abs.filter(f => f > 0)
  const minF = fretted.length ? Math.min(...fretted) : 1
  const baseFret = minF > 1 ? minF : 1
  const frets = abs.map(f => (f < 0 ? -1 : f === 0 ? 0 : f - baseFret + 1))
  const fingers = pos.fingers.map((fg, i) => (abs[i] <= 0 ? 0 : fg))
  const barres = pos.barres
    .map(b => b + pos.baseFret - 1 + delta - baseFret + 1)
    .filter(b => b >= 1 && frets.includes(b))
  const midi = abs.map((f, i) => (f < 0 ? -1 : OPEN_STRING_MIDI[i] + f))
  return { frets, fingers, baseFret, barres, midi }
}

/** key: `${根音}|${后缀}`（根音用 app 的显示名） */
export const CHORD_FIXES: Record<string, ChordEntry> = {
  'E|madd9': {
    key: 'E', suffix: 'madd9',
    positions: find('F', 'madd9').positions.map(p => shiftPosition(p, -1)),
  },
  'C#|11': {
    key: 'C#', suffix: '11',
    // D11 第 1 个指法用了空弦 D、G，平移后不再是 C#11 的和弦音，故跳过
    positions: find('D', '11').positions.slice(1).map(p => shiftPosition(p, -1)),
  },
}
