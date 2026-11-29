import type { ChordPosition } from '../types/chord'
import type { ChordSlot, MelodyNote, SequencerState, TimeSig } from '../types/audio'
import { SUFFIX_INTERVALS } from '../data/chordTemplates'
import { NOTE_NAMES } from './noteUtils'
import { getMasterSlotsPerBar, getChordMasterDuration, getFreq } from './sequencerUtils'

// 把编曲导出为标准 MIDI 文件（type 1：速度轨 + 音符轨）。
// 时间轴与实时播放 / WAV 导出一致：1 个主网格槽 = 1 个十六分音符，
// 扫弦模式下每个和弦事件按 noteValue 计时，其他节奏型每个事件固定一小节。

const PPQ = 480                 // ticks per quarter note
const TICKS_PER_SLOT = PPQ / 4  // 主网格槽 = 十六分音符
const STRUM_SPREAD = 5          // 和弦内相邻弦的起音错开（tick），模拟扫弦
const RELEASE_GAP = 10          // 音符提前松开，避免同音相连时粘在一起

// ── binary helpers ──────────────────────────────────────────────────────────

function vlq(n: number): number[] {
  const bytes = [n & 0x7f]
  n >>>= 7
  while (n > 0) { bytes.unshift((n & 0x7f) | 0x80); n >>>= 7 }
  return bytes
}

function u32(n: number): number[] {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
}
function u16(n: number): number[] { return [(n >>> 8) & 0xff, n & 0xff] }

function buildChunk(tag: string, data: number[]): number[] {
  return [...tag.split('').map(c => c.charCodeAt(0)), ...u32(data.length), ...data]
}

// ── note events ─────────────────────────────────────────────────────────────

interface NoteEvent { tick: number; on: boolean; channel: number; note: number; velocity: number }

function eventsToBytes(events: NoteEvent[]): number[] {
  // 同一 tick 上先 note-off 再 note-on，保证同音重复时不会被立即掐断
  events.sort((a, b) => a.tick - b.tick || (a.on ? 1 : -1))
  const bytes: number[] = []
  let cursor = 0
  for (const ev of events) {
    bytes.push(...vlq(ev.tick - cursor))
    cursor = ev.tick
    bytes.push((ev.on ? 0x90 : 0x80) | ev.channel, ev.note, ev.velocity)
  }
  bytes.push(0, 0xff, 0x2f, 0)  // end of track
  return bytes
}

// 和弦发声的 MIDI 音高（低音在前）：优先用所选指法的真实音高，
// 没有指法时按和弦类型的音程表兜底（斜线和弦取斜线前的部分）。
export function chordMidiNotes(slot: ChordSlot, pos: ChordPosition | null): number[] {
  if (pos) {
    const notes: number[] = []
    for (let s = 0; s < 6; s++) {
      const f = getFreq(pos, s)
      if (f !== null) notes.push(Math.round(12 * Math.log2(f / 440) + 69))
    }
    if (notes.length) return notes
  }
  const root = slot.root ? NOTE_NAMES.indexOf(slot.root) : -1
  if (root < 0) return []
  const base = (slot.suffix ?? 'major').split('/')[0]
  const isMinor = base === 'm' || (base.startsWith('m') && !base.startsWith('maj'))
  const intervals = SUFFIX_INTERVALS[base] ?? (isMinor ? SUFFIX_INTERVALS.minor : SUFFIX_INTERVALS.major)
  // 根音放在 C3 八度，其余音放在 C4 八度
  return intervals.map((iv, i) => (i === 0 ? 48 : 60) + ((root + iv) % 12))
}

// ── main export ─────────────────────────────────────────────────────────────

export interface MidiExportInput {
  bpm: number
  pattern: SequencerState['pattern']
  timeSig: TimeSig
  chords: ChordSlot[]
  melody: (MelodyNote | null)[][]
  capo?: number   // 变调夹：全部音符整体升高对应半音
  getPosition: (slot: ChordSlot) => ChordPosition | null
}

export function buildMidi({ bpm, pattern, timeSig, chords, melody, capo = 0, getPosition }: MidiExportInput): Uint8Array {
  const [tsNum, tsDen] = timeSig.split('/').map(Number)
  const master  = getMasterSlotsPerBar(timeSig)
  const isStrum = pattern === 'strum'

  // ── tempo track ─────────────────────────────────────────────────────────
  const us = Math.round(60_000_000 / bpm)
  const tempoBytes: number[] = [
    ...vlq(0), 0xff, 0x58, 4, tsNum, Math.round(Math.log2(tsDen)), 24, 8,
    ...vlq(0), 0xff, 0x51, 3, (us >>> 16) & 0xff, (us >>> 8) & 0xff, us & 0xff,
    0, 0xff, 0x2f, 0,
  ]

  // ── note events ─────────────────────────────────────────────────────────
  const events: NoteEvent[] = []
  const clamp = (n: number) => Math.max(0, Math.min(127, n))

  let tick = 0
  chords.forEach((slot, idx) => {
    const spanSlots = isStrum ? getChordMasterDuration(slot, timeSig) : master
    const spanTicks = spanSlots * TICKS_PER_SLOT

    // 闷音（X）是打击性的，不导出音高
    if (slot.root && slot.strumDir !== 'X') {
      const notes = chordMidiNotes(slot, getPosition(slot))
      const upStrum = isStrum && slot.strumDir === 'U'
      const ordered = upStrum ? [...notes].reverse() : notes
      ordered.forEach((n, i) => {
        const note = clamp(n + capo)
        const onTick = tick + Math.min(i * STRUM_SPREAD, spanTicks / 2)
        events.push({ tick: onTick, on: true, channel: 0, note, velocity: i === 0 ? 90 : 70 })
        events.push({ tick: Math.max(onTick + 1, tick + spanTicks - RELEASE_GAP), on: false, channel: 0, note, velocity: 0 })
      })
    }

    // 旋律：与 WAV 导出相同的音高（C4 起的一个八度）
    const row = melody[idx] ?? []
    for (let s = 0; s < spanSlots; s++) {
      const m = row[s]
      if (!m) continue
      const note = clamp(60 + m.semitone + capo)
      const onTick = tick + s * TICKS_PER_SLOT
      const offTick = onTick + Math.max(1, m.duration) * TICKS_PER_SLOT - RELEASE_GAP
      events.push({ tick: onTick, on: true, channel: 1, note, velocity: 100 })
      events.push({ tick: offTick, on: false, channel: 1, note, velocity: 0 })
    }

    tick += spanTicks
  })

  return new Uint8Array([
    ...buildChunk('MThd', [...u16(1), ...u16(2), ...u16(PPQ)]),
    ...buildChunk('MTrk', tempoBytes),
    ...buildChunk('MTrk', eventsToBytes(events)),
  ])
}

export function exportMidi(input: MidiExportInput): void {
  const blob = new Blob([buildMidi(input) as Uint8Array<ArrayBuffer>], { type: 'audio/midi' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url
  a.download = `guitar-chord-${new Date().toISOString().slice(0, 10)}.mid`
  a.click()
  // 立即 revoke 在部分浏览器（Safari / Firefox）会让下载失败
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
