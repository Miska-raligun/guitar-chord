// 转调：把一段和弦（与旋律）整体移到另一个调
import type { ChordSlot, MelodyNote } from '../types/audio'
import { noteNameToPc } from './chordSpell'
import { diatonicChords } from './musicTheory'

export const KEY_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const

/** 和弦库里可用的斜线后缀（如 '/F#'、'm/B'） */
const SLASH_RE = /^(m?)\/([A-G][#b]?)$/

export type ChordExists = (root: string, suffix: string) => boolean

export interface TransposedChord {
  root: string
  suffix: string
  /** 斜线和弦在目标调没有按法，已退回成普通大/小三和弦 */
  droppedBass?: boolean
}

/** 半音偏移归一到 0-11 */
export function normShift(semitones: number): number {
  return ((semitones % 12) + 12) % 12
}

export function transposeChord(root: string, suffix: string, semitones: number, exists: ChordExists, allSuffixes: string[]): TransposedChord {
  const shift = normShift(semitones)
  const newRoot = KEY_NAMES[(noteNameToPc(root) + shift) % 12]
  const slash = SLASH_RE.exec(suffix)
  if (!slash) return { root: newRoot, suffix }

  const prefix = `${slash[1]}/`
  const bassPc = (noteNameToPc(slash[2]) + shift) % 12
  const target = allSuffixes.find(s => s.startsWith(prefix) && s.length > prefix.length
    && noteNameToPc(s.slice(prefix.length)) === bassPc)
  if (target && exists(newRoot, target)) return { root: newRoot, suffix: target }
  return { root: newRoot, suffix: slash[1] === 'm' ? 'minor' : 'major', droppedBass: true }
}

export function transposeSlots(chords: ChordSlot[], semitones: number, exists: ChordExists, allSuffixes: string[]): ChordSlot[] {
  if (normShift(semitones) === 0) return chords
  return chords.map(slot => {
    if (!slot.root || !slot.suffix) return slot
    const t = transposeChord(slot.root, slot.suffix, semitones, exists, allSuffixes)
    // 不同和弦的第 N 个把位毫无关系，换成新和弦后回到最常用的第一个按法
    return { ...slot, root: t.root, suffix: t.suffix, positionIndex: 0 }
  })
}

const MAX_FRET = 15

/** 旋律音整体移调；从指板选的音同时挪品位（同一根弦），挪不下就去掉弦/品信息 */
export function transposeMelody(melody: (MelodyNote | null)[][], semitones: number): (MelodyNote | null)[][] {
  const shift = normShift(semitones)
  if (shift === 0) return melody
  return melody.map(bar => bar.map(note => {
    if (!note) return null
    const next: MelodyNote = { ...note, semitone: (note.semitone + shift) % 12 }
    if (note.fret !== undefined && note.string !== undefined) {
      const candidates = [note.fret + shift, note.fret + shift - 12].filter(f => f >= 0 && f <= MAX_FRET)
      if (candidates.length) {
        next.fret = candidates.reduce((a, b) => Math.abs(a - note.fret!) <= Math.abs(b - note.fret!) ? a : b)
      } else {
        delete next.fret
        delete next.string
      }
    }
    return next
  }))
}

/**
 * 根据和弦猜大调调性（关系小调归到同一个大调）。
 * 调内和弦按时值计分，主和弦、开头/结尾和弦额外加分。没有和弦时返回 null。
 */
export function guessKey(chords: ChordSlot[], duration: (slot: ChordSlot) => number = () => 1): number | null {
  const filled = chords.filter(c => c.root && c.suffix)
  if (filled.length === 0) return null
  const first = filled[0], last = filled[filled.length - 1]
  let best = -1, bestScore = -Infinity
  for (let key = 0; key < 12; key++) {
    const dia = diatonicChords(key)
    let score = 0
    for (const c of filled) {
      const pc = noteNameToPc(c.root!)
      const quality = qualityOf(c.suffix!)
      const d = dia.find(x => x.root === pc)
      const w = duration(c)
      if (!d) { score -= w; continue }
      score += quality === null || quality === d.suffix ? w : w * 0.25
    }
    const tonicBonus = (c: ChordSlot) => {
      const pc = noteNameToPc(c.root!)
      const q = qualityOf(c.suffix!)
      if (pc === key && q !== 'minor') return 2
      if (pc === (key + 9) % 12 && q === 'minor') return 1.5   // 关系小调主和弦
      return 0
    }
    score += tonicBonus(first) + tonicBonus(last)
    if (score > bestScore) { bestScore = score; best = key }
  }
  return best
}

/** 粗略三和弦性质：null 表示无法判断（如 sus、强力和弦），不扣分 */
function qualityOf(suffix: string): 'major' | 'minor' | 'dim' | null {
  if (suffix === 'dim' || suffix === 'dim7' || suffix === 'm7b5') return 'dim'
  if (suffix === 'minor' || /^m(?!aj)/.test(suffix)) return 'minor'
  if (/^(sus|5$)/.test(suffix)) return null
  if (suffix === 'aug' || suffix === 'alt') return null
  return 'major'
}
