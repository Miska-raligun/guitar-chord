import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

interface Props {
  /** 触发按钮的内容 */
  trigger: ReactNode
  /** 触发按钮的 aria-label / title */
  label: string
  /** 面板对齐到触发按钮的哪一侧 */
  align?: 'left' | 'right'
  triggerClassName?: string
  panelClassName?: string
  children: (close: () => void) => ReactNode
}

// 轻量弹出面板：点外部或按 Esc 关闭。用于把低频功能收进工具栏。
export default function Popover({ trigger, label, align = 'left', triggerClassName = 'tool-btn', panelClassName = 'w-72', children }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [shift, setShift] = useState(0)

  // 打开后测量面板，超出视口时水平平移回来（窄屏上很常见）
  useLayoutEffect(() => {
    if (!open || !panelRef.current) return
    const margin = 8
    // 用 offsetWidth：入场动画的 scale 会让 getBoundingClientRect 量小
    const el = panelRef.current
    const r = el.getBoundingClientRect()
    const right0 = align === 'right' ? r.right - shift : r.left - shift + el.offsetWidth
    const base = right0 - el.offsetWidth
    const right = right0
    let next = 0
    if (right > window.innerWidth - margin) next = window.innerWidth - margin - right
    if (base + next < margin) next = margin - base
    if (next !== shift) setShift(next)
  }, [open, shift, align])

  useEffect(() => {
    if (!open) return
    function onDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => { setShift(0); setOpen(o => !o) }}
        aria-label={label}
        title={label}
        aria-expanded={open}
        className={`${triggerClassName} ${open ? 'tool-btn-on' : ''}`}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={panelRef}
          role="menu"
          style={{ translate: `${shift}px 0` }}
          className={`popover-enter absolute top-full mt-2 z-40 max-w-[calc(100vw-2rem)] rounded-2xl glass !bg-zinc-900 p-1.5 shadow-2xl shadow-black/60 ${
            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
          } ${panelClassName}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}
