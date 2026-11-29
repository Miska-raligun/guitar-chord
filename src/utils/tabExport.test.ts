import { describe, it, expect } from 'vitest'
import { renderTab } from './tabExport'
import type { ChordPosition } from '../types/chord'
import type { ChordSlot, MelodyNote } from '../types/audio'

const C_OPEN: ChordPosition = { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1, barres: [] }
const slot = (root: string | null, suffix: string | null = 'major'): ChordSlot => ({ root, suffix, positionIndex: 0 })
const emptyMelody = (n: number): (MelodyNote | null)[][] => Array.from({ length: n }, () => Array(16).fill(null))

describe('renderTab', () => {
  it('高音 e 弦在上，低音 E 弦在下，闷弦留空', () => {
    const text = renderTab({
      pattern: '53231323', timeSig: '4/4', capo: 0,
      chords: [slot('C')], melody: emptyMelody(1), getPosition: () => C_OPEN,
    })
    const lines = text.split('\n')
    expect(lines[0].trim()).toBe('C')
    expect(lines[1]).toBe('e|--0---|-')
    expect(lines[2]).toBe('B|--1---|-')
    expect(lines[5]).toBe('A|--3---|-')
    expect(lines[6]).toBe('E|------|-')
  })

  it('标注变调夹并使用和弦后缀', () => {
    const text = renderTab({
      pattern: '53231323', timeSig: '4/4', capo: 3,
      chords: [slot('A', 'm7')], melody: emptyMelody(1), getPosition: () => null,
    })
    expect(text.startsWith('Capo 3 品\n')).toBe(true)
    expect(text).toContain('Am7')
  })

  it('每行最多排 4 个小节', () => {
    const chords = Array.from({ length: 5 }, () => slot('C'))
    const text = renderTab({
      pattern: '53231323', timeSig: '4/4', capo: 0,
      chords, melody: emptyMelody(5), getPosition: () => C_OPEN,
    })
    const eLines = text.split('\n').filter(l => l.startsWith('e|'))
    expect(eLines).toHaveLength(2)
    expect(eLines[0].split('|').length - 2).toBe(4)
  })
})
