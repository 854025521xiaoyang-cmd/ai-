import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import * as Tone from 'tone'
import {
  Sparkles,
  Music4,
  Play,
  Pause,
  Wand2,
  RefreshCw,
  ChevronRight,
  Download,
  Piano,
  AudioWaveform,
  Bot,
  Volume2,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react'

const moods = ['温柔', '忧伤', '浪漫', '梦幻', '神秘', '轻快', '韩系抒情']
const styles = ['流行', '电影感', 'Lo-fi', '电子', '古典', '抒情钢琴', 'K-Ballad']
const instruments = ['钢琴', '吉他', '弦乐', 'Synth', 'Pad', 'Bell', 'Soft EP']
const quickTags = ['治愈', '副歌感', '深夜', '海边', '下雨', '电影感', 'Lo-fi', '梦幻', '韩剧OST', '游乐园感', '首尔夜晚']
const keys = ['C major', 'A minor', 'D minor', 'G major']
const creationModes = ['作词创作', '哼唱创作', '大师创作']

const scales = {
  'C major': ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
  'A minor': ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4'],
  'D minor': ['D4', 'E4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'D5'],
  'G major': ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G4'],
}

const chordMap = {
  'C major': [['C3', 'E3', 'G3'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'], ['A3', 'C4', 'E4']],
  'A minor': [['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['C3', 'E3', 'G3'], ['G2', 'B2', 'D3']],
  'D minor': [['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['F3', 'A3', 'C4'], ['C3', 'E3', 'G3']],
  'G major': [['G2', 'B2', 'D3'], ['C3', 'E3', 'G3'], ['D3', 'F#3', 'A3'], ['E3', 'G3', 'B3']],
}

function hashString(str) {
  let h = 0
  for (let i = 0; i < str.length; i += 1) {
    h = (h << 5) - h + str.charCodeAt(i)
    h |= 0
  }
  return Math.abs(h)
}

function mulberry32(a) {
  return function next() {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pickDurations(style, mood, rand, bpmValue = 90) {
  if (style === 'K-Ballad' || mood === '韩系抒情') {
    if (bpmValue <= 72) return ['2n', '4n', '8n', '4n']
    if (bpmValue >= 96) return ['8n', '8n', '4n', '8n', '4n']
    return ['4n', '8n', '8n', '4n', '4n']
  }
  if (style === 'Lo-fi') {
    if (bpmValue <= 78) return ['4n', '8n', '4n', '8n']
    if (bpmValue >= 108) return ['16n', '8n', '8n', '16n', '4n']
    return ['8n', '8n', '4n', '8n']
  }
  if (style === '电子') {
    if (bpmValue <= 90) return ['8n', '8n', '4n', '8n']
    return ['16n', '8n', '16n', '8n', '4n']
  }
  if (style === '古典') {
    if (bpmValue <= 76) return ['2n', '4n', '8n']
    return ['4n', '8n', '8n', '4n']
  }
  if (mood === '梦幻') {
    if (bpmValue >= 100) return ['8n', '8n', '4n', '8n']
    return ['4n', '8n', '4n', '8n']
  }
  if (bpmValue <= 72) return rand() > 0.5 ? ['2n', '4n', '4n'] : ['4n', '4n', '8n', '4n']
  if (bpmValue >= 112) return rand() > 0.5 ? ['16n', '8n', '8n', '16n', '4n'] : ['8n', '16n', '8n', '8n', '4n']
  return rand() > 0.5 ? ['8n', '8n', '4n', '4n'] : ['4n', '8n', '8n', '4n']
}

function generateSequence({ prompt, mood, style, bpm, instrument, key, variantIndex }) {
  const scale = scales[key] || scales['A minor']
  const seed = hashString(`${prompt}-${mood}-${style}-${instrument}-${key}-${variantIndex}-${bpm}`)
  const rand = mulberry32(seed)
  const durations = pickDurations(style, mood, rand, bpm)
  const noteCountBase = style === '电影感' ? 10 : style === '电子' ? 14 : 12
  const noteCount = bpm <= 72 ? Math.max(8, noteCountBase - 2) : bpm >= 110 ? noteCountBase + 3 : noteCountBase
  const contourBias = mood === '忧伤' ? -0.15 : mood === '轻快' ? 0.18 : mood === '浪漫' ? 0.08 : mood === '韩系抒情' ? -0.04 : 0

  const sequences = []
  let currentIndex = Math.floor(scale.length / 2) - 1 + Math.floor(rand() * 2)

  for (let i = 0; i < noteCount; i += 1) {
    const jump = rand() < 0.22 ? 2 : 1
    const direction = rand() + contourBias > 0.5 ? 1 : -1
    currentIndex += direction * jump
    currentIndex = Math.max(0, Math.min(scale.length - 1, currentIndex))

    if (style === '电影感' && i % 4 === 3) currentIndex = Math.min(scale.length - 1, currentIndex + 1)
    if (style === 'K-Ballad' && i % 4 === 2) currentIndex = Math.max(1, currentIndex - 1)
    if (mood === '忧伤' && i % 5 === 4) currentIndex = Math.max(0, currentIndex - 1)
    if (style === '流行' && i % 4 === 0) currentIndex = [2, 4, 5][Math.floor(rand() * 3)]

    sequences.push({
      note: scale[currentIndex],
      duration: durations[i % durations.length],
      velocity: 0.62 + rand() * 0.2,
    })
  }

  const chords = (chordMap[key] || chordMap['A minor']).map((chord, idx) => ({
    chord,
    startBeat: idx * 2,
    duration: '2n',
  }))

  return { sequences, chords }
}

function buildVariants(prompt, mood, style, bpm, instrument, key, duration) {
  const baseIdeas = style === 'K-Ballad' || mood === '韩系抒情'
    ? [
        { title: 'Seoul Night Playground', tag: '韩系抒情主歌感', desc: '更像韩剧 OST 的温柔主歌，钢琴起手很舒服。' },
        { title: 'Soft Carousel Heart', tag: '更适合副歌', desc: '旋律更抓耳，带一点甜和失落交织的感觉。' },
        { title: 'Midnight Han River', tag: '夜晚氛围更强', desc: '更适合做过门或情绪铺垫段落。' },
      ]
    : [
        { title: 'Moonlit Tide', tag: '更贴近氛围感', desc: '旋律起伏柔和，适合做主歌或片头段落。' },
        { title: 'Soft Blue Echo', tag: '更适合副歌', desc: '记忆点更强，情绪推进更明显。' },
        { title: 'Glass Rain Theme', tag: '节奏更轻盈', desc: '律动更自然，适合继续扩写成完整片段。' },
      ]

  return baseIdeas.map((item, i) => {
    const nextBpm = Math.max(60, Math.min(150, bpm + (i - 1) * 6))
    return {
      id: `${hashString(`${prompt}${mood}${style}${instrument}${i}${bpm}`)}-${i}`,
      title: item.title,
      tag: item.tag,
      desc: item.desc,
      bars: duration === '16小节' ? 16 : 8,
      bpm: nextBpm,
      style,
      mood,
      instrument,
      key,
      confidence: 82 + i * 4,
      aiHint:
        style === 'K-Ballad' || mood === '韩系抒情'
          ? ['AI 建议：适合温柔男声 Ballad。', 'AI 建议：副歌可抬高一个八度。', 'AI 建议：加一点 Bell 会更梦幻。'][i]
          : ['AI 建议：继续往副歌方向扩写。', 'AI 建议：降低 8 BPM 会更沉一点。', 'AI 建议：加入弦乐更有层次。'][i],
      melody: generateSequence({ prompt, mood, style, bpm: nextBpm, instrument, key, variantIndex: i }),
      sourceMode: '生成',
    }
  })
}

function continueVariant(variant) {
  const extra = generateSequence({
    prompt: `${variant.title} continuation`,
    mood: variant.mood,
    style: variant.style,
    bpm: variant.bpm,
    instrument: variant.instrument,
    key: variant.key,
    variantIndex: hashString(`${variant.id}-continue`) % 7,
  })

  return {
    ...variant,
    id: `${variant.id}-cont`,
    title: `${variant.title} · 续写版`,
    tag: '已续写',
    desc: `${variant.desc} AI 已基于当前动机继续扩展后半段。`,
    bars: variant.bars + 8,
    confidence: Math.min(98, variant.confidence + 2),
    aiHint: 'AI 已完成续写：后半段做了情绪承接，可继续做副歌或桥段。',
    melody: {
      sequences: [...variant.melody.sequences, ...extra.sequences.slice(0, Math.max(6, Math.floor(extra.sequences.length * 0.8)))],
      chords: [...variant.melody.chords, ...extra.chords.map((item) => ({ ...item, startBeat: item.startBeat + variant.melody.chords.length * 2 }))],
    },
    sourceMode: '续写',
  }
}

function rearrangeVariant(variant) {
  const styleMap = {
    'K-Ballad': { style: '电影感', instrument: '钢琴', bpmOffset: 8, label: '电影感改编' },
    '电影感': { style: 'Lo-fi', instrument: 'Bell', bpmOffset: -10, label: 'Lo-fi改编' },
    'Lo-fi': { style: '流行', instrument: 'Soft EP', bpmOffset: 6, label: '流行改编' },
  }
  const nextPlan = styleMap[variant.style] || { style: 'K-Ballad', instrument: 'Soft EP', bpmOffset: -6, label: '韩系改编' }
  const nextMood = variant.mood === '韩系抒情' ? '浪漫' : variant.mood
  const nextBpm = Math.max(60, Math.min(150, variant.bpm + nextPlan.bpmOffset))
  return {
    ...variant,
    id: `${variant.id}-re`,
    title: `${variant.title} · 改编版`,
    tag: nextPlan.label,
    desc: `AI 已基于当前版本完成改编，整体风格改成更偏 ${nextPlan.style} 的表达。`,
    bpm: nextBpm,
    style: nextPlan.style,
    instrument: nextPlan.instrument,
    mood: nextMood,
    aiHint: 'AI 已完成改编：保留原本动机，但重新组织了节奏、音色和风格走向。',
    melody: generateSequence({
      prompt: `${variant.title} rearranged ${nextPlan.style}`,
      mood: nextMood,
      style: nextPlan.style,
      bpm: nextBpm,
      instrument: nextPlan.instrument,
      key: variant.key,
      variantIndex: hashString(`${variant.id}-rearrange`) % 9,
    }),
    sourceMode: '改编',
  }
}

function noteToPreview(notes) {
  const pitchOrder = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
  return notes.map((item, i) => {
    const noteName = item.note.replace('#', '').replace('b', '')
    const octave = Number(item.note.slice(-1))
    const letter = noteName[0]
    const pitchIndex = pitchOrder.indexOf(letter)
    return {
      left: 4 + i * 6,
      top: Math.max(8, 58 - ((octave - 3) * 10 + pitchIndex * 3)),
      width: item.duration === '2n' ? 18 : item.duration === '4n' ? 12 : 8,
    }
  })
}

function runSelfChecks() {
  return [
    { name: 'hashString returns a number', pass: typeof hashString('demo') === 'number' },
    { name: 'generateSequence returns notes', pass: generateSequence({ prompt: 'demo', mood: '韩系抒情', style: 'K-Ballad', bpm: 74, instrument: 'Soft EP', key: 'A minor', variantIndex: 0 }).sequences.length > 0 },
    { name: 'buildVariants returns 3 variants', pass: buildVariants('demo', '韩系抒情', 'K-Ballad', 74, 'Soft EP', 'A minor', '16小节').length === 3 },
  ]
}

function Chip({ children }) {
  return <span className="chip">{children}</span>
}

function IconButton({ active, onClick, children }) {
  return (
    <button className={`icon-btn ${active ? 'active' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}

export default function App() {
  const [prompt, setPrompt] = useState('做一段韩系抒情、像深夜游乐园灯光一样温柔的钢琴旋律')
  const [mood, setMood] = useState('韩系抒情')
  const [style, setStyle] = useState('K-Ballad')
  const [instrument, setInstrument] = useState('Soft EP')
  const [keyValue, setKeyValue] = useState('A minor')
  const [duration, setDuration] = useState('16小节')
  const [bpm, setBpm] = useState(74)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(10)
  const [results, setResults] = useState([])
  const [activePreview, setActivePreview] = useState('wave')
  const [playingId, setPlayingId] = useState(null)
  const [audioUnlocked, setAudioUnlocked] = useState(false)
  const [sampleStatus, setSampleStatus] = useState('未加载')
  const [sampleMode, setSampleMode] = useState('fallback')
  const [actionLoadingId, setActionLoadingId] = useState('')
  const [creationMode, setCreationMode] = useState('哼唱创作')

  const checks = useMemo(() => runSelfChecks(), [])

  const currentPartRef = useRef(null)
  const currentChordPartRef = useRef(null)
  const stopTimerRef = useRef(null)
  const pianoSamplerRef = useRef(null)
  const musicBoxSamplerRef = useRef(null)
  const leadSynthRef = useRef(null)
  const bellSynthRef = useRef(null)
  const padSynthRef = useRef(null)
  const bassSynthRef = useRef(null)

  useEffect(() => {
    const reverb = new Tone.Reverb({ decay: 4.5, wet: 0.28 }).toDestination()
    const delay = new Tone.FeedbackDelay('8n', 0.16).connect(reverb)

    const pianoSampler = new Tone.Sampler({
      urls: {
        A1: 'A1.mp3', C2: 'C2.mp3', 'D#2': 'Ds2.mp3', 'F#2': 'Fs2.mp3',
        A2: 'A2.mp3', C3: 'C3.mp3', 'D#3': 'Ds3.mp3', 'F#3': 'Fs3.mp3',
        A3: 'A3.mp3', C4: 'C4.mp3', 'D#4': 'Ds4.mp3', 'F#4': 'Fs4.mp3', A4: 'A4.mp3',
      },
      release: 1.4,
      baseUrl: 'https://tonejs.github.io/audio/salamander/',
      onload: () => {
        setSampleMode('samples')
        setSampleStatus('真实采样已就绪')
      },
      onerror: () => {
        setSampleMode('fallback')
        setSampleStatus('采样加载失败，已切到合成音色')
      },
    }).connect(reverb)

    const musicBoxSampler = new Tone.Sampler({
      urls: { C4: 'C4.mp3', E4: 'E4.mp3', G4: 'G4.mp3', C5: 'C5.mp3' },
      release: 1.8,
      baseUrl: 'https://tonejs.github.io/audio/mbox/',
      onerror: () => {
        setSampleMode('fallback')
        setSampleStatus('音乐盒采样失败，已切到合成音色')
      },
    }).connect(delay)

    const leadSynth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.02, decay: 0.15, sustain: 0.35, release: 0.9 }, volume: -10 }).connect(reverb)
    const bellSynth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle8' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.05, release: 1.4 }, volume: -18 }).connect(delay)
    const padSynth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.12, decay: 0.2, sustain: 0.35, release: 2.4 }, volume: -18 }).connect(reverb)
    const bassSynth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.02, decay: 0.1, sustain: 0.2, release: 1.2 }, volume: -21 }).connect(reverb)

    pianoSamplerRef.current = pianoSampler
    musicBoxSamplerRef.current = musicBoxSampler
    leadSynthRef.current = leadSynth
    bellSynthRef.current = bellSynth
    padSynthRef.current = padSynth
    bassSynthRef.current = bassSynth
    setSampleStatus('采样准备中')

    return () => {
      if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current)
      Tone.Transport.stop()
      Tone.Transport.cancel()
      currentPartRef.current?.dispose()
      currentChordPartRef.current?.dispose()
      pianoSampler.dispose()
      musicBoxSampler.dispose()
      leadSynth.dispose()
      bellSynth.dispose()
      padSynth.dispose()
      bassSynth.dispose()
      reverb.dispose()
      delay.dispose()
    }
  }, [])

  const stopPlayback = () => {
    Tone.Transport.stop()
    Tone.Transport.cancel()
    currentPartRef.current?.dispose()
    currentChordPartRef.current?.dispose()
    currentPartRef.current = null
    currentChordPartRef.current = null
    if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current)
    stopTimerRef.current = null
    setPlayingId(null)
  }

  const ensureAudio = async () => {
    if (Tone.context.state !== 'running') await Tone.start()
    setAudioUnlocked(true)
    try {
      await Tone.loaded()
      setSampleMode('samples')
      setSampleStatus('真实采样已就绪')
    } catch {
      setSampleMode('fallback')
      setSampleStatus('采样加载失败，已切到合成音色')
    }
  }

  const playLead = (note, durationValue, time, velocityValue) => {
    const useSampler = sampleMode === 'samples' && pianoSamplerRef.current?.loaded
    if (useSampler) pianoSamplerRef.current.triggerAttackRelease(note, durationValue, time, velocityValue)
    else leadSynthRef.current?.triggerAttackRelease(note, durationValue, time, velocityValue)
  }

  const playAccent = (note, durationValue, time, velocityValue) => {
    const useSampler = sampleMode === 'samples' && musicBoxSamplerRef.current?.loaded
    if (useSampler) musicBoxSamplerRef.current.triggerAttackRelease(note, durationValue, time, velocityValue)
    else bellSynthRef.current?.triggerAttackRelease(note, durationValue, time, velocityValue)
  }

  const playVariant = async (variant) => {
    await ensureAudio()
    if (playingId === variant.id) return stopPlayback()
    stopPlayback()
    Tone.Transport.bpm.value = variant.bpm
    let currentTime = 0
    const events = variant.melody.sequences.map((item) => {
      const event = { time: currentTime, note: item.note, duration: item.duration, velocity: item.velocity }
      currentTime += Tone.Time(item.duration).toSeconds()
      return event
    })
    const chordEvents = variant.melody.chords.map((item) => ({ time: Tone.Time(`${item.startBeat}n`).toSeconds(), chord: item.chord, bass: item.chord[0], duration: item.duration }))

    currentPartRef.current = new Tone.Part((time, value) => {
      playLead(value.note, value.duration, time, value.velocity)
      if (variant.style === 'K-Ballad' || variant.mood === '韩系抒情') playAccent(value.note, variant.bpm <= 76 ? '8n' : '16n', time + 0.05, 0.06)
    }, events).start(0)

    currentChordPartRef.current = new Tone.Part((time, value) => {
      padSynthRef.current?.triggerAttackRelease(value.chord, value.duration, time, 0.2)
      bassSynthRef.current?.triggerAttackRelease([value.bass], variant.bpm <= 80 ? '2n' : '1n', time, 0.12)
      if (variant.style === 'K-Ballad' || variant.mood === '韩系抒情') playAccent(value.chord[1], variant.bpm <= 76 ? '4n' : '8n', time + 0.18, 0.04)
    }, chordEvents).start(0)

    Tone.Transport.start()
    setPlayingId(variant.id)
    stopTimerRef.current = window.setTimeout(() => stopPlayback(), (currentTime + 1) * 1000)
  }

  const handleGenerate = async () => {
    setLoading(true)
    setResults([])
    setProgress(14)
    for (const step of [28, 46, 63, 79, 100]) {
      await new Promise((resolve) => setTimeout(resolve, 180))
      setProgress(step)
    }
    setResults(buildVariants(prompt, mood, style, bpm, instrument, keyValue, duration))
    setLoading(false)
  }

  const handleContinueWrite = async (variant) => {
    setActionLoadingId(`${variant.id}-continue`)
    await new Promise((resolve) => setTimeout(resolve, 350))
    const nextVariant = continueVariant(variant)
    setResults((prev) => prev.map((item) => (item.id === variant.id ? nextVariant : item)))
    setActionLoadingId('')
  }

  const handleRearrange = async (variant) => {
    setActionLoadingId(`${variant.id}-rearrange`)
    await new Promise((resolve) => setTimeout(resolve, 350))
    const nextVariant = rearrangeVariant(variant)
    setResults((prev) => prev.map((item) => (item.id === variant.id ? nextVariant : item)))
    setActionLoadingId('')
  }

  return (
    <div className="page">
      <div className="container">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="hero-grid">
          <div className="hero-card gradient-card">
            <div className="inline-row dim"><Sparkles size={16} /> AI 生成 + AI 辅助创作</div>
            <h1>AI 旋律共创 Demo</h1>
            <p>已支持旋律生成、真实试听、AI 续写、AI 改编。采样可用时优先采样，失败时自动回退到合成音色。</p>
            <div className="chip-row">
              <Chip>一句灵感即可生成</Chip>
              <Chip>采样失败自动回退</Chip>
              <Chip>韩系原创版</Chip>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div className="inline-row"><Bot size={18} /> AI 创作状态</div>
              <div className="subtle">先让旋律模块稳定可用</div>
            </div>
            <div className="panel-body stack-md">
              <div className="info-box">
                <div className="row-between"><span>AI 解析灵感</span><span className="muted">已开启</span></div>
                <div className="row-between"><span>旋律真实试听</span><span className="ok">可播放</span></div>
                <div className="row-between"><span>播放引擎</span><span className="muted">采样优先 / 合成兜底</span></div>
              </div>
              <div className="accent-box">当前版本重点是把「输入灵感 → 生成旋律 → 试听」跑通，并支持 AI 续写与 AI 改编。</div>
              <button className="primary-btn full" onClick={ensureAudio}><Volume2 size={16} /> {audioUnlocked ? '音频已就绪' : '先启用音频'}</button>
              <div className="status-box">当前音色状态：<span className="ok">{sampleStatus}</span></div>
              <div className="status-box">
                自检结果：
                <div className="stack-sm top-gap">
                  {checks.map((check) => (
                    <div key={check.name} className="inline-row">{check.pass ? <CheckCircle2 size={14} className="ok-icon" /> : <AlertCircle size={14} className="bad-icon" />} <span>{check.name}</span></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="content-grid">
          <div className="panel">
            <div className="panel-header">
              <div className="inline-row"><Wand2 size={18} /> 灵感输入</div>
              <div className="subtle">用户给意图，系统真实生成旋律</div>
            </div>
            <div className="panel-body stack-lg">
              <div className="info-box">
                <div className="subtle title-space">创作模式</div>
                <div className="mode-grid">
                  {creationModes.map((mode) => (
                    <button key={mode} onClick={() => setCreationMode(mode)} className={`mode-btn ${creationMode === mode ? 'mode-active' : ''}`}>{mode}</button>
                  ))}
                </div>
                <div className="tiny top-gap">当前模式：{creationMode}。可基于当前结果继续进行 AI 续写、AI 改编与后续创作。</div>
              </div>

              <div>
                <input value={prompt} onChange={(e) => setPrompt(e.target.value)} className="text-input" placeholder="输入一句灵感，例如：做一段深夜下雨、孤独感明显的钢琴旋律" />
                <div className="chip-row top-gap">
                  {quickTags.map((tag) => <button key={tag} className="tag-btn" onClick={() => setPrompt((prev) => (prev.includes(tag) ? prev : `${prev}，${tag}`))}>{tag}</button>)}
                </div>
              </div>

              <div className="form-grid">
                <label className="field"><span>情绪</span><select value={mood} onChange={(e) => setMood(e.target.value)}>{moods.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="field"><span>风格</span><select value={style} onChange={(e) => setStyle(e.target.value)}>{styles.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="field"><span>调性</span><select value={keyValue} onChange={(e) => setKeyValue(e.target.value)}>{keys.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="field"><span>乐器</span><select value={instrument} onChange={(e) => setInstrument(e.target.value)}>{instruments.map((item) => <option key={item}>{item}</option>)}</select></label>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>BPM <strong>{bpm}</strong></span>
                  <input type="range" min="60" max="160" step="1" value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
                </label>
                <label className="field"><span>时长</span><select value={duration} onChange={(e) => setDuration(e.target.value)}><option>8小节</option><option>16小节</option></select></label>
              </div>

              <div className="button-row">
                <button className="primary-btn flex-1" onClick={handleGenerate} disabled={loading}>{loading ? <RefreshCw size={16} className="spin" /> : <Sparkles size={16} />} {loading ? '正在生成...' : '生成旋律'}</button>
                <button className="secondary-btn" onClick={() => { setPrompt('做一段韩系抒情、像深夜游乐园灯光一样温柔的钢琴旋律'); setMood('韩系抒情'); setStyle('K-Ballad'); setInstrument('Soft EP'); setKeyValue('A minor'); setBpm(74); setDuration('16小节'); }}><SlidersHorizontal size={16} /> 韩系原创预设</button>
              </div>

              <div className="status-box">
                <div className="row-between"><span>生成进度</span><span>{progress}%</span></div>
                <div className="progress"><div className="progress-inner" style={{ width: `${progress}%` }} /></div>
                <div className="tiny top-gap">{loading ? '正在解析灵感、推断风格并生成旋律…' : '点击后将生成 3 个可真实试听的旋律版本。'}</div>
              </div>
            </div>
          </div>

          <div className="stack-lg">
            <div className="panel">
              <div className="panel-header row-between header-gap">
                <div>
                  <div className="inline-row"><Music4 size={18} /> 生成结果</div>
                  <div className="subtle top-gap-xs">每个版本都可以真实播放，也支持 AI 续写 / AI 改编</div>
                </div>
                <div className="segmented">
                  <IconButton active={activePreview === 'wave'} onClick={() => setActivePreview('wave')}>Wave</IconButton>
                  <IconButton active={activePreview === 'roll'} onClick={() => setActivePreview('roll')}>Piano Roll</IconButton>
                </div>
              </div>
              <div className="panel-body">
                {results.length === 0 ? (
                  <div className="empty-box">还没有生成结果。先输入灵感，然后点「生成旋律」。</div>
                ) : (
                  <div className="stack-md">
                    <div className="accent-box">已生成 <strong>3 个真实可试听版本</strong>。可在单卡片上继续进行 AI 续写、AI 改编与结构扩展。</div>
                    {results.map((item, idx) => {
                      const waveValues = item.melody.sequences.map((n, i) => 22 + ((i * 13 + n.note.charCodeAt(0)) % 52))
                      const previewNotes = noteToPreview(item.melody.sequences)
                      return (
                        <motion.div key={item.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.08 }} className="result-card">
                          <div className="row-between header-gap">
                            <div>
                              <div className="inline-wrap">
                                <h3 className="result-title">{item.title}</h3>
                                <Chip>{item.tag}</Chip>
                                <Chip>可试听</Chip>
                              </div>
                              <div className="chip-row muted-row top-gap-xs">
                                <Chip>{item.mood}</Chip><Chip>{item.style}</Chip><Chip>{item.instrument}</Chip><Chip>{item.key}</Chip><Chip>{item.bpm} BPM</Chip><Chip>{item.bars} 小节</Chip><Chip>{item.sourceMode}</Chip>
                              </div>
                            </div>
                            <button className="play-btn" onClick={() => playVariant(item)}>{playingId === item.id ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}</button>
                          </div>

                          {activePreview === 'wave' ? (
                            <div className="wave-box">{waveValues.map((h, i) => <div key={i} className="wave-bar" style={{ height: `${h}%` }} />)}</div>
                          ) : (
                            <div className="roll-box">
                              <div className="roll-grid">{Array.from({ length: 48 }).map((_, i) => <div key={i} className="roll-cell" />)}</div>
                              {previewNotes.map((n, i) => <div key={i} className="roll-note" style={{ left: `${n.left}%`, top: `${n.top}%`, width: `${n.width}%` }} />)}
                            </div>
                          )}

                          <div className="result-meta">
                            <div>
                              <p className="muted-text">{item.desc}</p>
                              <p className="hint-text top-gap-xs">{item.aiHint}</p>
                            </div>
                            <div className="status-pill">匹配度 <strong>{item.confidence}%</strong></div>
                          </div>

                          <div className="button-wrap top-gap">
                            <button className="secondary-btn" onClick={() => handleContinueWrite(item)} disabled={Boolean(actionLoadingId)}><Wand2 size={16} /> {actionLoadingId === `${item.id}-continue` ? 'AI 续写中...' : 'AI 续写'}</button>
                            <button className="secondary-btn" onClick={() => handleRearrange(item)} disabled={Boolean(actionLoadingId)}><RefreshCw size={16} className={actionLoadingId === `${item.id}-rearrange` ? 'spin' : ''} /> {actionLoadingId === `${item.id}-rearrange` ? 'AI 改编中...' : 'AI 改编'}</button>
                            <button className="secondary-btn"><Piano size={16} /> AI 配和弦</button>
                            <button className="secondary-btn"><AudioWaveform size={16} /> 换风格</button>
                            <button className="secondary-btn" onClick={() => downloadMelodyJson(item)}><Download size={16} /> 导出结构</button>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <div className="inline-row">模式链路 + AI 辅助创作建议</div>
                <div className="subtle">不是现成版权歌，是原创 vibe 演示</div>
              </div>
              <div className="panel-body suggestion-grid">
                {[
                  '哼唱创作：先出旋律，再补歌词，再补伴奏。',
                  '作词创作：先出歌词，再补旋律，再补伴奏。',
                  '大师创作：先出完整草稿，再做局部编辑，最后进入歌曲详情/演奏。',
                ].map((tip) => (
                  <div key={tip} className="suggestion-card"><div className="inline-row"><ChevronRight size={14} /> AI 建议</div><div className="top-gap-xs">{tip}</div></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
