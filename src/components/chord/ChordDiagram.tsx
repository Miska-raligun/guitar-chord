import Chord from '@techies23/react-chords'
import { GUITAR_INSTRUMENT } from '../../types/chord'
import type { ChordPosition } from '../../types/chord'
import type { StringTone } from '../../utils/chordSpell'

interface Props {
  position: ChordPosition
  activeString?: number | number[] | null
  strumFlash?: boolean
  lite?: boolean
  size?: number
  /** 每根弦的音名与级数（0=低音E … 5=高音e，null=闷弦）；提供时替换图底的空弦音名 */
  tones?: (StringTone | null)[]
}

const STRING_X_OFFSETS = [0.135, 0.271, 0.407, 0.543, 0.679, 0.815]

export default function ChordDiagram({ position, activeString, strumFlash, lite = false, size: sizeProp, tones }: Props) {
  const size = sizeProp ?? (lite ? 120 : 180)

  // 统一为数组，空数组 = 无高亮
  const activeStrings: number[] =
    activeString === null || activeString === undefined
      ? []
      : Array.isArray(activeString)
      ? activeString
      : [activeString]

  const diagram = (
    <div
      className={`chord-diagram relative inline-block rounded-lg transition-all duration-75 ${
        tones ? 'hide-tuning' : ''
      } ${
        strumFlash ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-zinc-950' : ''
      }`}
      style={{ width: size, height: tones ? size * 0.82 : size }}
    >
      <Chord chord={position} instrument={GUITAR_INSTRUMENT} lite={lite} />

      {!strumFlash && activeStrings.map(si => (
        <div
          key={si}
          className="absolute pointer-events-none"
          style={{
            left: `${STRING_X_OFFSETS[si] * 100}%`,
            transform: 'translateX(-50%)',
            top: '6%',
          }}
        >
          <div className="w-3 h-3 rounded-full bg-amber-400 opacity-90 animate-ping" />
        </div>
      ))}
    </div>
  )

  if (!tones) return diagram

  return (
    <div className="inline-flex flex-col items-center">
      {diagram}
      {/* 每根弦正下方：这根弦弹出的音 + 它在和弦里的级数 */}
      <div className="relative" style={{ width: size, height: 34 }} aria-label="每根弦的音">
        {tones.map((t, si) => (
          <div
            key={si}
            className="absolute top-0 flex flex-col items-center -translate-x-1/2"
            style={{ left: `${STRING_GRID_X[si] * 100}%` }}
          >
            {t ? (
              <>
                <span className={`grid place-items-center h-5 min-w-5 px-0.5 rounded-md text-[11px] font-bold leading-none ${
                  t.isRoot
                    ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-zinc-950 shadow-glow-sm'
                    : t.inChord ? 'bg-white/[0.08] text-zinc-100' : 'bg-red-500/20 text-red-300'
                }`}>
                  {prettyNote(t.name)}
                </span>
                <span className={`mt-1 text-[9px] leading-none ${t.isRoot ? 'text-amber-300' : 'text-zinc-500'}`}>
                  {t.isRoot ? '根' : t.degree ? prettyDegree(t.degree) : '?'}
                </span>
              </>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

// react-chords 的网格：viewBox 宽 80，第 i 根弦在 x = 13 + 10i
const STRING_GRID_X = [0, 1, 2, 3, 4, 5].map(i => (13 + 10 * i) / 80)

// 音名：首字母后面的 # / b 都是升降号（Bb → B♭，Bbb → B♭♭）
function prettyNote(n: string): string {
  return n[0] + n.slice(1).replace(/#/g, '♯').replace(/b/g, '♭')
}
// 级数：b3 → ♭3，bb7 → ♭♭7，#11 → ♯11
function prettyDegree(d: string): string {
  return d.replace(/#/g, '♯').replace(/b/g, '♭')
}
