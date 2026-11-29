import { useState, useEffect } from 'react'
import { IconGuitar, IconElectric } from '../ui/icons'
import { getToneConfig, subscribeTone } from '../../audio/toneConfig'
import TonePanel from '../ui/TonePanel'
import TabBar, { type Tab } from './TabBar'

interface Props {
  tab: Tab
  onTabChange: (t: Tab) => void
}

export default function Header({ tab, onTabChange }: Props) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [isElectric, setIsElectric] = useState(() => getToneConfig().mode === 'electric')

  useEffect(() => subscribeTone(() => {
    setIsElectric(getToneConfig().mode === 'electric')
  }), [])

  return (
    <>
      <header className="relative z-30 flex items-center gap-3 px-4 h-14 md:h-16 glass border-x-0 border-t-0">
        <span className="grid place-items-center h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 to-fuchsia-600 text-white shadow-glow shrink-0">
          <IconGuitar className="w-[18px] h-[18px]" />
        </span>
        <h1 className="text-[17px] font-bold tracking-tight whitespace-nowrap">
          <span className="text-gradient">吉他和弦</span>
          <span className="text-zinc-100">练习</span>
        </h1>

        <div className="hidden md:flex flex-1 justify-center">
          <TabBar variant="inline" active={tab} onChange={onTabChange} />
        </div>
        <div className="flex-1 md:hidden" />

        <button
          onClick={() => setPanelOpen(o => !o)}
          title="音色设置"
          className={`tool-btn rounded-full ${isElectric ? 'tool-btn-on' : ''}`}
        >
          <IconElectric className="w-3.5 h-3.5" />
          <span>{isElectric ? '电吉他' : '木吉他'}</span>
        </button>
      </header>

      {panelOpen && <TonePanel onClose={() => setPanelOpen(false)} />}
    </>
  )
}
