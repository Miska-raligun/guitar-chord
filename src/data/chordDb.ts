import guitarDb from '@tombatossals/chords-db/lib/guitar.json'
import type { GuitarDb, ChordEntry } from '../types/chord'
import { normalizeKey } from '../utils/dbUtils'
import { POWER_CHORD_DB } from './powerChords'
import { ADD_CHORD_POSITIONS } from './addChords'
import { CHORD_FIXES } from './chordFixes'
import { EXTRA_VOICINGS } from './extraVoicings'
import { absoluteFret, type ChordPosition } from '../types/chord'

const db = guitarDb as unknown as GuitarDb

// '5'（强力和弦）插在 major/minor 之后，add4/add11 插在 add9 之后 —— chords-db 都没有
export const CHORD_SUFFIXES: string[] = (() => {
  const list = [...db.suffixes.slice(0, 2), '5', ...db.suffixes.slice(2)]
  const i = list.indexOf('add9')
  if (i >= 0) list.splice(i + 1, 0, 'add4', 'add11')
  else list.push('add4', 'add11')
  return list
})()

function baseEntry(root: string, suffix: string): ChordEntry | null {
  const fixed = CHORD_FIXES[`${root}|${suffix}`]
  if (fixed) return fixed
  if (suffix === '5') return POWER_CHORD_DB[root] ?? null
  if (suffix === 'add4' || suffix === 'add11') {
    const positions = ADD_CHORD_POSITIONS[root]
    return positions ? { key: root, suffix, positions } : null
  }
  const entries = db.chords[normalizeKey(root)]
  if (!entries) return null
  return entries.find(e => e.suffix === suffix) ?? null
}

const shapeKey = (p: ChordPosition) => [0, 1, 2, 3, 4, 5].map(s => absoluteFret(p, s) ?? 'x').join(',')

// 合并补充的开放按法（放在最前，与已有把位重复的跳过）；结果缓存，保证引用稳定
const cache = new Map<string, ChordEntry | null>()

export function getChordEntry(root: string, suffix: string): ChordEntry | null {
  const key = `${root}|${suffix}`
  if (cache.has(key)) return cache.get(key)!
  const base = baseEntry(root, suffix)
  const extra = EXTRA_VOICINGS[key]
  let result = base
  if (extra) {
    const existing = new Set((base?.positions ?? []).map(shapeKey))
    const add = extra.filter(p => !existing.has(shapeKey(p)))
    result = { key: root, suffix, positions: [...add, ...(base?.positions ?? [])] }
  }
  cache.set(key, result)
  return result
}
