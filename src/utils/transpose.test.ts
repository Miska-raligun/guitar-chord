import { describe, it, expect } from 'vitest'
import { transposeChord, transposeSlots, transposeMelody, guessKey, normShift } from './transpose'
import { getChordEntry, CHORD_SUFFIXES } from '../data/chordDb'
import type { ChordSlot } from '../types/audio'

const exists = (r: string, s: string) => !!getChordEntry(r, s)
const slot = (root: string, suffix: string, positionIndex = 0): ChordSlot => ({ root, suffix, positionIndex })

describe('transposeChord', () => {
  it('D 调 → A 调（+7）', () => {
    const prog = [['D', 'major'], ['G', 'major'], ['A', '7'], ['B', 'minor'], ['F#', 'm7']] as const
    expect(prog.map(([r, s]) => transposeChord(r, s, 7, exists, CHORD_SUFFIXES)))
      .toEqual([
        { root: 'A', suffix: 'major' }, { root: 'D', suffix: 'major' }, { root: 'E', suffix: '7' },
        { root: 'F#', suffix: 'minor' }, { root: 'C#', suffix: 'm7' },
      ])
  })

  it('负数偏移等价于反向移调，根音用和弦库的写法', () => {
    expect(transposeChord('D', 'major', -2, exists, CHORD_SUFFIXES)).toEqual({ root: 'C', suffix: 'major' })
    expect(transposeChord('C', 'minor', 3, exists, CHORD_SUFFIXES)).toEqual({ root: 'Eb', suffix: 'minor' })
    expect(transposeChord('Bb', 'major', 2, exists, CHORD_SUFFIXES)).toEqual({ root: 'C', suffix: 'major' })
  })

  it('斜线和弦连低音一起移', () => {
    expect(transposeChord('C', '/E', 2, exists, CHORD_SUFFIXES)).toEqual({ root: 'D', suffix: '/F#' })
    expect(transposeChord('D', '/F#', -2, exists, CHORD_SUFFIXES)).toEqual({ root: 'C', suffix: '/E' })
  })

  it('目标调没有该斜线和弦时退回普通和弦', () => {
    expect(transposeChord('C', '/E', 1, exists, CHORD_SUFFIXES)).toEqual({ root: 'C#', suffix: 'major', droppedBass: true })
    expect(transposeChord('A', 'm/G', 1, exists, CHORD_SUFFIXES)).toEqual({ root: 'Bb', suffix: 'minor', droppedBass: true })
  })

  it('所有常用和弦转到 12 个调后都有按法', () => {
    const common = ['major', 'minor', '7', 'maj7', 'm7', 'sus2', 'sus4', 'add9', '5', 'dim', 'aug', '6', '9']
    for (const s of common) for (let k = 0; k < 12; k++) {
      const t = transposeChord('C', s, k, exists, CHORD_SUFFIXES)
      expect(exists(t.root, t.suffix), `${t.root}${s}`).toBe(true)
    }
  })
})

describe('transposeSlots', () => {
  it('空小节不变，换和弦后把位回到第一个', () => {
    const out = transposeSlots([slot('D', 'major', 3), { root: null, suffix: null, positionIndex: 0 }], 7, exists, CHORD_SUFFIXES)
    expect(out[0]).toEqual({ root: 'A', suffix: 'major', positionIndex: 0 })
    expect(out[1].root).toBeNull()
  })

  it('保留时值和扫弦方向；偏移为 0 时原样返回', () => {
    const chords = [{ ...slot('G', 'major'), noteValue: 4 as const, strumDir: 'U' as const }]
    expect(transposeSlots(chords, 12, exists, CHORD_SUFFIXES)).toBe(chords)
    expect(transposeSlots(chords, 2, exists, CHORD_SUFFIXES)[0]).toMatchObject({ root: 'A', noteValue: 4, strumDir: 'U' })
  })
})

describe('transposeMelody', () => {
  it('音级取模，指板音同弦挪品', () => {
    const out = transposeMelody([[{ semitone: 11, duration: 4 }, { semitone: 2, duration: 2, string: 4, fret: 3 }, null]], 2)
    expect(out[0][0]).toEqual({ semitone: 1, duration: 4 })
    expect(out[0][1]).toEqual({ semitone: 4, duration: 2, string: 4, fret: 5 })
    expect(out[0][2]).toBeNull()
  })

  it('品位越界时往下一个八度挪，挪不了就去掉弦品', () => {
    const [[a]] = transposeMelody([[{ semitone: 0, duration: 4, string: 0, fret: 14 }]], 3)
    expect(a).toEqual({ semitone: 3, duration: 4, string: 0, fret: 5 })
    const [[b]] = transposeMelody([[{ semitone: 0, duration: 4, string: 0, fret: 0 }]], 0)
    expect(b).toEqual({ semitone: 0, duration: 4, string: 0, fret: 0 })
  })
})

describe('guessKey', () => {
  it('能认出常见进行的调', () => {
    expect(guessKey(['D', 'A', 'B', 'G'].map((r, i) => slot(r, i === 2 ? 'minor' : 'major')))).toBe(2)   // D 调 1-5-6-4
    expect(guessKey([slot('G', 'major'), slot('E', 'minor'), slot('C', 'major'), slot('D', '7')])).toBe(7)
    expect(guessKey([slot('A', 'minor'), slot('F', 'major'), slot('C', 'major'), slot('G', 'major')])).toBe(0)
    expect(guessKey([slot('E', 'major'), slot('A', 'major'), slot('B', '7'), slot('E', 'major')])).toBe(4)
  })

  it('没有和弦时返回 null', () => {
    expect(guessKey([{ root: null, suffix: null, positionIndex: 0 }])).toBeNull()
  })
})

it('normShift', () => {
  expect([-1, 0, 12, 14, -13].map(normShift)).toEqual([11, 0, 0, 2, 11])
})
