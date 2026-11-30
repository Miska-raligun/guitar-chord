import Chord from '@techies23/react-chords'
import { GUITAR_INSTRUMENT } from '../../types/chord'
import type { ChordPosition } from '../../types/chord'
import { stringTones } from '../../utils/chordSpell'
import { getFreq } from '../../utils/sequencerUtils'

interface Props {
  position: ChordPosition
  activeString?: number | number[] | null
  strumFlash?: boolean
  lite?: boolean
  size?: number
  /** 给出和弦名时，在每根弦下方标出它弹的音与级数（替换图底的空弦音名） */
  chord?: { root: string; suffix: string }
}

const STRING_X_OFFSETS = [0.135, 0.271, 0.407, 0.543, 0.679, 0.815]

export default function ChordDiagram({ position, activeString, strumFlash, lite = false, size: sizeProp, chord }: Props) {
  const size = sizeProp ?? (lite ? 120 : 180)
  // 小图弦距只有约 15px，只标音名，不标级数
  const compact = size < 160
  // 中等尺寸（如识别页 180px，弦距约 22px）用更窄的标签，避免相邻弦的音名挤在一起
  const narrow = size < 200
  const tones = chord
    ? stringTones(chord.root, chord.suffix, [0, 1, 2, 3, 4, 5].map(si => {
        const f = getFreq(position, si)
        return f === null ? null : Math.round(12 * Math.log2(f / 440) + 69)
      }))
    : null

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
      <div className="relative" style={{ width: size, height: compact ? 16 : 34 }} aria-label="每根弦的音">
        {tones.map((t, si) => (
          <div
            key={si}
            className="absolute top-0 flex flex-col items-center -translate-x-1/2"
            style={{ left: `${STRING_GRID_X[si] * 100}%` }}
            title={t ? `${prettyNote(t.name)}${t.degree ? ` · ${t.isRoot ? '根音' : prettyDegree(t.degree)}` : ''}` : undefined}
          >
            {t && compact ? (
              <span className={`text-[10px] font-bold leading-none ${
                t.isRoot ? 'text-amber-400' : t.inChord ? 'text-zinc-300' : 'text-red-400'
              }`}>{prettyNote(t.name)}</span>
            ) : t ? (
              <>
                <span className={`grid place-items-center h-5 rounded-md font-bold leading-none ${
                  narrow ? 'min-w-[18px] px-0 text-[10px] tracking-tighter' : 'min-w-5 px-0.5 text-[11px]'
                } ${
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
