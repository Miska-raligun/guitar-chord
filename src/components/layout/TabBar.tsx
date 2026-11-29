import { IconMic, IconMusic, IconGrid, IconSequencer } from '../ui/icons'

type Tab = 'recognize' | 'browse' | 'fretboard' | 'compose'

interface Props {
  active: Tab
  onChange: (tab: Tab) => void
  /** bottom：手机底部导航；inline：桌面端嵌在顶栏里的胶囊导航 */
  variant: 'bottom' | 'inline'
}

export const TABS: { id: Tab; label: string; Icon: (p: { className?: string }) => JSX.Element }[] = [
  { id: 'browse',    label: '和弦',  Icon: IconMusic },
  { id: 'compose',   label: '编曲',  Icon: IconSequencer },
  { id: 'fretboard', label: '指板',  Icon: IconGrid },
  { id: 'recognize', label: '识别',  Icon: IconMic },
]

export default function TabBar({ active, onChange, variant }: Props) {
  if (variant === 'inline') {
    return (
      <nav className="seg" aria-label="主导航">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            aria-current={active === id ? 'page' : undefined}
            className={`seg-item flex items-center gap-1.5 px-4 h-9 ${active === id ? 'seg-item-active' : ''}`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </nav>
    )
  }

  return (
    <nav className="md:hidden glass border-x-0 border-b-0 pb-safe" aria-label="主导航">
      <div className="flex">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 flex flex-col items-center gap-1 pt-2.5 pb-2 text-[11px] font-medium ${
                isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-10 rounded-full bg-gradient-to-r from-amber-400 to-fuchsia-500 shadow-glow-sm" />
              )}
              <span className={`grid place-items-center h-8 w-12 rounded-full ${
                isActive ? 'bg-gradient-to-b from-amber-500/25 to-fuchsia-500/15 text-amber-300' : ''
              }`}>
                <Icon className="w-[18px] h-[18px]" />
              </span>
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export type { Tab }
