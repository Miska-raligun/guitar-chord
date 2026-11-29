import { describe, it, expect } from 'vitest'
import { getNoteInfo } from './fretboardUtils'

const nums = (key: number, scale?: Parameters<typeof getNoteInfo>[2]) =>
  Array.from({ length: 12 }, (_, i) => getNoteInfo((key + i) % 12, key, scale).num)

describe('getNoteInfo 级数命名', () => {
  it('调外音：只有 Do、Fa 用升号（♯1 ♯4），其余用降号（♭3 ♭6 ♭7）', () => {
    expect(nums(0)).toEqual(['1', '♯1', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'])
  })

  it('C 调里的 Ab 是 ♭La（♭6），不是 ♯Sol', () => {
    expect(getNoteInfo(8, 0)).toMatchObject({ num: '♭6', solfege: '♭La', isDiatonic: false })
  })

  it('换调后按相对级数命名', () => {
    // G 调：F 是 ♭7，C# 是 ♯4
    expect(getNoteInfo(5, 7).num).toBe('♭7')
    expect(getNoteInfo(1, 7).num).toBe('♯4')
  })

  it('小调音阶里的音是 ♭3 ♭6 ♭7', () => {
    const minor = [0, 2, 3, 5, 7, 8, 10].map(i => getNoteInfo(i, 0, 'natMinor').num)
    expect(minor).toEqual(['1', '2', '♭3', '4', '5', '♭6', '♭7'])
  })

  it('布鲁斯音阶的蓝调音写作 ♭5', () => {
    const blues = [0, 3, 5, 6, 7, 10].map(i => getNoteInfo(i, 0, 'blues').num)
    expect(blues).toEqual(['1', '♭3', '4', '♭5', '5', '♭7'])
  })

  it('根音与调内音标记', () => {
    expect(getNoteInfo(0, 0)).toMatchObject({ isRoot: true, isDiatonic: true })
    expect(getNoteInfo(4, 0)).toMatchObject({ isRoot: false, isDiatonic: true })
  })
})
