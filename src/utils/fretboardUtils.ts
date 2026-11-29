// ─── 音阶配置 ──────────────────────────────────────────────────
export const SCALE_OPTIONS = [
  { key: 'all',        label: '全部',    intervals: null },
  { key: 'major',      label: '大调',    intervals: [0, 2, 4, 5, 7, 9, 11] },
  { key: 'natMinor',   label: '自然小调', intervals: [0, 2, 3, 5, 7, 8, 10] },
  { key: 'majorPenta', label: '大调五声', intervals: [0, 2, 4, 7, 9] },
  { key: 'minorPenta', label: '小调五声', intervals: [0, 3, 5, 7, 10] },
  { key: 'blues',      label: '布鲁斯',  intervals: [0, 3, 5, 6, 7, 10] },
] as const

export type ScaleKey = typeof SCALE_OPTIONS[number]['key']

// ─── 常量 ─────────────────────────────────────────────────────
export const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11]
export const SOLFEGE = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
export const NUMS    = ['1',  '2',  '3',  '4',  '5',   '6',  '7' ]

export const SINGLE_DOTS = new Set([3, 5, 7, 9, 15, 17, 19, 21])
export const DOUBLE_DOTS = new Set([12, 24])

// ─── 级数命名 ─────────────────────────────────────────────────
// 调外音写法：♯1 ♭3 ♯4 ♭6 ♭7 —— 即黑键最常见的名字（C 调下 C♯ E♭ F♯ A♭ B♭），
// 与 app 里根音按钮的写法一致。只有 Do、Fa 用升号，其余用降号；
// 一律写成升号（♯2 ♯5 ♯6）会把小调、布鲁斯里的 ♭3、♭6、♭7 拼错。
export const CHROMATIC_NUMS    = ['1', '♯1', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7']
export const CHROMATIC_SOLFEGE = ['Do', '♯Do', 'Re', '♭Mi', 'Mi', 'Fa', '♯Fa', 'Sol', '♭La', 'La', '♭Si', 'Si']

// 个别音阶里同一个音有自己的惯用名：布鲁斯音阶的"蓝调音"写作 ♭5
const SCALE_OVERRIDES: Partial<Record<ScaleKey, Record<number, { num: string; solfege: string }>>> = {
  blues: { 6: { num: '♭5', solfege: '♭Sol' } },
}

// ─── 工具 ─────────────────────────────────────────────────────
export function getNoteInfo(semitone: number, keyRoot: number, scaleKey: ScaleKey = 'all') {
  const interval = ((semitone - keyRoot) % 12 + 12) % 12
  const isDiatonic = MAJOR_INTERVALS.includes(interval)
  const name = SCALE_OVERRIDES[scaleKey]?.[interval]
    ?? { num: CHROMATIC_NUMS[interval], solfege: CHROMATIC_SOLFEGE[interval] }
  return { ...name, isDiatonic, isRoot: interval === 0 }
}
