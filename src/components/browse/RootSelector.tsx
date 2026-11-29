import { ROOTS } from '../../utils/dbUtils'

interface Props {
  selected: string
  onChange: (root: string) => void
}

export default function RootSelector({ selected, onChange }: Props) {
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {ROOTS.map(root => (
        <button
          key={root}
          onClick={() => onChange(root)}
          aria-pressed={selected === root}
          className={`h-10 rounded-xl text-sm font-semibold border ${
            selected === root
              ? 'border-transparent bg-gradient-to-b from-amber-400 to-amber-600 text-zinc-950 shadow-glow-sm'
              : 'border-white/[0.06] bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-white/15'
          }`}
        >
          {root}
        </button>
      ))}
    </div>
  )
}
