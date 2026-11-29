interface Props {
  total: number
  current: number
  onChange: (index: number) => void
}

export default function PositionSelector({ total, current, onChange }: Props) {
  if (total <= 1) return null

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => onChange(Math.max(0, current - 1))}
        disabled={current === 0}
        aria-label="上一个把位"
        className="tool-btn px-0 w-9"
      >
        ←
      </button>
      <span className="flex items-center gap-1" aria-label={`把位 ${current + 1} / ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <button
            key={i}
            onClick={() => onChange(i)}
            aria-label={`把位 ${i + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              i === current ? 'w-5 bg-gradient-to-r from-amber-400 to-fuchsia-500' : 'w-1.5 bg-zinc-600 hover:bg-zinc-400'
            }`}
          />
        ))}
        <span className="ml-2 text-xs tabular-nums text-zinc-400">{current + 1}/{total}</span>
      </span>
      <button
        onClick={() => onChange(Math.min(total - 1, current + 1))}
        disabled={current === total - 1}
        aria-label="下一个把位"
        className="tool-btn px-0 w-9"
      >
        →
      </button>
    </div>
  )
}
