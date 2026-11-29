import { useState } from 'react'
import { prettifySuffix } from '../../utils/dbUtils'
import { IconChevronDown } from '../ui/icons'

interface Props {
  suffixes: string[]
  selected: string
  onChange: (suffix: string) => void
}

// 最常用的和弦类型；其余（扩展、变化、斜线和弦）收进「更多」
const COMMON = [
  'major', 'minor', '7', 'maj7', 'm7', 'sus2', 'sus4', '7sus4',
  'dim', 'dim7', 'aug', 'm7b5', '5', '6', 'm6', 'add9', '9',
]

export default function SuffixSelector({ suffixes, selected, onChange }: Props) {
  const [showAll, setShowAll] = useState(false)
  const common = suffixes.filter(s => COMMON.includes(s))
  const visible = showAll
    ? suffixes
    : [...common, ...(common.includes(selected) || !suffixes.includes(selected) ? [] : [selected])]
  const hiddenCount = suffixes.length - common.length

  return (
    <div className="flex flex-wrap gap-1.5">
      {visible.map(suffix => {
        const nice = prettifySuffix(suffix)
        const active = selected === suffix
        return (
          <button
            key={suffix}
            onClick={() => onChange(suffix)}
            aria-pressed={active}
            className={`h-8 px-3 rounded-full text-xs font-medium border ${
              active
                ? 'border-transparent bg-gradient-to-r from-amber-500 to-fuchsia-500 text-white shadow-glow-sm'
                : 'border-white/[0.06] bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-white/15'
            }`}
          >
            {suffix}
            {nice !== suffix && (
              <span className={`ml-1 ${active ? 'text-white/75' : 'text-zinc-500'}`}>{nice}</span>
            )}
          </button>
        )
      })}
      {hiddenCount > 0 && (
        <button
          onClick={() => setShowAll(v => !v)}
          aria-expanded={showAll}
          className="h-8 px-3 rounded-full text-xs font-medium text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
        >
          {showAll ? '收起' : `更多 ${hiddenCount} 种`}
          <IconChevronDown className={`w-3 h-3 transition-transform ${showAll ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  )
}
