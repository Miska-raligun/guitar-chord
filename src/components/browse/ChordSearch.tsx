import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { CHORD_SUFFIXES, getChordEntry } from '../../data/chordDb'
import { searchChords, chordTones } from '../../utils/chordSpell'
import { prettifySuffix } from '../../utils/dbUtils'
import { IconSearch, IconX } from '../ui/icons'

interface Props {
  currentRoot: string
  onSelect: (root: string, suffix: string) => void
  /** 是否响应全局 "/" 快捷键（同一时刻只该有一个搜索框响应） */
  shortcut?: boolean
  placeholder?: string
}

const EXAMPLES = ['Am7', 'F#m7b5', 'G/B', 'Cmaj9', '大七']
const exists = (root: string, suffix: string) => !!getChordEntry(root, suffix)

// 和弦检索：支持 Am7、Bbmaj7、F#m7b5、G/B、CΔ7、Cø、C大七，只输类型时沿用当前根音。
// 按 "/" 聚焦，↑↓ 选择，回车确定，Esc 关闭。
export default function ChordSearch({ currentRoot, onSelect, shortcut = true, placeholder = '搜索和弦，如 Am7、F#m7b5、G/B、C大七' }: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const listId = useId()

  const results = useMemo(
    () => searchChords(query, CHORD_SUFFIXES, exists, currentRoot),
    [query, currentRoot],
  )
  const safeActive = Math.min(active, Math.max(0, results.length - 1))

  // "/" 快捷聚焦（和弦页可见、且不在输入框里时）
  useEffect(() => {
    if (!shortcut) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return
      if (!rootRef.current || rootRef.current.offsetParent === null) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut])

  // 点外部关闭
  useEffect(() => {
    if (!open) return
    function onDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  function choose(i: number) {
    const r = results[i]
    if (!r) return
    onSelect(r.root, r.suffix)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(results.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(0, a - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(safeActive) }
    else if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur() }
  }

  const showPanel = open && query.trim() !== ''

  return (
    <div ref={rootRef} className="relative z-30">
      <div className={`flex items-center gap-2 h-11 rounded-2xl px-3.5 border bg-zinc-900/80 backdrop-blur-xl ${
        showPanel ? 'border-amber-500/50 shadow-glow-sm' : 'border-white/[0.08] focus-within:border-amber-500/50'
      }`}>
        <IconSearch className="w-4 h-4 shrink-0 text-zinc-500" />
        <input
          ref={inputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); setActive(0); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-activedescendant={showPanel && results[safeActive] ? `${listId}-${safeActive}` : undefined}
          aria-autocomplete="list"
          aria-label="搜索和弦"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="flex-1 min-w-0 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
        />
        {query ? (
          <button onClick={() => { setQuery(''); inputRef.current?.focus() }} aria-label="清除" className="text-zinc-500 hover:text-zinc-200">
            <IconX className="w-4 h-4" />
          </button>
        ) : shortcut && (
          <kbd className="hidden md:inline-grid place-items-center h-5 min-w-5 px-1 rounded-md border border-white/10 text-[10px] text-zinc-500">/</kbd>
        )}
      </div>

      {showPanel && (
        <div className="popover-enter absolute inset-x-0 top-full mt-2 rounded-2xl glass !bg-zinc-900 p-1.5 shadow-2xl shadow-black/60">
          {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="搜索结果">
              {results.map((r, i) => {
                const tones = chordTones(r.root, r.suffix)
                const nice = prettifySuffix(r.suffix)
                return (
                  <li
                    key={`${r.root}|${r.suffix}`}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === safeActive}
                    onPointerDown={e => e.preventDefault()}
                    onClick={() => choose(i)}
                    onMouseEnter={() => setActive(i)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer ${
                      i === safeActive ? 'bg-white/[0.07]' : ''
                    }`}
                  >
                    <span className="min-w-16 text-base font-bold text-white">{r.name}</span>
                    {nice !== r.suffix && <span className="text-xs text-zinc-400">{nice}</span>}
                    <span className="ml-auto text-xs font-medium tracking-wide text-amber-300/90">
                      {tones?.tones.map(t => t.name.replace(/#/g, '♯').replace(/b/g, '♭')).join(' ')}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="px-3 py-3 text-sm text-zinc-400">
              没有找到「{query.trim()}」。试试
              {EXAMPLES.map(ex => (
                <button
                  key={ex}
                  onClick={() => { setQuery(ex); setActive(0); inputRef.current?.focus() }}
                  className="ml-1.5 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-xs text-zinc-200 hover:bg-amber-500/20"
                >{ex}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
