import { useMemo, useState } from 'react'
import { useChordDb } from '../../hooks/useChordDb'
import { chordDisplayName } from '../../utils/chordSpell'
import { getChordMasterDuration } from '../../utils/sequencerUtils'
import { KEY_NAMES, guessKey, normShift, transposeChord } from '../../utils/transpose'
import type { SequencerState } from '../../types/audio'

const MAX_CAPO = 7
// 吉他上最顺手的几套开放指法
const EASY_SHAPES = [0, 2, 4, 7, 9]  // C D E G A

interface Props {
  state: SequencerState
  setKeyRoot: (k: number) => void
  setCapo: (capo: number) => void
  transpose: (semitones: number) => void
  onDone: (msg: string) => void
}

export default function TransposePanel({ state, setKeyRoot, setCapo, transpose, onDone }: Props) {
  const { keyRoot, capo, chords, timeSig } = state
  const { getChordEntry, suffixes } = useChordDb()
  const [target, setTarget] = useState<number | null>(null)

  const hasChords = chords.some(c => c.root && c.suffix)
  const guessed = useMemo(
    () => guessKey(chords, c => getChordMasterDuration(c, timeSig)),
    [chords, timeSig],
  )
  const shift = target === null ? 0 : normShift(target - keyRoot)

  // 预览：每个不同的和弦 → 转调后
  const preview = useMemo(() => {
    if (!shift) return []
    const exists = (r: string, s: string) => !!getChordEntry(r, s)
    const seen = new Map<string, { from: string; to: string; dropped: boolean }>()
    for (const c of chords) {
      if (!c.root || !c.suffix) continue
      const k = `${c.root}|${c.suffix}`
      if (seen.has(k)) continue
      const t = transposeChord(c.root, c.suffix, shift, exists, suffixes)
      seen.set(k, {
        from: chordDisplayName(c.root, c.suffix),
        to: chordDisplayName(t.root, t.suffix),
        dropped: !!t.droppedBass,
      })
    }
    return [...seen.values()]
  }, [chords, shift, getChordEntry, suffixes])

  const dropped = preview.filter(p => p.dropped).length
  const soundingKey = (k: number) => KEY_NAMES[(k + capo) % 12]

  // 保持当前指法，只加变调夹：只能往上升
  const capoOnly = shift && capo + shift <= MAX_CAPO ? capo + shift : null
  // 目标听感 = target + capo；换一套好按的指法 + 变调夹凑出同样的听感
  const easyOptions = target === null ? [] : EASY_SHAPES
    .map(shape => ({ shape, capo: normShift(target + capo - shape) }))
    .filter(o => o.capo > 0 && o.capo <= MAX_CAPO && o.shape !== keyRoot && o.shape !== target)
    .sort((a, b) => a.capo - b.capo)
    .slice(0, 3)

  function applyChords() {
    transpose(shift)
    onDone(`已转到 ${KEY_NAMES[target!]} 调`)
  }

  function applyCapo(newCapo: number) {
    setCapo(newCapo)
    onDone(`指法不变，变调夹 ${newCapo} 品，听起来是 ${KEY_NAMES[target!]} 调`)
  }

  function applyShape(shape: number, newCapo: number) {
    transpose(normShift(shape - keyRoot))
    setCapo(newCapo)
    onDone(`用 ${KEY_NAMES[shape]} 调指法 + 变调夹 ${newCapo} 品`)
  }

  return (
    <div className="p-1.5 space-y-2.5">
      <div className="px-1.5 text-xs text-zinc-400 leading-relaxed">
        现在是 <b className="text-zinc-100">{KEY_NAMES[keyRoot]} 调</b>
        {capo > 0 && <>（变调夹 {capo} 品，听起来是 {soundingKey(keyRoot)} 调）</>}
        {hasChords && guessed !== null && guessed !== keyRoot && (
          <div className="mt-1 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2 py-1.5 text-amber-200">
            <span className="flex-1">和弦看起来像 <b>{KEY_NAMES[guessed]} 调</b></span>
            <button
              onClick={() => { setKeyRoot(guessed); setTarget(null) }}
              className="rounded-md bg-amber-500/20 px-2 py-0.5 font-semibold hover:bg-amber-500/30"
            >设为原调</button>
          </div>
        )}
      </div>

      <div>
        <div className="menu-label">转到</div>
        <div className="grid grid-cols-6 gap-1 px-1.5">
          {KEY_NAMES.map((name, i) => (
            <button
              key={name}
              onClick={() => setTarget(i === keyRoot ? null : i)}
              disabled={i === keyRoot}
              aria-pressed={target === i}
              className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                i === keyRoot ? 'bg-white/[0.02] text-zinc-600 cursor-default'
                : target === i ? 'bg-amber-500 text-zinc-950 shadow-glow-sm'
                : 'bg-white/[0.04] text-zinc-300 hover:bg-amber-500/20 hover:text-amber-300'
              }`}
            >{name}</button>
          ))}
        </div>
      </div>

      {target !== null && (
        <>
          {preview.length > 0 ? (
            <div className="mx-1.5 max-h-36 overflow-y-auto rounded-lg bg-zinc-950/50 p-2">
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {preview.map(p => (
                  <span key={p.from} className="whitespace-nowrap">
                    <span className="text-zinc-500">{p.from}</span>
                    <span className="mx-1 text-zinc-600">→</span>
                    <span className={p.dropped ? 'text-rose-300' : 'text-amber-300 font-semibold'}>{p.to}</span>
                  </span>
                ))}
              </div>
              {dropped > 0 && (
                <div className="mt-1.5 text-[11px] text-rose-300/80">
                  {dropped} 个斜线和弦在新调没有现成按法，会换成普通和弦
                </div>
              )}
            </div>
          ) : (
            <div className="px-1.5 text-xs text-zinc-500">还没有和弦，只会改调号{state.melody.some(b => b.some(Boolean)) ? '和旋律' : ''}。</div>
          )}

          <div className="px-1.5 space-y-1.5">
            <button onClick={applyChords} className="w-full h-9 rounded-lg bg-amber-500 text-zinc-950 text-sm font-bold hover:bg-amber-400">
              换成 {KEY_NAMES[target]} 调和弦
            </button>

            {(capoOnly !== null || easyOptions.length > 0) && hasChords && (
              <div className="pt-1">
                <div className="text-[11px] text-zinc-500 mb-1">
                  或者用变调夹，听起来同样是 {soundingKey(target)} 调：
                </div>
                <div className="flex flex-wrap gap-1">
                  {capoOnly !== null && (
                    <button onClick={() => applyCapo(capoOnly)} className="tool-btn text-[11px]">
                      指法不变 · Capo {capoOnly}
                    </button>
                  )}
                  {easyOptions.map(o => (
                    <button key={o.shape} onClick={() => applyShape(o.shape, o.capo)} className="tool-btn text-[11px]">
                      {KEY_NAMES[o.shape]} 调指法 · Capo {o.capo}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
