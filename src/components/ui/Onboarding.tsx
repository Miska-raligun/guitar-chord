import { useState } from 'react'

// 首次访问的功能引导。看过一次后不再出现（localStorage）。
const SEEN_KEY = 'guitar-chord-onboarded'

const STEPS = [
  { icon: '🎵', title: '和弦', body: '查任意和弦的多种指法、试听伴奏，还能把和弦加入换和弦练习。' },
  { icon: '🎹', title: '编曲', body: '排和弦与旋律、选节奏型，或让 AI 帮你写。练习选项和导出分享在工具栏的菜单里。' },
  { icon: '🎸', title: '指板', body: '按调性高亮音阶，点击发声，横竖两种视图，支持多种调弦。' },
  { icon: '🎤', title: '识别', body: '弹一个和弦用麦克风识别，或在指法图上点出按法反查和弦名。' },
]

export function hasOnboarded(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === '1' } catch { return true }
}

export default function Onboarding({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0)
  const cur = STEPS[step]
  const last = step === STEPS.length - 1

  function finish() {
    try { localStorage.setItem(SEEN_KEY, '1') } catch { /* ignore */ }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="glass rounded-3xl shadow-2xl shadow-black/60 w-full max-w-sm p-6 flex flex-col items-center text-center gap-3">
        <div className="text-4xl">{cur.icon}</div>
        <div className="text-xl font-bold text-gradient">{cur.title}</div>
        <p className="text-sm text-zinc-300 leading-relaxed">{cur.body}</p>

        <div className="flex gap-1.5 mt-1">
          {STEPS.map((_, i) => (
            <span key={i} className={`w-1.5 h-1.5 rounded-full ${i === step ? 'w-4 bg-gradient-to-r from-amber-400 to-fuchsia-500' : 'bg-zinc-700'}`} />
          ))}
        </div>

        <div className="flex gap-2 mt-3 w-full">
          <button
            onClick={finish}
            className="flex-1 py-2 rounded-xl bg-zinc-800 text-zinc-400 text-sm hover:bg-zinc-700"
          >跳过</button>
          <button
            onClick={() => (last ? finish() : setStep(step + 1))}
            className="flex-1 py-2 rounded-xl btn-primary text-sm font-semibold"
          >{last ? '开始使用' : '下一个'}</button>
        </div>
      </div>
    </div>
  )
}
