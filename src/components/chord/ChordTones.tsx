import { chordTones, degreeLabel } from '../../utils/chordSpell'

interface Props {
  root: string
  suffix: string
  className?: string
}

// 和弦构成音：音名 + 级数；斜线和弦额外标出低音
export default function ChordTones({ root, suffix, className = '' }: Props) {
  const sp = chordTones(root, suffix)
  if (!sp) return null
  const { tones, bass } = sp
  const pretty = (n: string) => n.replace(/#/g, '♯').replace(/b/g, '♭')

  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">构成音</div>
      <ul className="flex flex-wrap justify-center gap-1.5" aria-label="和弦构成音">
        {bass && !bass.inChord && (
          <Tone name={pretty(bass.name)} label="低音" isBass />
        )}
        {tones.map((t, i) => (
          <Tone
            key={t.degree}
            name={pretty(t.name)}
            alias={t.alias ? pretty(t.alias) : undefined}
            label={degreeLabel(t.degree)}
            isRoot={i === 0}
            isBass={bass?.inChord && bass.pc === t.pc && i !== 0}
          />
        ))}
      </ul>
    </div>
  )
}

function Tone({ name, alias, label, isRoot, isBass }: {
  name: string; alias?: string; label: string; isRoot?: boolean; isBass?: boolean
}) {
  return (
    <li
      className={`relative flex min-w-11 flex-col items-center rounded-xl px-2 py-1.5 border ${
        isRoot
          ? 'border-transparent bg-gradient-to-b from-amber-400 to-amber-600 text-zinc-950 shadow-glow-sm'
          : isBass
          ? 'border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-100'
          : 'border-white/[0.08] bg-zinc-950/40 text-zinc-100'
      }`}
      title={alias ? `${name}（等音 ${alias}）` : undefined}
    >
      <span className="text-sm font-bold leading-none">
        {name}
        {alias && <span className="ml-0.5 text-[10px] font-medium opacity-60">={alias}</span>}
      </span>
      <span className={`mt-1 text-[10px] leading-none ${isRoot ? 'text-zinc-900/70' : 'text-zinc-500'}`}>
        {isBass ? `${label}·低音` : label}
      </span>
    </li>
  )
}
