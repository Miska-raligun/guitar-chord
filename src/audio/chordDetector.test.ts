import { describe, it, expect } from 'vitest'
import { extractChromagram } from './chromagram'
import { detectChords } from './chordDetector'

const FFT_SIZE = 8192
const SR = 48000

// 模拟 AnalyserNode.getFloatFrequencyData：底噪 -120 dB，给定频率处放一个峰
function spectrum(freqs: number[], peakDb = -30): Float32Array {
  const data = new Float32Array(FFT_SIZE / 2).fill(-120)
  const binHz = SR / FFT_SIZE
  for (const f of freqs) data[Math.round(f / binHz)] = peakDb
  return data
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

describe('extractChromagram', () => {
  it('静音返回全零', () => {
    expect(Array.from(extractChromagram(spectrum([], -120), SR))).toEqual(Array(12).fill(0))
  })

  it('信号低于阈值视为静音', () => {
    const c = extractChromagram(spectrum([hz(57)], -90), SR)
    expect(Math.max(...c)).toBe(0)
  })

  it('能量落在正确的音级上并归一化到 1', () => {
    const c = extractChromagram(spectrum([hz(57)]), SR)   // A3
    expect(Math.max(...c)).toBeCloseTo(1)
    expect(c.indexOf(Math.max(...c))).toBe(9)
  })

  it('忽略吉他音域之外的频率', () => {
    const c = extractChromagram(spectrum([hz(57), 3000]), SR)
    // 3000 Hz ≈ F#7，不应出现在色度图里
    expect(c[6]).toBe(0)
  })
})

describe('detectChords', () => {
  it.each([
    ['C 大三', [48, 52, 55, 60, 64], 'C', 'major'],
    ['A 小三', [45, 52, 57, 60, 64], 'A', 'minor'],
    ['G7',    [43, 47, 50, 55, 59, 65], 'G', '7'],
  ])('从频谱识别 %s', (_label, midis, root, suffix) => {
    const chroma = extractChromagram(spectrum(midis.map(hz)), SR)
    const [top] = detectChords(chroma)
    expect(top.root).toBe(root)
    expect(top.suffix).toBe(suffix)
    expect(top.confidence).toBeGreaterThan(0.9)
  })

  it('按置信度降序返回 topN 个候选', () => {
    const chroma = new Float32Array(12)
    chroma[0] = chroma[4] = chroma[7] = 1
    const r = detectChords(chroma, 5)
    expect(r).toHaveLength(5)
    for (let i = 1; i < r.length; i++) expect(r[i - 1].confidence).toBeGreaterThanOrEqual(r[i].confidence)
  })
})
