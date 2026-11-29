import { describe, it, expect } from 'vitest'
import { buildMidi, chordMidiNotes } from './midiExport'
import { parseMidi } from './midiImport'
import type { ChordPosition } from '../types/chord'
import type { ChordSlot, MelodyNote } from '../types/audio'

// C 开放和弦 x32010
const C_OPEN: ChordPosition = { frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0], baseFret: 1, barres: [] }

const slot = (root: string | null, suffix: string | null = 'major', extra: Partial<ChordSlot> = {}): ChordSlot =>
  ({ root, suffix, positionIndex: 0, ...extra })

const emptyMelody = (n: number): (MelodyNote | null)[][] => Array.from({ length: n }, () => Array(16).fill(null))

// 读出音符轨（第二个 MTrk）里所有 note-on 的绝对 tick / 音高 / 通道
function noteOns(bytes: Uint8Array): { tick: number; note: number; ch: number }[] {
  const v = new DataView(bytes.buffer)
  let pos = 14
  pos += 8 + v.getUint32(pos + 4)              // 跳过速度轨
  const end = pos + 8 + v.getUint32(pos + 4)
  let p = pos + 8, tick = 0
  const out: { tick: number; note: number; ch: number }[] = []
  while (p < end) {
    let d = 0, b
    do { b = v.getUint8(p++); d = (d << 7) | (b & 0x7f) } while (b & 0x80)
    tick += d
    const st = v.getUint8(p++)
    if (st === 0xff) break
    const note = v.getUint8(p++), vel = v.getUint8(p++)
    if ((st & 0xf0) === 0x90 && vel > 0) out.push({ tick, note, ch: st & 0x0f })
  }
  return out
}

describe('chordMidiNotes', () => {
  it('优先使用所选指法的真实音高', () => {
    // x32010 → C3 E3 G3 C4 E4
    expect(chordMidiNotes(slot('C'), C_OPEN)).toEqual([48, 52, 55, 60, 64])
  })

  it('没有指法时按音程表兜底，覆盖扩展和弦与斜线和弦', () => {
    expect(chordMidiNotes(slot('A', 'm9'), null)).toEqual([57, 60 + 11, 60 + 0, 60 + 4, 60 + 7])
    expect(chordMidiNotes(slot('C', 'm/G'), null)).toEqual([48, 63, 67])
    expect(chordMidiNotes(slot(null, null), null)).toEqual([])
  })
})

describe('buildMidi', () => {
  const base = { bpm: 100, capo: 0, getPosition: () => C_OPEN }

  it('非扫弦模式每个和弦占整小节，忽略 noteValue', () => {
    const bytes = buildMidi({
      ...base, pattern: '53231323', timeSig: '4/4',
      chords: [slot('C', 'major', { noteValue: 4 }), slot('C')], melody: emptyMelody(2),
    })
    const bass = noteOns(bytes).filter(n => n.note === 48).map(n => n.tick)
    expect(bass).toEqual([0, 1920])
  })

  it('扫弦模式按 noteValue 计时，上扫反转弦序', () => {
    const bytes = buildMidi({
      ...base, pattern: 'strum', timeSig: '4/4',
      chords: [slot('C', 'major', { noteValue: 4 }), slot('C', 'major', { noteValue: 4, strumDir: 'U' })],
      melody: emptyMelody(2),
    })
    const ons = noteOns(bytes)
    expect(ons[0]).toMatchObject({ tick: 0, note: 48 })
    const second = ons.filter(n => n.tick >= 480)
    expect(second[0]).toMatchObject({ tick: 480, note: 64 })   // 上扫从高音弦开始
  })

  it('闷音不导出和弦音高，变调夹整体升调', () => {
    const bytes = buildMidi({
      ...base, capo: 2, pattern: 'strum', timeSig: '4/4',
      chords: [slot('C', 'major', { strumDir: 'X' }), slot('C')], melody: emptyMelody(2),
    })
    const ons = noteOns(bytes)
    expect(ons.every(n => n.tick >= 1920)).toBe(true)
    expect(ons[0].note).toBe(50)
  })

  it('6/8 一小节是 3 个四分音符长，与导入器往返一致', () => {
    const melody = emptyMelody(2)
    melody[0][0] = { semitone: 0, duration: 2 }
    melody[1][6] = { semitone: 7, duration: 2 }
    const bytes = buildMidi({
      ...base, pattern: '53231323', timeSig: '6/8', chords: [slot('C'), slot('C')], melody,
    })
    // 第二小节旋律起点 = 12 槽 + 6 槽 = 18 × 120 ticks
    expect(noteOns(bytes).filter(n => n.ch === 1).map(n => n.tick)).toEqual([0, 18 * 120])

    const back = parseMidi(bytes.slice().buffer)!
    expect(back.timeSig).toBe('6/8')
    expect(back.bpm).toBe(100)
    expect(back.melody[1][6]).toEqual({ semitone: 7, duration: 2 })
  })
})
