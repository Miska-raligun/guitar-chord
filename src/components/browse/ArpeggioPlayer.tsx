import { IconPlay, IconStop } from '../ui/icons'
import type { ChordPosition } from '../../types/chord'
import type { ArpeggioPattern, ArpeggioState } from '../../types/audio'

interface Props {
  position: ChordPosition
  arpeggioState: ArpeggioState
  onPlay: (position: ChordPosition, pattern: ArpeggioPattern, bpm: number) => void
  onStop: () => void
  onPatternChange: (pattern: ArpeggioPattern) => void
  onBpmChange: (bpm: number) => void
}

const PATTERNS: { id: ArpeggioPattern; title: string; sub: string }[] = [
  { id: '53231323', title: '根·3231323', sub: '民谣指法' },
  { id: 'x3231323', title: 'x·3231323',  sub: '切音指法' },
  { id: '3_12_3',   title: '根·3·12·3', sub: '抒情指法' },
  { id: 'strum',    title: 'DDUUDU',     sub: '扫弦' },
  { id: 'custom',   title: '自定义',     sub: '节奏型' },
]

export default function ArpeggioPlayer({
  position, arpeggioState, onPlay, onStop, onPatternChange, onBpmChange,
}: Props) {
  const { isPlaying, bpm, pattern } = arpeggioState

  return (
    <div className="w-full space-y-3">
      <div className="text-xs text-zinc-400 uppercase tracking-wider">伴奏节奏型</div>

      {/* 2列×3行，最后一个占满一行 */}
      <div className="grid grid-cols-2 gap-2">
        {PATTERNS.slice(0, 4).map(({ id, title, sub }) => (
          <button
            key={id}
            onClick={() => onPatternChange(id)}
            aria-pressed={pattern === id}
            className={`flex flex-col items-center py-2.5 px-2 rounded-xl text-xs font-medium leading-tight border ${
              pattern === id
                ? 'border-transparent bg-gradient-to-b from-amber-400 to-amber-600 text-zinc-950 shadow-glow-sm'
                : 'border-white/[0.06] bg-zinc-900/80 text-zinc-300 hover:border-white/15 hover:text-white'
            }`}
          >
            <span className="font-mono font-bold text-[11px]">{title}</span>
            <span className={`mt-0.5 text-[10px] ${pattern === id ? 'text-zinc-800' : 'text-zinc-500'}`}>{sub}</span>
          </button>
        ))}
      </div>

      {/* 自定义节奏型独占一行 */}
      <button
        onClick={() => onPatternChange('custom')}
        aria-pressed={pattern === 'custom'}
        className={`w-full py-2.5 rounded-xl text-xs font-medium flex items-center justify-center gap-2 border ${
          pattern === 'custom'
            ? 'border-transparent bg-gradient-to-b from-amber-400 to-amber-600 text-zinc-950 shadow-glow-sm'
            : 'border-dashed border-white/15 text-zinc-300 hover:border-white/30 hover:text-white'
        }`}
      >
        <span>自定义节奏型</span>
      </button>

      <div className="flex items-center gap-3">
        <span className="text-xs text-zinc-400 w-12">速度</span>
        <input
          type="range" min={40} max={200} step={5} value={bpm}
          onChange={e => onBpmChange(Number(e.target.value))}
          className="flex-1 accent-amber-500"
        />
        <span className="text-xs text-zinc-300 w-16 text-right tabular-nums">{bpm} BPM</span>
      </div>

      <button
        onClick={() => isPlaying ? onStop() : onPlay(position, pattern, bpm)}
        className={`w-full h-12 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 ${
          isPlaying
            ? 'bg-zinc-800 text-zinc-100 border border-amber-500/40 shadow-glow-sm'
            : 'btn-primary'
        }`}
      >
        {isPlaying
          ? <><IconStop className="w-4 h-4" /> 停止</>
          : <><IconPlay className="w-4 h-4" /> 播放伴奏</>
        }
      </button>
    </div>
  )
}
