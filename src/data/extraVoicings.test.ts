import { describe, it, expect } from 'vitest'
import { EXTRA_SHAPES, EXTRA_VOICINGS } from './extraVoicings'
import { getChordEntry } from './chordDb'
import { chordTones } from '../utils/chordSpell'
import { getFreq } from '../utils/sequencerUtils'

const midiOf = (f: number) => Math.round(12 * Math.log2(f / 440) + 69)

describe('补充的开放按法', () => {
  for (const [key, positions] of Object.entries(EXTRA_VOICINGS)) {
    const [root, suffix] = key.split('|')
    positions.forEach((pos, n) => {
      it(`${root}${suffix} ${EXTRA_SHAPES[key][n]}`, () => {
        const sounding = [0, 1, 2, 3, 4, 5]
          .map(s => getFreq(pos, s))
          .filter((f): f is number => f !== null)
          .map(midiOf)
        const pcs = new Set(sounding.map(m => m % 12))
        const sp = chordTones(root, suffix)!
        const tonePcs = sp.tones.map(t => t.pc)
        // 没有和弦外的音
        for (const pc of pcs) expect(tonePcs).toContain(pc)
        // 和弦音都在（5 音可省略）
        for (const t of sp.tones) if (t.degree !== '5') expect(pcs.has(t.pc), `missing ${t.name}`).toBe(true)
        // 最低音是根音
        expect(Math.min(...sounding) % 12).toBe(tonePcs[0])
      })
    })
  }

  it('出现在和弦页的第一个把位', () => {
    expect(getChordEntry('E', 'sus2')!.positions[0].frets).toEqual([0, 2, 4, 4, 0, 0])
    expect(getChordEntry('F', 'sus2')!.positions[0].frets).toEqual([-1, -1, 3, 0, 1, 3])
    // 原有的 4 个把位仍在
    expect(getChordEntry('E', 'sus2')!.positions).toHaveLength(5)
  })

  it('开放按法的指法：Esus2 用 1、3、4 指', () => {
    expect(getChordEntry('E', 'sus2')!.positions[0].fingers).toEqual([0, 1, 3, 4, 0, 0])
  })

  it('同一和弦的数据引用稳定', () => {
    expect(getChordEntry('E', 'sus2')).toBe(getChordEntry('E', 'sus2'))
  })
})
