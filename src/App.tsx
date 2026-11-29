import { useState, useRef, useEffect } from 'react'
import Header from './components/layout/Header'
import TabBar, { type Tab } from './components/layout/TabBar'
import { onAppEvent, EV_SWITCH_TAB } from './utils/appBus'
import RecognizeTab from './components/recognize/RecognizeTab'
import BrowseTab from './components/browse/BrowseTab'
import FretboardTab from './components/fretboard/FretboardTab'
import ComposeTab from './components/compose/ComposeTab'
import ErrorBoundary from './components/ui/ErrorBoundary'
import Onboarding, { hasOnboarded } from './components/ui/Onboarding'

const TAB_KEY = 'guitar-chord-active-tab'
const VALID_TABS: Tab[] = ['recognize', 'browse', 'fretboard', 'compose']

function loadTab(): Tab {
  try {
    const s = localStorage.getItem(TAB_KEY)
    if (s && VALID_TABS.includes(s as Tab)) return s as Tab
  } catch { /* ignore */ }
  return 'browse'
}

export default function App() {
  const [tab,      setTab]      = useState<Tab>(loadTab)
  const [enterTab, setEnterTab] = useState<Tab | null>(null)
  // 分享链接打开时不弹引导，避免挡住别人分享的编曲
  const [showIntro, setShowIntro] = useState(
    () => !hasOnboarded() && !new URLSearchParams(window.location.search).has('s')
  )
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function changeTab(next: Tab) {
    if (next === tab) return
    if (timerRef.current) clearTimeout(timerRef.current)
    setTab(next)
    setEnterTab(next)
    try { localStorage.setItem(TAB_KEY, next) } catch { /* ignore */ }
    // Remove animation class after it finishes so it can replay on re-visit
    timerRef.current = setTimeout(() => setEnterTab(null), 300)
  }

  // 跨 Tab 联动：其他页面（如识别页"查看指法"）请求切换 Tab
  const changeTabRef = useRef(changeTab)
  useEffect(() => { changeTabRef.current = changeTab })
  useEffect(() => onAppEvent<Tab>(EV_SWITCH_TAB, t => changeTabRef.current(t)), [])

  function cls(t: Tab, extra = '') {
    const visible = tab === t
    const anim    = enterTab === t ? 'tab-enter' : ''
    return `${visible ? extra : 'hidden'} ${anim}`.trim()
  }

  return (
    <div className="h-[100dvh] overflow-hidden text-zinc-100 flex flex-col">
      <Header tab={tab} onTabChange={changeTab} />
      <main className="flex-1 overflow-y-auto scrollbar-none">
        <div className={cls('recognize')}>
          <ErrorBoundary label="识别"><RecognizeTab /></ErrorBoundary>
        </div>
        <div className={cls('browse')}>
          <ErrorBoundary label="和弦"><BrowseTab /></ErrorBoundary>
        </div>
        <div className={cls('fretboard')}>
          <ErrorBoundary label="指板"><FretboardTab /></ErrorBoundary>
        </div>
        {/* ComposeTab uses h-full for sticky bottom bar */}
        <div className={cls('compose', 'h-full')}>
          <ErrorBoundary label="编曲台"><ComposeTab /></ErrorBoundary>
        </div>
      </main>
      <TabBar variant="bottom" active={tab} onChange={changeTab} />
      {showIntro && <Onboarding onClose={() => setShowIntro(false)} />}
    </div>
  )
}
