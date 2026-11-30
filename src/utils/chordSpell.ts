import { prettifySuffix } from './dbUtils'

// 和弦构成音与和弦检索。
// 构成音按乐理拼写（字母按级数递进），例如 E♭m = E♭ G♭ B♭，F# = F# A# C#，
// 而不是简单查表成 "Eb F# Bb"。

// ── 级数 ─────────────────────────────────────────────────────────────────────

// 级数 → 相对根音的半音数
const DEGREE_SEMITONES: Record<string, number> = {
  '1': 0, b2: 1, '2': 2, '#2': 3, b3: 3, '3': 4, '4': 5, '#4': 6, b5: 6, '5': 7,
  '#5': 8, b6: 8, '6': 9, bb7: 9, b7: 10, '7': 11,
  b9: 13, '9': 14, '#9': 15, '11': 17, '#11': 18, b13: 20, '13': 21,
}

// 各和弦类型的级数公式。与 chords-db 的实际指法核对过（见 chordSpell.test.ts）。
export const CHORD_FORMULAS: Record<string, string[]> = {
  major:   ['1', '3', '5'],
  minor:   ['1', 'b3', '5'],
  '5':     ['1', '5'],
  dim:     ['1', 'b3', 'b5'],
  dim7:    ['1', 'b3', 'b5', 'bb7'],
  sus2:    ['1', '2', '5'],
  sus4:    ['1', '4', '5'],
  '7sus4': ['1', '4', '5', 'b7'],
  alt:     ['1', '3', 'b5'],
  aug:     ['1', '3', '#5'],
  '6':     ['1', '3', '5', '6'],
  '69':    ['1', '3', '5', '6', '9'],
  '7':     ['1', '3', '5', 'b7'],
  '7b5':   ['1', '3', 'b5', 'b7'],
  '7sg':   ['1', '3', '5', 'b7'],
  aug7:    ['1', '3', '#5', 'b7'],
  '9':     ['1', '3', '5', 'b7', '9'],
  '9b5':   ['1', '3', 'b5', 'b7', '9'],
  aug9:    ['1', '3', '#5', 'b7', '9'],
  '7b9':   ['1', '3', '5', 'b7', 'b9'],
  '7#9':   ['1', '3', '5', 'b7', '#9'],
  '11':    ['1', '3', '5', 'b7', '9', '11'],
  '9#11':  ['1', '3', '5', 'b7', '9', '#11'],
  '13':    ['1', '3', '5', 'b7', '9', '11', '13'],
  maj7:    ['1', '3', '5', '7'],
  maj7b5:  ['1', '3', 'b5', '7'],
  'maj7#5': ['1', '3', '#5', '7'],
  maj9:    ['1', '3', '5', '7', '9'],
  maj11:   ['1', '3', '5', '7', '9', '11'],
  maj13:   ['1', '3', '5', '7', '9', '11', '13'],
  m6:      ['1', 'b3', '5', '6'],
  m7:      ['1', 'b3', '5', 'b7'],
  m7b5:    ['1', 'b3', 'b5', 'b7'],
  m9:      ['1', 'b3', '5', 'b7', '9'],
  m69:     ['1', 'b3', '5', '6', '9'],
  m11:     ['1', 'b3', '5', 'b7', '9', '11'],
  mmaj7:   ['1', 'b3', '5', '7'],
  mmaj7b5: ['1', 'b3', 'b5', '7'],
  mmaj9:   ['1', 'b3', '5', '7', '9'],
  mmaj11:  ['1', 'b3', '5', '7', '9', '11'],
  add9:    ['1', '3', '5', '9'],
  madd9:   ['1', 'b3', '5', '9'],
  add4:    ['1', '3', '4', '5'],
  add11:   ['1', '3', '5', '11'],
}

// ── 音名拼写 ─────────────────────────────────────────────────────────────────

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11]

/** 根音名（C, C#, Eb, Db …）→ 音级；无法识别返回 -1 */
export function noteNameToPc(name: string): number {
  const m = /^([A-Ga-g])(#{1,2}|b{1,2})?$/.exec(name.replace('♯', '#').replace('♭', 'b'))
  if (!m) return -1
  const base = LETTER_PC[LETTERS.indexOf(m[1].toUpperCase())]
  const acc = m[2] ? (m[2][0] === '#' ? m[2].length : -m[2].length) : 0
  return ((base + acc) % 12 + 12) % 12
}

function accidental(n: number): string {
  if (n === 0) return ''
  if (n > 0) return '#'.repeat(n)
  return 'b'.repeat(-n)
}

// 不常见的拼写（E#、Cb、双升双降）附带等音名，方便识读
const SIMPLE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']

/** 按根音字母 + 级数拼出音名，例如 spell('Eb', 'b3') = 'Gb' */
export function spell(root: string, degree: string): string {
  const rootLetter = LETTERS.indexOf(root[0].toUpperCase())
  const rootPc = noteNameToPc(root)
  const num = Number(degree.replace(/[#b]/g, ''))
  const letterIdx = (rootLetter + num - 1) % 7
  const targetPc = (rootPc + DEGREE_SEMITONES[degree]) % 12
  let diff = targetPc - LETTER_PC[letterIdx]
  if (diff > 6) diff -= 12
  if (diff < -6) diff += 12
  return LETTERS[letterIdx] + accidental(diff)
}

// ── 构成音 ───────────────────────────────────────────────────────────────────

export interface ChordTone {
  name: string          // 乐理拼写，如 "Gb"
  alias?: string        // 不常见拼写的等音名，如 "B"（对应 "Cb"）
  degree: string        // 级数，如 "b3"
  pc: number            // 音级 0-11
}

export interface ChordSpelling {
  tones: ChordTone[]
  /** 斜线和弦的低音；若低音不在和弦音里，单独列出 */
  bass?: ChordTone & { inChord: boolean }
}

function tone(root: string, degree: string): ChordTone {
  const name = spell(root, degree)
  const pc = noteNameToPc(name)
  const simple = SIMPLE_NAMES[pc]
  const unusual = /##|bb|^E#|^B#|^Cb|^Fb/.test(name)
  return { name, degree, pc, ...(unusual && simple !== name ? { alias: simple } : {}) }
}

/** 斜线和弦后缀（"/E"、"m/B"）拆成 [三和弦类型, 低音名] */
function splitSlash(suffix: string): [string, string] | null {
  const m = /^(m?)\/(.+)$/.exec(suffix)
  if (!m) return null
  return [m[1] ? 'minor' : 'major', m[2]]
}

export function chordTones(root: string, suffix: string): ChordSpelling | null {
  if (noteNameToPc(root) < 0) return null
  const slash = splitSlash(suffix)
  const formula = CHORD_FORMULAS[slash ? slash[0] : suffix]
  if (!formula) return null
  const tones = formula.map(d => tone(root, d))
  if (!slash) return { tones }

  const bassPc = noteNameToPc(slash[1])
  if (bassPc < 0) return { tones }
  const inChordTone = tones.find(t => t.pc === bassPc)
  if (inChordTone) return { tones, bass: { ...inChordTone, inChord: true } }
  // 和弦外低音：用 db 给的名字，级数按半音距离近似标注
  const semis = ((bassPc - noteNameToPc(root)) % 12 + 12) % 12
  const degree = Object.keys(DEGREE_SEMITONES).find(d => DEGREE_SEMITONES[d] === semis) ?? '?'
  return { tones, bass: { name: slash[1], degree, pc: bassPc, inChord: false } }
}

/** 级数的友好标注：1 → 根音 */
export function degreeLabel(degree: string): string {
  return degree === '1' ? '根音' : degree.replace('b', '♭').replace('#', '♯')
}

// ── 和弦名 ───────────────────────────────────────────────────────────────────

/** 后缀的书写形式：major → ""，minor → "m"，其余原样（"m/B"、"maj7" …） */
export function suffixSymbol(suffix: string): string {
  if (suffix === 'major') return ''
  if (suffix === 'minor') return 'm'
  return suffix
}

export function chordDisplayName(root: string, suffix: string): string {
  return `${root}${suffixSymbol(suffix)}`
}

// ── 检索 ─────────────────────────────────────────────────────────────────────

// 与 app 内根音名一致的等音映射（chords-db 用 C# / Eb / F# / Ab / Bb）
const ROOT_CANON: Record<number, string> = {
  0: 'C', 1: 'C#', 2: 'D', 3: 'Eb', 4: 'E', 5: 'F', 6: 'F#', 7: 'G', 8: 'Ab', 9: 'A', 10: 'Bb', 11: 'B',
}

// 常见写法 → 内部后缀（区分大小写：M7 是大七，m7 是小七）
const ALIASES: Record<string, string> = {
  '': 'major', M: 'major', maj: 'major', major: 'major', '大三': 'major', '大调': 'major', '大': 'major',
  m: 'minor', min: 'minor', minor: 'minor', '-': 'minor', '小三': 'minor', '小调': 'minor', '小': 'minor',
  M7: 'maj7', Maj7: 'maj7', ma7: 'maj7', 'Δ': 'maj7', 'Δ7': 'maj7', '大七': 'maj7',
  mM7: 'mmaj7', 'm(maj7)': 'mmaj7', mMaj7: 'mmaj7', '-Δ7': 'mmaj7', '小大七': 'mmaj7',
  min7: 'm7', '-7': 'm7', '小七': 'm7',
  dom7: '7', '属七': '7',
  'ø': 'm7b5', 'ø7': 'm7b5', 'm7-5': 'm7b5', '-7b5': 'm7b5', '半减七': 'm7b5', '半减': 'm7b5',
  '°': 'dim', o: 'dim', '减': 'dim', '减三': 'dim', '减和弦': 'dim',
  '°7': 'dim7', o7: 'dim7', '减七': 'dim7',
  '+': 'aug', '#5': 'aug', '增': 'aug', '增三': 'aug', '增和弦': 'aug',
  '+7': 'aug7', '7#5': 'aug7', '7+5': 'aug7',
  sus: 'sus4', '7sus': '7sus4',
  add2: 'add9', madd2: 'madd9',
  '6/9': '69', 'm6/9': 'm69',
  '7-5': '7b5',
  power: '5', '强力': '5', '强力和弦': '5',
  M9: 'maj9', M11: 'maj11', M13: 'maj13',
}

export interface ChordQuery {
  root: string
  rest: string
}

/** 拆出根音（大小写不敏感，支持 ♯♭ 与等音，如 Db → C#）和剩余后缀部分 */
export function parseRoot(query: string): ChordQuery | null {
  const q = query.trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/\s+/g, '')
  const m = /^([A-Ga-g])([#b]?)(.*)$/.exec(q)
  if (!m) return null
  const pc = noteNameToPc(m[1].toUpperCase() + m[2])
  return { root: ROOT_CANON[pc], rest: m[3] }
}

/** 把后缀部分解析成内部后缀；斜线和弦按低音音级匹配 db 里的写法 */
export function resolveSuffix(rest: string, suffixes: string[]): string | null {
  const slash = /^(.*)\/([A-Ga-g][#b♯♭]?)$/.exec(rest)
  if (slash) {
    const quality = ALIASES[slash[1]] ?? slash[1]
    if (quality !== 'major' && quality !== 'minor') return null
    const bassPc = noteNameToPc(slash[2][0].toUpperCase() + slash[2].slice(1))
    const prefix = quality === 'minor' ? 'm/' : '/'
    return suffixes.find(s => s.startsWith(prefix) && s.length > prefix.length
      && noteNameToPc(s.slice(prefix.length)) === bassPc) ?? null
  }
  if (suffixes.includes(rest)) return rest
  const alias = ALIASES[rest] ?? ALIASES[rest.toLowerCase()]
  if (alias && suffixes.includes(alias)) return alias
  const byChinese = suffixes.find(s => prettifySuffix(s) === rest)
  return byChinese ?? null
}

export interface ChordSearchResult {
  root: string
  suffix: string
  name: string
}

/**
 * 根据输入给出候选和弦（最多 limit 个）。
 * - 完整写法优先：Am7、F#m7b5、Bbmaj7、G/B、CΔ7、C大七
 * - 前缀联想：Am → Am、Am7、Am6、Am9 …
 * - 只输入类型（如"大七"、"m7"）时沿用 fallbackRoot
 */
export function searchChords(
  query: string,
  suffixes: string[],
  exists: (root: string, suffix: string) => boolean,
  fallbackRoot: string,
  limit = 8,
): ChordSearchResult[] {
  const q = query.trim()
  if (!q) return []
  const parsed = parseRoot(q) ?? { root: fallbackRoot, rest: q.replace(/\s+/g, '') }
  const { root, rest } = parsed
  const out: ChordSearchResult[] = []
  const add = (suffix: string) => {
    if (out.some(r => r.suffix === suffix) || !exists(root, suffix)) return
    out.push({ root, suffix, name: chordDisplayName(root, suffix) })
  }

  const exact = resolveSuffix(rest, suffixes)
  if (exact) add(exact)

  const lower = rest.toLowerCase()
  const scored = suffixes
    .map((s, i) => {
      const sym = suffixSymbol(s)
      const nice = prettifySuffix(s)
      let score = -1
      if (sym.startsWith(rest)) score = 0
      else if (sym.toLowerCase().startsWith(lower)) score = 1
      else if (rest && nice !== s && nice.includes(rest)) score = 2
      return { s, i, score, len: sym.length }
    })
    .filter(x => x.score >= 0)
    // 同分时短的（更基础的）在前，再按 db 顺序
    .sort((a, b) => a.score - b.score || a.len - b.len || a.i - b.i)
  for (const { s } of scored) {
    if (out.length >= limit) break
    add(s)
  }
  return out.slice(0, limit)
}

// ── 指法上每根弦的音 ─────────────────────────────────────────────────────────

export interface StringTone {
  name: string      // 乐理拼写，如 "F#"
  degree: string    // 级数，如 "b3"；和弦外的音为 ""
  isRoot: boolean
  inChord: boolean
}

/**
 * 每根弦（0=低音E … 5=高音e）实际发出的音在这个和弦里的身份。
 * midis[i] 为该弦的 MIDI 音高，null = 闷弦。和弦外的音（个别错误指法、斜线和弦的外低音）
 * 仍给出音名，degree 为空或"低音"。
 */
export function stringTones(root: string, suffix: string, midis: (number | null)[]): (StringTone | null)[] {
  const sp = chordTones(root, suffix)
  return midis.map(m => {
    if (m === null) return null
    const pc = ((m % 12) + 12) % 12
    const t = sp?.tones.find(x => x.pc === pc)
    if (t) return { name: t.name, degree: t.degree, isRoot: t.degree === '1', inChord: true }
    if (sp?.bass && sp.bass.pc === pc) return { name: sp.bass.name, degree: '低音', isRoot: false, inChord: true }
    return { name: SIMPLE_NAMES[pc], degree: '', isRoot: false, inChord: false }
  })
}
