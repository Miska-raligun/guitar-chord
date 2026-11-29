import { useState, useRef, type ReactNode } from 'react'
import { encodeShareUrl } from '../../utils/shareUrl'
import { exportMidi } from '../../utils/midiExport'
import { downloadWav } from '../../utils/audioExport'
import { renderTab } from '../../utils/tabExport'
import { readMidiFile } from '../../utils/midiImport'
import { ROOTS } from '../../utils/dbUtils'
import { useChordDb } from '../../hooks/useChordDb'
import {
  IconShare, IconMetronome, IconMidi, IconUndo, IconRedo, IconMore, IconTarget,
  IconMinus, IconPlus, IconFileText, IconWave, IconUpload, IconChevronDown,
} from '../ui/icons'
import Popover from '../ui/Popover'
import TabViewModal from './TabViewModal'
import type { SequencerState, TimeSig, ChordSlot, MelodyNote } from '../../types/audio'
import type { useMetronome } from '../../hooks/useMetronome'
import type { LoopRange } from '../../hooks/useSequencer'

const PATTERNS: { id: SequencerState['pattern']; label: string }[] = [
  { id: '53231323', label: '民谣' },
  { id: 'x3231323', label: '切音' },
  { id: '3_12_3',   label: '古典' },
  { id: 'strum',    label: '扫弦' },
]

export const TS_BEATS: Record<string, number> = { '4/4': 4, '3/4': 3, '6/8': 6, '2/4': 2 }

const NOTE_DURATIONS = [
  { d: 16 as const, label: '全', title: '全音符' },
  { d: 8  as const, label: '半', title: '二分音符' },
  { d: 4  as const, label: '♩', title: '四分音符' },
  { d: 2  as const, label: '♪', title: '八分音符' },
  { d: 1  as const, label: '♬', title: '十六分音符' },
]

interface Props {
  state: SequencerState
  setBpm: (bpm: number) => void
  setPattern: (p: SequencerState['pattern']) => void
  setKeyRoot: (k: number) => void
  setTimeSig: (ts: TimeSig) => void
  setNoteDuration: (d: SequencerState['noteDuration']) => void
  setCapo: (capo: number) => void
  transpose: (semitones: number) => void
  metronome: ReturnType<typeof useMetronome>
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  countIn: boolean
  onCountInChange: (on: boolean) => void
  loopRange: LoopRange | null
  onLoopRangeChange: (r: LoopRange | null) => void
  rampOn: boolean
  onRampChange: (on: boolean) => void
  onImportMidi: (r: { bpm: number; timeSig: TimeSig; chords: ChordSlot[]; melody: (MelodyNote | null)[][] }) => void
  /** 工具栏右侧的主要操作（AI / 保存 / 曲库） */
  actions?: ReactNode
}

export default function ControlBar({
  state, setBpm, setPattern, setKeyRoot, setTimeSig, setNoteDuration, setCapo,
  transpose, metronome, canUndo, canRedo, onUndo, onRedo,
  countIn, onCountInChange, loopRange, onLoopRangeChange, rampOn, onRampChange, onImportMidi, actions,
}: Props) {
  const { bpm, pattern, keyRoot, timeSig, noteDuration, capo } = state
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function showToast(msg: string) {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2000)
  }
  const [tabText, setTabText] = useState<string | null>(null)
  const [wavBusy, setWavBusy] = useState(false)
  const { getChordEntry } = useChordDb()
  const fileRef = useRef<HTMLInputElement | null>(null)

  function positionOf(slot: ChordSlot) {
    if (!slot.root || !slot.suffix) return null
    return getChordEntry(slot.root, slot.suffix)?.positions[slot.positionIndex] ?? null
  }

  async function handleWav() {
    setWavBusy(true)
    showToast('正在渲染 WAV…')
    // 让按钮先渲染出"导出中"，再跑同步的离线渲染
    await new Promise(r => setTimeout(r, 30))
    try {
      downloadWav({
        bpm: state.bpm, pattern: state.pattern, timeSig: state.timeSig, capo: state.capo,
        chords: state.chords, melody: state.melody, getPosition: positionOf,
      })
    } finally {
      setWavBusy(false)
    }
  }

  function handleTab() {
    setTabText(renderTab({
      pattern: state.pattern, timeSig: state.timeSig, capo: state.capo,
      chords: state.chords, melody: state.melody, getPosition: positionOf,
    }))
  }

  async function handleMidiFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const r = await readMidiFile(f)
    if (!r) { alert('无法解析该 MIDI 文件') ; return }
    onImportMidi(r)
  }

  // TAP 测速：连点按钮取平均间隔
  const tapsRef = useRef<number[]>([])
  function handleTap() {
    const now = performance.now()
    const taps = tapsRef.current
    if (taps.length && now - taps[taps.length - 1] > 2000) taps.length = 0  // 停顿超 2 秒重新开始
    taps.push(now)
    if (taps.length > 6) taps.shift()
    if (taps.length >= 2) {
      const avg = (taps[taps.length - 1] - taps[0]) / (taps.length - 1)
      setBpm(Math.max(40, Math.min(200, Math.round(60000 / avg))))
    }
  }

  // 循环区间输入缓冲
  const totalBars = Math.max(1, state.chords.reduce((acc, c) => acc + 1 / (c.noteValue ?? 1), 0))
  function updateLoop(part: 'start' | 'end', v: number) {
    const cur = loopRange ?? { start: 1, end: Math.ceil(totalBars) }
    const next = { ...cur, [part]: Math.max(1, Math.min(64, Math.round(v) || 1)) }
    if (next.end < next.start) next.end = next.start
    onLoopRangeChange(next)
  }

  // Local text buffer for the BPM input — lets the user type freely (e.g. clear
  // the field, type "80") without each keystroke being clamped back into state.
  // 外部 bpm 变化时同步缓冲（渲染期调整，避免 effect 级联渲染）。
  const [bpmInput, setBpmInput] = useState(String(bpm))
  const [lastBpm, setLastBpm] = useState(bpm)
  if (lastBpm !== bpm) {
    setLastBpm(bpm)
    setBpmInput(String(bpm))
  }

  function commitBpm() {
    const n = Math.max(40, Math.min(200, Math.round(Number(bpmInput)) || bpm))
    setBpm(n)
    setBpmInput(String(n))
  }

  function handleShare() {
    const url = encodeShareUrl(state)
    navigator.clipboard.writeText(url).then(
      () => showToast('分享链接已复制'),
      () => showToast('复制失败，请检查剪贴板权限'),
    )
  }

  function handleMidi() {
    exportMidi({
      bpm: state.bpm, pattern: state.pattern, timeSig: state.timeSig, capo: state.capo,
      chords: state.chords, melody: state.melody, getPosition: positionOf,
    })
  }

  function stepBpm(delta: number) {
    setBpm(Math.max(40, Math.min(200, bpm + delta)))
  }

  const practiceCount = (countIn ? 1 : 0) + (rampOn ? 1 : 0) + (loopRange ? 1 : 0)
  const selectCls = 'appearance-none bg-transparent text-zinc-100 text-xs font-semibold outline-none cursor-pointer [&>option]:bg-zinc-900'

  return (
    <>
      <div className="relative z-20 glass border-x-0 border-t-0 px-3 md:px-4 py-2.5 space-y-2">
        {/* ── 设置区：调 / 变调夹 / 速度 / 节拍器 / 节奏型 / 拍号 / 时值（窄屏自动换行） ── */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="tool-btn gap-1 shrink-0">
            <span className="text-zinc-500">调</span>
            <select value={keyRoot} onChange={e => setKeyRoot(Number(e.target.value))} aria-label="调" className={selectCls}>
              {ROOTS.map((r, i) => <option key={r} value={i}>{r}</option>)}
            </select>
          </label>

          <label className="tool-btn gap-1 shrink-0">
            <span className="text-zinc-500">Capo</span>
            <select value={capo} onChange={e => setCapo(Number(e.target.value))} aria-label="变调夹品位" className={selectCls}>
              {Array.from({ length: 8 }, (_, i) => (
                <option key={i} value={i}>{i === 0 ? '无' : `${i}品`}</option>
              ))}
            </select>
          </label>

          <div className="seg">
            <button onClick={() => stepBpm(-1)} aria-label="减慢" className="seg-item px-2"><IconMinus className="w-3.5 h-3.5" /></button>
            <label className="flex items-baseline gap-1 px-1">
              <input
                type="number" min={40} max={200} value={bpmInput}
                onChange={e => setBpmInput(e.target.value)}
                onBlur={commitBpm}
                onKeyDown={e => { if (e.key === 'Enter') commitBpm() }}
                aria-label="BPM"
                className="w-9 bg-transparent text-center text-sm font-bold tabular-nums text-zinc-100 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <span className="hidden sm:inline text-[10px] font-semibold text-zinc-500">BPM</span>
            </label>
            <button onClick={() => stepBpm(1)} aria-label="加快" className="seg-item px-2"><IconPlus className="w-3.5 h-3.5" /></button>
            <button
              onClick={handleTap}
              title="连续点击测速"
              className="seg-item px-2 text-[10px] font-bold tracking-wider active:bg-amber-500 active:text-zinc-950"
            >TAP</button>
          </div>

          <button
            onClick={() => metronome.toggle(bpm, TS_BEATS[timeSig] ?? 4)}
            title="节拍器"
            aria-pressed={metronome.isRunning}
            className={`tool-btn shrink-0 ${metronome.isRunning ? 'tool-btn-on' : ''}`}
          >
            <IconMetronome className="w-3.5 h-3.5" />
            {metronome.isRunning ? (
              <span className="flex gap-[3px]">
                {Array.from({ length: metronome.beatsPerBar }, (_, i) => (
                  <span
                    key={i}
                    className={`inline-block w-1.5 h-1.5 rounded-full ${
                      i === metronome.currentBeat ? 'bg-amber-300 shadow-glow-sm' : 'bg-zinc-600'
                    }`}
                  />
                ))}
              </span>
            ) : <span className="hidden sm:inline">节拍器</span>}
          </button>

          <div className="seg" role="radiogroup" aria-label="节奏型">
            {PATTERNS.map(p => (
              <button
                key={p.id}
                role="radio"
                aria-checked={pattern === p.id}
                onClick={() => setPattern(p.id)}
                className={`seg-item ${pattern === p.id ? 'seg-item-active' : ''}`}
              >{p.label}</button>
            ))}
          </div>

          <div className="seg" role="radiogroup" aria-label="拍号">
            {(['4/4', '3/4', '6/8', '2/4'] as const).map(ts => (
              <button
                key={ts}
                role="radio"
                aria-checked={timeSig === ts}
                onClick={() => setTimeSig(ts)}
                className={`seg-item px-2 font-mono ${timeSig === ts ? 'seg-item-active' : ''}`}
              >{ts}</button>
            ))}
          </div>

          <div className="seg" role="radiogroup" aria-label="旋律输入时值">
            {NOTE_DURATIONS.map(({ d, label, title }) => (
              <button
                key={d}
                role="radio"
                aria-checked={noteDuration === d}
                onClick={() => setNoteDuration(d)}
                title={title}
                className={`seg-item px-2 min-w-7 ${noteDuration === d ? 'seg-item-active' : ''}`}
              >{label}</button>
            ))}
          </div>
        </div>

        {/* ── 工具栏 ── */}
        <div className="flex items-center gap-1.5">
          <button onClick={onUndo} disabled={!canUndo} title="撤销 (Ctrl+Z)" aria-label="撤销" className="tool-btn px-0 w-9">
            <IconUndo />
          </button>
          <button onClick={onRedo} disabled={!canRedo} title="重做 (Ctrl+Shift+Z)" aria-label="重做" className="tool-btn px-0 w-9">
            <IconRedo />
          </button>

          <Popover
            label="练习选项"
            trigger={<>
              <IconTarget className="w-3.5 h-3.5" />练习
              {practiceCount > 0
                ? <span className="grid place-items-center h-4 min-w-4 px-1 rounded-full bg-amber-500 text-[10px] font-bold text-zinc-950">{practiceCount}</span>
                : <IconChevronDown className="w-3 h-3 text-zinc-500" />}
            </>}
          >
            {() => (
              <div className="p-1 space-y-1">
                <div className="menu-label">练习辅助</div>
                <ToggleRow
                  on={countIn}
                  onChange={onCountInChange}
                  title="预备拍"
                  desc="播放前先响一小节节拍器"
                />
                <ToggleRow
                  on={rampOn}
                  onChange={onRampChange}
                  title="渐进加速"
                  desc="从 70% 速度起步，每遍 +5%"
                />
                <ToggleRow
                  on={!!loopRange}
                  onChange={on => onLoopRangeChange(on ? { start: 1, end: Math.ceil(totalBars) } : null)}
                  title="区间循环"
                  desc="只循环指定的小节"
                />
                {loopRange && (
                  <div className="flex items-center gap-2 px-2.5 pb-2 text-xs text-zinc-400">
                    第
                    <input
                      type="number" min={1} max={64} value={loopRange.start}
                      onChange={e => updateLoop('start', Number(e.target.value))}
                      aria-label="循环起始小节"
                      className="w-12 h-8 bg-zinc-950/60 text-zinc-100 rounded-lg border border-white/10 outline-none text-center focus:border-amber-500"
                    />
                    –
                    <input
                      type="number" min={1} max={64} value={loopRange.end}
                      onChange={e => updateLoop('end', Number(e.target.value))}
                      aria-label="循环结束小节"
                      className="w-12 h-8 bg-zinc-950/60 text-zinc-100 rounded-lg border border-white/10 outline-none text-center focus:border-amber-500"
                    />
                    小节
                  </div>
                )}
              </div>
            )}
          </Popover>

          <div className="flex-1" />

          {actions}

          <Popover label="更多" align="right" triggerClassName="tool-btn px-0 w-9" trigger={<IconMore />}>
            {close => (
              <div>
                <div className="menu-label">移调（和弦与旋律一起）</div>
                <div className="grid grid-cols-5 gap-1 px-1.5 pb-1.5">
                  {[-5, -4, -3, -2, -1, +1, +2, +3, +4, +5].map(n => (
                    <button
                      key={n}
                      onClick={() => transpose(n)}
                      title={`移调 ${n > 0 ? '+' : ''}${n} 半音`}
                      className="h-8 rounded-lg text-xs font-mono bg-white/[0.04] text-zinc-300 hover:bg-amber-500/20 hover:text-amber-300"
                    >{n > 0 ? `+${n}` : n}</button>
                  ))}
                </div>
                <div className="my-1 h-px bg-white/[0.06]" />
                <div className="menu-label">导出与分享</div>
                <button className="menu-item" onClick={() => { close(); handleShare() }}>
                  <IconShare className="w-4 h-4 text-fuchsia-400" />复制分享链接
                </button>
                <button className="menu-item" onClick={() => { close(); handleTab() }}>
                  <IconFileText className="w-4 h-4 text-zinc-400" />查看六线谱
                </button>
                <button className="menu-item" disabled={wavBusy} onClick={() => { close(); handleWav() }}>
                  <IconWave className="w-4 h-4 text-zinc-400" />导出 WAV 音频
                </button>
                <button className="menu-item" onClick={() => { close(); handleMidi() }}>
                  <IconMidi className="w-4 h-4 text-zinc-400" />导出 MIDI
                </button>
                <button className="menu-item" onClick={() => { close(); fileRef.current?.click() }}>
                  <IconUpload className="w-4 h-4 text-zinc-400" />导入 MIDI 旋律
                </button>
              </div>
            )}
          </Popover>
          <input
            ref={fileRef}
            type="file"
            accept=".mid,.midi,audio/midi"
            onChange={handleMidiFile}
            className="hidden"
            aria-hidden="true"
          />
        </div>
      </div>

      {toast && (
        <div className="fixed inset-x-0 bottom-36 md:bottom-24 z-50 flex justify-center px-4 pointer-events-none">
          <div role="status" className="popover-enter max-w-full rounded-full glass px-4 py-2 text-sm text-zinc-100 shadow-2xl shadow-black/60">
            {toast}
          </div>
        </div>
      )}

      {tabText !== null && <TabViewModal text={tabText} onClose={() => setTabText(null)} />}
    </>
  )
}

function ToggleRow({ on, onChange, title, desc }: { on: boolean; onChange: (on: boolean) => void; title: string; desc: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="menu-item justify-between"
    >
      <span>
        <span className="block text-sm text-zinc-100">{title}</span>
        <span className="block text-[11px] text-zinc-500">{desc}</span>
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full ${on ? 'bg-gradient-to-r from-amber-500 to-fuchsia-500' : 'bg-zinc-700'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
      </span>
    </button>
  )
}
