import { useState, useEffect } from 'react'
import { useChordDb } from '../../hooks/useChordDb'
import { useArpeggio } from '../../hooks/useArpeggio'
import { onAppEvent, EV_VIEW_CHORD } from '../../utils/appBus'
import type { ChordRef } from '../../utils/appBus'
import ChordChangeTrainer from './ChordChangeTrainer'
import type { TrainerChord } from './ChordChangeTrainer'
import RootSelector from './RootSelector'
import SuffixSelector from './SuffixSelector'
import PositionSelector from './PositionSelector'
import ArpeggioPlayer from './ArpeggioPlayer'
import CustomPatternEditor from './CustomPatternEditor'
import ChordDiagram from '../chord/ChordDiagram'
import ChordLabel from '../chord/ChordLabel'
import ChordTones from '../chord/ChordTones'
import ChordSearch from './ChordSearch'
import { stringTones } from '../../utils/chordSpell'
import { getFreq } from '../../utils/sequencerUtils'
import type { ArpeggioPattern, CustomConfig, TimeSig, CustomStepKind } from '../../types/audio'

const DEFAULT_CUSTOM_STEPS: CustomStepKind[] = ['根', '3', '12', '3']
const DEFAULT_CUSTOM_TIMSIG: TimeSig = '4/4'

export default function BrowseTab() {
  const { keys, suffixes, getChordEntry } = useChordDb()
  const { arpeggioState, play, stop, updateCustomPattern } = useArpeggio()

  const [selectedRoot, setSelectedRoot] = useState(keys[0] ?? 'C')
  const [selectedSuffix, setSelectedSuffix] = useState(suffixes[0] ?? 'major')
  const [positionIndex, setPositionIndex] = useState(0)
  const [localBpm, setLocalBpm] = useState(80)
  const [localPattern, setLocalPattern] = useState<ArpeggioPattern>('53231323')
  const [customSteps, setCustomSteps] = useState<CustomStepKind[]>(DEFAULT_CUSTOM_STEPS)
  const [customTimeSig, setCustomTimeSig] = useState<TimeSig>(DEFAULT_CUSTOM_TIMSIG)

  // 和弦转换练习的选中列表提到这里，好让和弦区直接"加入练习"
  const [trainerList, setTrainerList] = useState<TrainerChord[]>([])
  const [trainerOpen, setTrainerOpen] = useState(false)

  const inTrainer = trainerList.some(c => c.root === selectedRoot && c.suffix === selectedSuffix)

  function toggleTrainerChord() {
    if (inTrainer) {
      setTrainerList(trainerList.filter(c => !(c.root === selectedRoot && c.suffix === selectedSuffix)))
      return
    }
    setTrainerList([...trainerList, { root: selectedRoot, suffix: selectedSuffix }])
    setTrainerOpen(true)   // 首次加入时把练习区展开，让用户看到
  }

  const entry = getChordEntry(selectedRoot, selectedSuffix)
  const positions = entry?.positions ?? []
  const safePositionIndex = Math.min(positionIndex, Math.max(0, positions.length - 1))
  const currentPosition = positions[safePositionIndex] ?? null

  const customConfig: CustomConfig = { steps: customSteps, timeSig: customTimeSig }

  // 和弦变化时重置把位（渲染期调整），停止试听放在 effect 里（副作用）
  const chordKey = `${selectedRoot}|${selectedSuffix}`
  const [lastChordKey, setLastChordKey] = useState(chordKey)
  if (lastChordKey !== chordKey) {
    setLastChordKey(chordKey)
    setPositionIndex(0)
  }
  useEffect(() => {
    stop()
  }, [selectedRoot, selectedSuffix, stop])

  // 识别页"查看指法"联动：跳转到指定和弦
  useEffect(() => onAppEvent<ChordRef>(EV_VIEW_CHORD, ({ root, suffix }) => {
    setSelectedRoot(root)
    setSelectedSuffix(suffix)
  }), [])

  // 播放中实时更新自定义节奏型
  useEffect(() => {
    if (arpeggioState.isPlaying && localPattern === 'custom') {
      updateCustomPattern(customConfig, localBpm)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customSteps, customTimeSig])

  function handlePlay() {
    if (!currentPosition) return
    play(currentPosition, localPattern, localBpm,
      localPattern === 'custom' ? customConfig : undefined)
  }

  function handlePatternChange(pattern: ArpeggioPattern) {
    setLocalPattern(pattern)
    if (arpeggioState.isPlaying && currentPosition) {
      play(currentPosition, pattern, localBpm,
        pattern === 'custom' ? customConfig : undefined)
    }
  }

  function handleBpmChange(bpm: number) {
    setLocalBpm(bpm)
    if (arpeggioState.isPlaying && currentPosition) {
      play(currentPosition, localPattern, bpm,
        localPattern === 'custom' ? customConfig : undefined)
    }
  }

  return (
    <div className="mx-auto max-w-6xl grid gap-5 px-4 py-5 md:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] md:gap-8 md:py-8">
      {/* 选择器 */}
      <section className="space-y-5">
        <ChordSearch
          currentRoot={selectedRoot}
          onSelect={(root, suffix) => { setSelectedRoot(root); setSelectedSuffix(suffix) }}
        />
        <div>
          <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-2">根音</div>
          <RootSelector selected={selectedRoot} onChange={setSelectedRoot} />
        </div>
        <div>
          <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-2">和弦类型</div>
          <SuffixSelector suffixes={suffixes} selected={selectedSuffix} onChange={setSelectedSuffix} />
        </div>
      </section>

      {/* 当前和弦主卡片：桌面端固定在右侧 */}
      <section className="md:row-span-2 md:self-start md:sticky md:top-0">
        <div className="relative overflow-hidden rounded-3xl glass px-5 py-6">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-gradient-to-br from-amber-500/30 to-fuchsia-500/25 blur-3xl" />
          {currentPosition ? (
            <div className="relative flex flex-col items-center gap-4">
              <ChordLabel root={selectedRoot} suffix={selectedSuffix} />
              <ChordTones root={selectedRoot} suffix={selectedSuffix} />
              <ChordDiagram
                position={currentPosition}
                activeString={arpeggioState.activeString}
                strumFlash={arpeggioState.isStrumBeat}
                size={220}
                tones={stringTones(selectedRoot, selectedSuffix, [0, 1, 2, 3, 4, 5].map(si => {
                  const f = getFreq(currentPosition, si)
                  return f === null ? null : Math.round(12 * Math.log2(f / 440) + 69)
                }))}
              />
              <PositionSelector
                total={positions.length}
                current={safePositionIndex}
                onChange={idx => { setPositionIndex(idx); stop() }}
              />
              <button
                onClick={toggleTrainerChord}
                className={`tool-btn rounded-full px-4 ${inTrainer ? 'tool-btn-on' : ''}`}
              >
                {inTrainer ? `✓ 已在练习中（${trainerList.length}）` : '＋ 加入换和弦练习'}
              </button>
            </div>
          ) : (
            <div className="relative flex flex-col items-center gap-4 py-8">
              <ChordLabel root={selectedRoot} suffix={selectedSuffix} />
              <ChordTones root={selectedRoot} suffix={selectedSuffix} />
              <div className="text-center text-zinc-500 text-sm">该和弦暂无指法数据</div>
            </div>
          )}
        </div>
      </section>

      {/* 播放与练习 */}
      <section className="space-y-5 min-w-0">
        {currentPosition && (
          <div className="rounded-3xl glass p-4 space-y-4">
            <ArpeggioPlayer
              position={currentPosition}
              arpeggioState={{ ...arpeggioState, bpm: localBpm, pattern: localPattern }}
              onPlay={handlePlay}
              onStop={stop}
              onPatternChange={handlePatternChange}
              onBpmChange={handleBpmChange}
            />

            {/* 自定义编辑器：仅在选中 custom 时展开 */}
            {localPattern === 'custom' && (
              <div className="border-t border-white/[0.06] pt-4">
                <CustomPatternEditor
                  steps={customSteps}
                  timeSig={customTimeSig}
                  onStepsChange={setCustomSteps}
                  onTimeSigChange={setCustomTimeSig}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex justify-center">
          <ChordChangeTrainer
            list={trainerList}
            onListChange={setTrainerList}
            open={trainerOpen}
            onOpenChange={setTrainerOpen}
          />
        </div>
      </section>
    </div>
  )
}
