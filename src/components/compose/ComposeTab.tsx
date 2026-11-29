import { useState, useEffect, useRef } from 'react'
import { useSequencer } from '../../hooks/useSequencer'
import { useSavedCompositions } from '../../hooks/useSavedCompositions'
import { useAiCompose } from '../../hooks/useAiCompose'
import { useMetronome } from '../../hooks/useMetronome'
import { useDraftAutosave, loadDraft } from '../../hooks/useDraft'
import { loadApiConfig } from './ApiConfigModal'
import { decodeShareUrl } from '../../utils/shareUrl'
import { onAppEvent, EV_ADD_TO_COMPOSE } from '../../utils/appBus'
import type { ChordRef } from '../../utils/appBus'
import SequencerGrid from './SequencerGrid'
import AiPanel from './AiPanel'
import SaveNameModal from './SaveNameModal'
import SavedList from './SavedList'
import ControlBar, { TS_BEATS } from './ControlBar'
import { IconPlay, IconWand, IconSave, IconLibrary, IconTrash, IconBarRemove } from '../ui/icons'
import type { AiComposition, ContinueFromState } from '../../hooks/useAiCompose'
import type { SavedComposition } from '../../types/compose'
import { setToneConfig, getToneConfig } from '../../audio/toneConfig'

type Panel = 'ai' | 'save' | 'library' | null

export default function ComposeTab() {
  const {
    state, canUndo, canRedo, undo, redo,
    setChordSlot, setMelodyNote, setBpm, setPattern, setKeyRoot,
    setTimeSig, setNoteDuration, setCapo, addBar, appendChordSlot, addStrumPattern, fillBarAt, setBarSubdivision,
    removeLastBar, clearAll, loadComposition, transpose, play, stop,
    countIn, setCountIn, loopRange, setLoopRange, rampOn, setRampOn,
  } = useSequencer()
  const { list: savedList, save: saveComposition, remove: removeComposition, exportAll, importFrom } = useSavedCompositions()
  const { generate, isLoading: aiLoading, progress: aiProgress, error: aiError, clearError: clearAiError } = useAiCompose()
  const metronome = useMetronome()

  const [panel,     setPanel]     = useState<Panel>(null)
  const [aiPrompt,  setAiPrompt]  = useState('')
  const [aiResult,  setAiResult]  = useState<AiComposition | null>(null)
  const [aiMode,    setAiMode]    = useState<'new' | 'append' | 'fill'>('new')
  const [draftReady, setDraftReady] = useState(false)

  const hasChords = state.chords.some(c => c.root !== null)
  const hasExistingContent = hasChords
    || state.melody.some(row => row.some(n => n !== null))

  function openAiPanel() {
    // Default to 续写 when there's already something composed
    if (hasExistingContent) setAiMode('append')
    else setAiMode('new')
    setPanel('ai')
  }

  const { isPlaying, bpm, timeSig } = state

  // Keep metronome BPM/time-sig in sync silently (syncBpm/syncBpb 是稳定的 useCallback)
  const { syncBpm, syncBpb } = metronome
  useEffect(() => { syncBpm(bpm) }, [bpm, syncBpm])
  useEffect(() => { syncBpb(TS_BEATS[timeSig] ?? 4) }, [timeSig, syncBpb])

  // On first mount: a share URL wins; otherwise restore the autosaved draft.
  // Only after that does autosaving start (so the initial empty state never
  // overwrites an existing draft).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const s = params.get('s')
    const decoded = s ? decodeShareUrl(s) : null
    if (decoded) {
      applyComposition(decoded as AiComposition)
    } else {
      const draft = loadDraft()
      if (draft) {
        loadComposition(draft.chords, draft.melody, {
          bpm: draft.bpm, pattern: draft.pattern, keyRoot: draft.keyRoot,
          timeSig: draft.timeSig, noteDuration: draft.noteDuration, capo: draft.capo,
        })
      }
    }
    // 挂载时一次性恢复完成后才允许自动保存（不会级联渲染）
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraftReady(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useDraftAutosave(state, draftReady)

  // 识别页"加入编曲"入口
  useEffect(() => onAppEvent<ChordRef>(EV_ADD_TO_COMPOSE, ({ root, suffix }) => {
    appendChordSlot(root, suffix)
  }), [appendChordSlot])

  // 快捷键：Ctrl/Cmd+Z 撤销、Ctrl+Shift+Z / Ctrl+Y 重做、空格 播放/停止（输入框内不拦截）
  const undoRef = useRef(undo)
  const redoRef = useRef(redo)
  const playRef = useRef(play)
  const stopRef = useRef(stop)
  const playingRef = useRef(state.isPlaying)
  useEffect(() => {
    undoRef.current = undo
    redoRef.current = redo
    playRef.current = play
    stopRef.current = stop
    playingRef.current = state.isPlaying
  })
  const rootRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // 编曲 Tab 被隐藏（在其他 Tab 上）时不响应快捷键
      if (rootRef.current && rootRef.current.offsetParent === null) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return
      if (e.code === 'Space' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        if (playingRef.current) stopRef.current()
        else playRef.current()
        return
      }
      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) { e.preventDefault(); undoRef.current() }
      else if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); redoRef.current() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function applyComposition(src: AiComposition | SavedComposition, mode: 'new' | 'append' | 'fill' = 'new') {
    if (mode === 'append') {
      const newChords = [...state.chords, ...src.chords]
      const newMelody = [...state.melody, ...src.melody]
      loadComposition(newChords, newMelody, {
        bpm:     src.bpm,
        pattern: src.pattern,
        keyRoot: src.keyRoot,
        timeSig: src.timeSig,
      })
      if ('tone' in src && src.tone) setToneConfig(src.tone)
    } else if (mode === 'fill') {
      // Keep the existing chords / settings untouched; overlay the generated
      // melody onto the matching bars (by index).
      const newMelody = state.chords.map((_, i) =>
        src.melody[i] ?? state.melody[i] ?? Array(16).fill(null)
      )
      loadComposition(state.chords, newMelody)
    } else {
      loadComposition(src.chords, src.melody, {
        bpm:          src.bpm,
        pattern:      src.pattern,
        keyRoot:      src.keyRoot,
        timeSig:      src.timeSig,
        noteDuration: 'noteDuration' in src ? src.noteDuration : undefined,
        capo:         'capo' in src ? src.capo : undefined,
      })
      if ('tone' in src && src.tone) setToneConfig(src.tone)
    }
  }

  async function handleAiGenerate(targetBars?: number) {
    if (!aiPrompt.trim() || aiLoading) return
    const config = loadApiConfig()
    const { mode, effect } = getToneConfig()
    const continueFrom: ContinueFromState | undefined = aiMode !== 'new' ? {
      chords:  state.chords,
      melody:  state.melody,
      bpm:     state.bpm,
      timeSig: state.timeSig,
      pattern: state.pattern,
      keyRoot: state.keyRoot,
      tone:    { mode, effect },
      fillMelody: aiMode === 'fill',
    } : undefined
    const r = await generate(aiPrompt, config, targetBars, continueFrom)
    if (r) setAiResult(r)
  }

  return (
    <div ref={rootRef} className="flex flex-col h-full">
      <ControlBar
        state={state}
        setBpm={setBpm}
        setPattern={setPattern}
        setKeyRoot={setKeyRoot}
        setTimeSig={setTimeSig}
        setNoteDuration={setNoteDuration}
        setCapo={setCapo}
        transpose={transpose}
        metronome={metronome}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        countIn={countIn}
        onCountInChange={setCountIn}
        loopRange={loopRange}
        onLoopRangeChange={setLoopRange}
        rampOn={rampOn}
        onRampChange={setRampOn}
        onImportMidi={r => loadComposition(r.chords, r.melody, { bpm: r.bpm, timeSig: r.timeSig })}
        actions={<>
          <button
            onClick={openAiPanel}
            title="AI 创作"
            className={`tool-btn border-fuchsia-500/40 bg-gradient-to-r from-amber-500/15 to-fuchsia-500/20 text-fuchsia-200 hover:border-fuchsia-400/70 ${
              aiLoading ? 'animate-pulse' : ''
            }`}
          >
            <IconWand className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
            <span className="max-w-24 truncate">{aiLoading ? (aiProgress || '生成中…') : aiResult ? 'AI 结果' : 'AI'}</span>
          </button>
          <button onClick={() => setPanel('save')} title="保存" aria-label="保存" className="tool-btn px-0 w-9 sm:w-auto sm:px-2.5">
            <IconSave className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">保存</span>
          </button>
          <button onClick={() => setPanel('library')} title="曲库" aria-label="曲库" className="tool-btn relative px-0 w-9 sm:w-auto sm:px-2.5">
            <IconLibrary className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">曲库</span>
            {savedList.length > 0 && (
              <span className="absolute -top-1 -right-1 grid place-items-center h-4 min-w-4 px-1 rounded-full bg-fuchsia-500 text-[9px] font-bold text-white">
                {savedList.length}
              </span>
            )}
          </button>
        </>}
      />

      {/* ── Sequencer grid ── */}
      <div className="flex-1 overflow-y-auto scrollbar-none py-4">
        <SequencerGrid
          state={state}
          onChordChange={setChordSlot}
          onMelodyChange={setMelodyNote}
          onAddBar={addBar}
          onAddStrumPattern={addStrumPattern}
          onFillBarAt={fillBarAt}
          onSetBarSubdivision={setBarSubdivision}
        />
        {state.chords.every(c => c.root === null) && (
          <p className="text-center text-zinc-600 text-xs mt-8 px-8 leading-relaxed">
            {/* Mobile: line breaks; PC (md+): single line with dots */}
            <span className="md:hidden">
              点击格子选择和弦<br />
              点击下方小格添加旋律音<br />
              或使用 AI 创作功能一键生成
            </span>
            <span className="hidden md:inline">
              点击格子选择和弦 · 点击下方小格添加旋律音 · 或使用 AI 创作功能一键生成
            </span>
          </p>
        )}
      </div>

      {/* ── Play / Stop / Clear ── */}
      <div className="flex items-center gap-2 px-3 md:px-4 py-3 glass border-x-0 border-b-0">
        <button
          onClick={isPlaying ? stop : play}
          className={`flex-1 h-12 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 ${
            isPlaying
              ? 'bg-zinc-800 text-zinc-100 border border-amber-500/40 shadow-glow-sm'
              : 'btn-primary'
          }`}
        >
          {isPlaying ? (
            <>
              <span className="flex items-end gap-[3px] h-4" aria-hidden="true">
                {[0, 1, 2, 3].map(i => (
                  <span key={i} className="eq-bar w-[3px] rounded-full bg-amber-400" style={{ animationDelay: `${i * 0.13}s` }} />
                ))}
              </span>
              停止
            </>
          ) : <><IconPlay className="w-4 h-4" /> 循环播放</>}
        </button>
        {state.melody.length > 1 && (
          <button
            onClick={removeLastBar}
            className="grid place-items-center h-12 w-12 rounded-2xl glass text-zinc-400 hover:text-zinc-100"
            title="删除最后一节"
            aria-label="删除最后一节"
          ><IconBarRemove className="w-5 h-5" /></button>
        )}
        <button
          onClick={clearAll}
          className="grid place-items-center h-12 w-12 rounded-2xl glass text-zinc-400 hover:text-red-400 hover:border-red-500/40"
          title="清空所有编曲（可撤销）"
          aria-label="清空所有编曲"
        ><IconTrash className="w-5 h-5" /></button>
      </div>

      {/* ── Panels ── */}
      {panel === 'ai' && (
        <AiPanel
          onGenerate={(result) => { applyComposition(result, aiMode); setAiResult(null); setPanel(null) }}
          onClose={() => setPanel(null)}
          prompt={aiPrompt}
          onPromptChange={setAiPrompt}
          result={aiResult}
          onResultClear={() => setAiResult(null)}
          isLoading={aiLoading}
          progress={aiProgress}
          error={aiError}
          onClearError={clearAiError}
          onTriggerGenerate={handleAiGenerate}
          hasExistingContent={hasExistingContent}
          hasChords={hasChords}
          aiMode={aiMode}
          onAiModeChange={setAiMode}
        />
      )}
      {panel === 'save' && (
        <SaveNameModal
          onSave={name => saveComposition(name, state)}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'library' && (
        <SavedList
          list={savedList}
          onLoad={item => { applyComposition(item); setPanel(null) }}
          onDelete={removeComposition}
          onExport={exportAll}
          onImport={importFrom}
          onClose={() => setPanel(null)}
        />
      )}
    </div>
  )
}
