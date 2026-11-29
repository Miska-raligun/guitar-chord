import { IconMic, IconMicOff } from '../ui/icons'

interface Props {
  isListening: boolean
  onStart: () => void
  onStop: () => void
}

export default function MicButton({ isListening, onStart, onStop }: Props) {
  return (
    <div className="relative grid place-items-center h-44 w-44">
      {/* 监听中：向外扩散的声波环 */}
      {isListening && [0, 0.6, 1.2].map(d => (
        <span
          key={d}
          className="absolute inset-6 rounded-full border-2 border-fuchsia-400/60 animate-ring-out"
          style={{ animationDelay: `${d}s` }}
        />
      ))}
      <span
        className="absolute -inset-6 rounded-full pointer-events-none"
        style={{
          background: isListening
            ? 'radial-gradient(closest-side, rgba(217,70,239,0.38), transparent)'
            : 'radial-gradient(closest-side, rgba(255,107,31,0.28), transparent)',
        }}
      />
      <button
        onClick={isListening ? onStop : onStart}
        aria-label={isListening ? '停止识别' : '开始识别'}
        className={`relative flex flex-col items-center justify-center w-28 h-28 rounded-full text-white transition-transform active:scale-95 ${
          isListening
            ? 'bg-gradient-to-br from-fuchsia-500 to-rose-600 shadow-glow-fuchsia'
            : 'bg-gradient-to-br from-amber-400 to-fuchsia-600 shadow-glow hover:scale-[1.03]'
        }`}
      >
        <span className="absolute inset-[3px] rounded-full bg-gradient-to-b from-white/25 to-transparent opacity-60" />
        {isListening
          ? <IconMicOff className="relative w-8 h-8" />
          : <IconMic className="relative w-8 h-8" />
        }
        <span className="relative text-xs mt-1.5 font-semibold tracking-wide">
          {isListening ? '停止' : '开始'}
        </span>
      </button>
    </div>
  )
}
