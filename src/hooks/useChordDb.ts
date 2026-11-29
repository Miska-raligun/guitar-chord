import { ROOTS } from '../utils/dbUtils'
import { CHORD_SUFFIXES, getChordEntry } from '../data/chordDb'

// 和弦数据访问。数据是静态的，hook 只是为了保持原有调用方式。
export function useChordDb() {
  return { keys: ROOTS, suffixes: CHORD_SUFFIXES, getChordEntry }
}
