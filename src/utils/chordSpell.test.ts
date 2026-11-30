import { describe, it, expect } from 'vitest'
import guitarDb from '@tombatossals/chords-db/lib/guitar.json'
import type { ChordPosition, GuitarDb } from '../types/chord'
import { DB_KEY_TO_DISPLAY, ROOTS } from './dbUtils'
import { getFreq } from './sequencerUtils'
import { CHORD_SUFFIXES, getChordEntry } from '../data/chordDb'
import { CHORD_FIXES } from '../data/chordFixes'
import {
  CHORD_FORMULAS, chordTones, spell, parseRoot, resolveSuffix, searchChords, chordDisplayName, stringTones,
} from './chordSpell'

const db = guitarDb as unknown as GuitarDb
const SUFFIXES = [...db.suffixes, '5', 'add4', 'add11']
const names = (root: string, suffix: string) => chordTones(root, suffix)!.tones.map(t => t.name)

describe('chord formulas match the voicings the app plays', () => {
  // 用实际发声的音高（getFreq）核对：指法可以省略音，但不应多出公式外的音；
  // 斜线和弦的最低音应是标注的低音。
  function sounding(pos: ChordPosition): number[] {
    return [0, 1, 2, 3, 4, 5]
      .map(s => getFreq(pos, s))
      .filter((f): f is number => f !== null)
      .map(f => Math.round(12 * Math.log2(f / 440) + 69))
  }
  function fits(root: string, suffix: string, pos: ChordPosition): boolean {
    const sp = chordTones(root, suffix)!
    const allowed = new Set(sp.tones.map(t => t.pc))
    if (sp.bass) allowed.add(sp.bass.pc)
    const midi = sounding(pos)
    if (!midi.every(m => allowed.has(m % 12))) return false
    return !sp.bass || Math.min(...midi) % 12 === sp.bass.pc
  }

  // chords-db 原始数据里有少量错误指法（如 G add9 第 2 把位弹的是 F A C Ab），
  // 所以 db 和弦要求"多数"指法一致；我们自己生成或修正的和弦要求全部一致。
  const OWN = (root: string, suffix: string) =>
    ['5', 'add4', 'add11'].includes(suffix) || `${root}|${suffix}` in CHORD_FIXES

  for (const root of ROOTS) {
    for (const suffix of CHORD_SUFFIXES) {
      const entry = getChordEntry(root, suffix)
      if (!entry) continue
      it(`${root}${suffix}`, () => {
        expect(chordTones(root, suffix), `no formula for ${suffix}`).not.toBeNull()
        const ok = entry.positions.filter(p => fits(root, suffix, p)).length
        if (OWN(root, suffix)) expect(ok).toBe(entry.positions.length)
        else expect(ok * 2).toBeGreaterThanOrEqual(entry.positions.length)
      })
    }
  }

  it('每个 db 后缀都有公式', () => {
    for (const s of db.suffixes) {
      if (s.includes('/')) continue
      expect(CHORD_FORMULAS[s], s).toBeDefined()
    }
  })
})

describe('spelling', () => {
  it('按级数拼写字母', () => {
    expect(names('Eb', 'minor')).toEqual(['Eb', 'Gb', 'Bb'])
    expect(names('F#', 'major')).toEqual(['F#', 'A#', 'C#'])
    expect(names('B', '7')).toEqual(['B', 'D#', 'F#', 'A'])
    expect(names('Ab', 'maj7')).toEqual(['Ab', 'C', 'Eb', 'G'])
    expect(names('C', 'dim7')).toEqual(['C', 'Eb', 'Gb', 'Bbb'])
    expect(names('C', '9')).toEqual(['C', 'E', 'G', 'Bb', 'D'])
    expect(spell('C#', '3')).toBe('E#')
  })

  it('不常见拼写附带等音名', () => {
    const t = chordTones('C', 'dim7')!.tones[3]
    expect(t).toMatchObject({ name: 'Bbb', alias: 'A', degree: 'bb7' })
    expect(chordTones('C#', 'major')!.tones[1]).toMatchObject({ name: 'E#', alias: 'F' })
    expect(chordTones('C', 'major')!.tones[1].alias).toBeUndefined()
  })

  it('斜线和弦标出低音', () => {
    expect(chordTones('C', '/E')!.bass).toMatchObject({ name: 'E', inChord: true, degree: '3' })
    expect(chordTones('C', '/F')!.bass).toMatchObject({ name: 'F', inChord: false })
  })
})

describe('search', () => {
  const exists = (root: string, suffix: string) => {
    if (['5', 'add4', 'add11'].includes(suffix)) return true
    const key = Object.entries(DB_KEY_TO_DISPLAY).find(([, d]) => d === root)![0]
    return db.chords[key].some(e => e.suffix === suffix)
  }
  const first = (q: string, fallback = 'C') => searchChords(q, SUFFIXES, exists, fallback)[0]

  it('解析根音：大小写、等音、♯♭', () => {
    expect(parseRoot('am7')).toEqual({ root: 'A', rest: 'm7' })
    expect(parseRoot('Db')).toEqual({ root: 'C#', rest: '' })
    expect(parseRoot('G♭maj7')).toEqual({ root: 'F#', rest: 'maj7' })
    expect(parseRoot('A#m')).toEqual({ root: 'Bb', rest: 'm' })
    expect(parseRoot('大七')).toBeNull()
  })

  it.each([
    ['Am7', 'A', 'm7'],
    ['F#m7b5', 'F#', 'm7b5'],
    ['Bbmaj7', 'Bb', 'maj7'],
    ['CM7', 'C', 'maj7'],
    ['CΔ7', 'C', 'maj7'],
    ['Cø', 'C', 'm7b5'],
    ['C°7', 'C', 'dim7'],
    ['Dsus', 'D', 'sus4'],
    ['E', 'E', 'major'],
    ['em', 'E', 'minor'],
    ['C大七', 'C', 'maj7'],
    ['A小调', 'A', 'minor'],
    ['G5', 'G', '5'],
  ])('%s → %s %s', (q, root, suffix) => {
    expect(first(q)).toMatchObject({ root, suffix })
  })

  it('斜线和弦按低音匹配', () => {
    expect(resolveSuffix('/E', SUFFIXES)).toBe('/E')
    expect(first('C/E')).toMatchObject({ root: 'C', suffix: '/E', name: 'C/E' })
  })

  it('只输入类型时沿用当前根音', () => {
    expect(first('大七', 'G')).toMatchObject({ root: 'G', suffix: 'maj7' })
    expect(first('m7', 'D')).toMatchObject({ root: 'D', suffix: 'm7' })
  })

  it('前缀联想，基础和弦在前', () => {
    const r = searchChords('Am', SUFFIXES, exists, 'C').map(x => x.name)
    expect(r[0]).toBe('Am')
    expect(r).toContain('Am7')
    expect(r).toContain('Am6')
    expect(r.length).toBeLessThanOrEqual(8)
  })

  it('无法识别时返回空', () => {
    expect(searchChords('', SUFFIXES, exists, 'C')).toEqual([])
    expect(searchChords('xyz', SUFFIXES, exists, 'C')).toEqual([])
  })

  it('显示名', () => {
    expect(chordDisplayName('A', 'minor')).toBe('Am')
    expect(chordDisplayName('C', 'major')).toBe('C')
    expect(chordDisplayName('C', 'm/B')).toBe('Cm/B')
  })
})

describe('stringTones', () => {
  it('C 开放和弦 x32010 每根弦的音与级数', () => {
    const r = stringTones('C', 'major', [null, 48, 52, 55, 60, 64])
    expect(r.map(t => t && `${t.name}:${t.degree}`)).toEqual([null, 'C:1', 'E:3', 'G:5', 'C:1', 'E:3'])
    expect(r[1]!.isRoot).toBe(true)
  })

  it('按调内拼写：E♭m 的 G♭ 不写成 F#', () => {
    const r = stringTones('Eb', 'minor', [null, 51, 58, 63, 66, 70])
    expect(r.map(t => t?.name ?? null)).toEqual([null, 'Eb', 'Bb', 'Eb', 'Gb', 'Bb'])
  })

  it('斜线和弦的外低音标为低音，和弦外的音标为非和弦音', () => {
    expect(stringTones('C', '/F', [41])[0]).toMatchObject({ name: 'F', degree: '低音', inChord: true })
    expect(stringTones('C', 'major', [49])[0]).toMatchObject({ name: 'C#', degree: '', inChord: false })
  })
})
