import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Clock3, Ear, FileText, Headphones, History, Lightbulb, Map as MapIcon, MessageCircle, Play, Puzzle as PuzzleIcon, RotateCcw, Save, Search, Volume2, VolumeX, X } from 'lucide-react'
import { actInfo, clues, roles, scenes, type RoleId, type SceneId } from './game/data'
import { hotspots, npcLocations, roleMemories, sceneDetails } from './game/experience'
import Puzzles, { type PuzzleId } from './game/Puzzles'
import Final, { type EndingResult } from './game/Final'
import Reasoning from './game/Reasoning'
import Confrontation from './game/Confrontation'
import ClueInspection from './game/ClueInspection'
import RescueEpilogue from './game/RescueEpilogue'
import { playEnvironment, playSound, playSpecialMusic, playStinger, setSoundEnabled, startEndingMusic, startMusic, startOpeningMusic, stopEnvironment, type MusicId } from './game/sound'
import './App.css'

type Screen = 'title' | 'prologue' | 'select' | 'game' | 'final' | 'ending'
type Overlay = 'notebook' | 'map' | 'people' | 'dialogue' | 'evidence' | 'clue' | 'observation' | 'puzzle' | 'memory' | 'history' | 'help' | 'sound' | 'reasoning' | 'confrontation' | 'choice' | null
type ChatItem = { speaker: string; text: string; player?: boolean }
type ChoiceKind = 'zhou' | 'gu'
type SaveData = {
  version: 3; roleId: RoleId; act: number; found: string[]; done: string[]; minutes: number; scene: SceneId
  conversations: string[]; observed: string[]; memorySelections: Record<string, number>
  cooperation: { zhou: boolean; gu: boolean }; decisions: ChoiceKind[]
}

const SAVE_KEY = 'tianming-immersive-save'
const musicOptions: { id: MusicId; title: string; type: string; description: string }[] = [
  { id: 'lamp', title: '雪夜孤灯', type: '钢琴 · 低弦', description: '克制、伤感，像在深夜独自回想一个人。' },
  { id: 'ink', title: '油墨与脚步', type: '低音脉冲 · 冷钢琴', description: '节奏更紧张，适合搜证与还原密室。' },
  { id: 'dawn', title: '长街将明', type: '弦乐 · 笛音', description: '悲凉里带一点希望，更靠近家国与告别。' },
]
const puzzleNames: Record<PuzzleId, string> = { oil: '油印拼版', list: '名单流转', lock: '密室还原', book: '国文课本', time: '命案行动窗口' }
const rolePortraits: Record<RoleId, string> = {
  chen: './images/portraits/chen.webp',
  zhou: './images/portraits/zhou.webp',
  gu: './images/portraits/gu.webp',
  lu: './images/portraits/lu.webp',
  lin: './images/portraits/lin.webp',
  shen: './images/portraits/shen.webp',
}

function resolveMemoryChoices(
  roleId: RoleId,
  act: number,
  memory: (typeof roleMemories)[RoleId][number],
  cooperation: { zhou: boolean; gu: boolean },
): (typeof roleMemories)[RoleId][number]['choices'] {
  if (roleId !== 'chen' || act !== 2) return memory.choices
  return cooperation.zhou
    ? [memory.choices[0], { label: '等证词说完，再谈朋友之间的事', response: '你没有急着原谅，也没有拒绝以后把话说清楚。' }]
    : [
        { label: '承认施压并没有换来真相', response: '你开始分清，让人害怕和让人承担并不是一回事。' },
        { label: '把没说出口的问题留到以后', response: '你不假装这段友情已经修复，只把仍需回答的事记下来。' },
      ]
}

function App() {
  const [screen, setScreen] = useState<Screen>('title')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [roleId, setRoleId] = useState<RoleId | null>(null)
  const [act, setAct] = useState(1)
  const [found, setFound] = useState<string[]>([])
  const [done, setDone] = useState<string[]>([])
  const [minutes, setMinutes] = useState(0)
  const [scene, setScene] = useState<SceneId>('print')
  const [npcId, setNpcId] = useState<RoleId>('zhou')
  const [chat, setChat] = useState<ChatItem[]>([])
  const [input, setInput] = useState('')
  const [presenting, setPresenting] = useState(false)
  const [activePuzzle, setActivePuzzle] = useState<PuzzleId>('oil')
  const [activeClue, setActiveClue] = useState<string | null>(null)
  const [clueOrigin, setClueOrigin] = useState<'scene' | 'evidence'>('scene')
  const [investigating, setInvestigating] = useState<string | null>(null)
  const [newDiscovery, setNewDiscovery] = useState<string | null>(null)
  const [recordedClue, setRecordedClue] = useState<string | null>(null)
  const investigationTimer = useRef<number | null>(null)
  const [conversations, setConversations] = useState<string[]>([])
  const [observed, setObserved] = useState<string[]>([])
  const [memorySelections, setMemorySelections] = useState<Record<string, number>>({})
  const [memoryPicked, setMemoryPicked] = useState<number | null>(null)
  const [toast, setToast] = useState('')
  const [hasSave, setHasSave] = useState(() => Boolean(localStorage.getItem(SAVE_KEY)))
  const [ending, setEnding] = useState<EndingResult | null>(null)
  const [cooperation, setCooperation] = useState({ zhou: false, gu: false })
  const [decisions, setDecisions] = useState<ChoiceKind[]>([])
  const [choiceKind, setChoiceKind] = useState<ChoiceKind | null>(null)
  const [lastAction, setLastAction] = useState('walk')
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem('tianming-sound') !== 'off')
  const [musicId, setMusicId] = useState<MusicId>(() => {
    const saved = localStorage.getItem('tianming-music')
    return saved === 'ink' || saved === 'dawn' ? saved : 'lamp'
  })
  const [listening, setListening] = useState(false)
  const chatLogRef = useRef<HTMLDivElement>(null)

  const role = roles.find(r => r.id === roleId)
  const npc = roles.find(r => r.id === npcId) ?? roles[0]
  const currentAct = actInfo[act - 1]
  const currentScene = scenes.find(s => s.id === scene) ?? scenes[0]
  const sceneDetail = sceneDetails[scene]
  const currentClue = clues.find(c => c.id === activeClue)
  const availableNpcs = roles.filter(r => r.id !== roleId)
  const baseMemory = role ? roleMemories[role.id].find(m => m.act === act) : undefined
  const chenDeliveryMemory = '你想起 21:40 自己按校长室的安全登记通知，亲手把六页名册交给周鹤年。当时你以为这是外出登记与紧急联络所需，如今必须看清自己的交件造成了什么。'
  const currentMemory = baseMemory && role?.id === 'chen' && act === 2
    ? {
        ...baseMemory,
        text: `${chenDeliveryMemory}${conversations.includes('2:zhou:陈行简的学费是你交的吗？')
          ? cooperation.zhou
            ? '学费的事已经问清楚，周慎之也愿意完整说明名单。他没有拿资助替自己求情，你也不必用感激抵销怀疑。'
            : '学费问清楚了，可抄件与身份被公开后，周慎之不再愿意完整说明。感激、羞辱和愤怒挤在同一页上，没有哪一句能替另一句收尾。'
          : cooperation.zhou
            ? '你仍不知道那笔学费是谁交的。周慎之愿意完整说明名单，却没有拿任何私交替自己求情。你们把仍未问出口的事留到了证词之后。'
            : '你没有问学费，也把抄件和他的身份一起公开了。周慎之不再愿意完整说明。压力留下了，朋友究竟还藏着什么，你仍不知道。'}`,
        choices: resolveMemoryChoices(role.id, act, baseMemory, cooperation),
      }
    : baseMemory
  const timeText = useMemo(() => {
    const startMinutes = [10, 90, 210][act - 1]
    const endMinutes = [90, 210, 330][act - 1]
    const total = Math.min(Math.max(10 + minutes, startMinutes), endMinutes)
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  }, [act, minutes])

  const requiredClues = act === 1 ? ['A01', 'A02', 'A06'] : act === 2 ? ['A04', 'A05', 'B01', 'B02', 'B03', 'B08'] : ['B06', 'C01', 'C02', 'C03', 'C06', 'C07', 'C08']
  const foundThisAct = requiredClues.filter(id => found.includes(id)).length
  const requiredPuzzles: PuzzleId[] = act === 2 ? ['oil', 'lock', 'list'] : act === 3 ? ['book', 'time'] : []
  const finishedRequired = requiredPuzzles.filter(id => done.includes(id)).length
  const requiredTalk = act === 1
    ? { id: roleId === 'lin' ? 'shen' : 'lin', q: roleId === 'lin' ? '你见过陆老师去藏书室吗？' : '你最后何时见过他？' }
    : act === 2
      ? { id: roleId === 'zhou' ? 'chen' : 'zhou', q: roleId === 'zhou' ? '周慎之抄过名单吗？' : '你交给了父亲什么？' }
      : null
  const cluesReady = foundThisAct === requiredClues.length
  const puzzlesReady = finishedRequired === requiredPuzzles.length
  const talksReady = !requiredTalk || conversations.includes(`${act}:${requiredTalk.id}:${requiredTalk.q}`)
  const confrontationReady = act !== 3 || done.includes('confrontation')
  const investigationReady = cluesReady && puzzlesReady && talksReady && confrontationReady

  useEffect(() => { if (screen === 'ending' || screen === 'final') window.scrollTo(0, 0) }, [screen])
  useEffect(() => { setSoundEnabled(soundOn) }, [soundOn])
  useEffect(() => {
    if (screen !== 'game' || !roleId) return
    const data: SaveData = { version: 3, roleId, act, found, done, minutes, scene, conversations, observed, memorySelections, cooperation, decisions }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)) } catch { /* Private browsing can disable storage without blocking play. */ }
  }, [screen, roleId, act, found, done, minutes, scene, conversations, observed, memorySelections, cooperation, decisions])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2800); return () => clearTimeout(timer) }, [toast])
  useEffect(() => { if (chatLogRef.current) chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight }, [chat, overlay, presenting])
  useEffect(() => {
    const handleButton = (event: MouseEvent) => {
      const button = (event.target as Element).closest('button')
      if (!button || button.disabled || button.hasAttribute('data-listen')) return
      playSound('paper')
    }
    document.addEventListener('click', handleButton)
    return () => document.removeEventListener('click', handleButton)
  }, [])

  const startRole = (id: RoleId) => {
    const first = roles.find(r => r.id !== id)!
    setRoleId(id); setAct(1); setFound([]); setDone([]); setMinutes(0); setScene('print'); setNpcId(first.id)
    setChat([{ speaker: first.name, text: first.statement }]); setConversations([]); setObserved([]); setMemorySelections({})
    setCooperation({ zhou: false, gu: false }); setDecisions([]); setChoiceKind(null)
    setInvestigating(null); setNewDiscovery(null); setRecordedClue(null); setActiveClue(null); setMemoryPicked(null)
    setScreen('game'); setOverlay('notebook'); setHasSave(true); setEnding(null); setInput(''); setPresenting(false)
    startMusic(musicId); playSound('paper')
  }
  const closeNotebook = () => {
    setOverlay(null)
    playStinger('close')
    playSpecialMusic('printNight')
  }
  const resume = () => {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return
    try {
      const data = JSON.parse(raw) as SaveData
      if (data.version !== 3 || !roles.some(r => r.id === data.roleId) || ![1, 2, 3].includes(data.act)) throw new Error('invalid save')
      setRoleId(data.roleId); setAct(data.act); setFound(Array.isArray(data.found) ? data.found : [])
      setDone(Array.isArray(data.done) ? data.done : []); setMinutes(Number(data.minutes) || 0)
      setScene(scenes.some(s => s.id === data.scene) ? data.scene : 'print')
      setConversations(Array.isArray(data.conversations) ? data.conversations : []); setObserved(Array.isArray(data.observed) ? data.observed : [])
      setMemorySelections(data.memorySelections ?? {}); setCooperation(data.cooperation ?? { zhou: false, gu: false }); setDecisions(data.decisions ?? [])
      const first = roles.find(r => r.id !== data.roleId)!
      setNpcId(first.id); setChat([{ speaker: first.name, text: first.statement }]); setScreen('game'); setOverlay(null)
      const resumedMusic: MusicId = data.act === 1 ? 'lamp' : data.act === 2 ? 'ink' : 'dawn'
      setMusicId(resumedMusic)
      startMusic(resumedMusic)
    } catch { localStorage.removeItem(SAVE_KEY); setHasSave(false) }
  }
  useEffect(() => {
    if (!investigating) return
    if (screen !== 'game' || overlay !== null) {
      const cancelTimer = window.setTimeout(() => {
        investigationTimer.current = null
        setInvestigating(null)
      }, 0)
      investigationTimer.current = cancelTimer
      return () => {
        window.clearTimeout(cancelTimer)
        if (investigationTimer.current === cancelTimer) investigationTimer.current = null
      }
    }
    const id = investigating
    const isNew = !found.includes(id)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => {
      investigationTimer.current = null
      setInvestigating(null)
      setNewDiscovery(isNew ? id : null)
      if (isNew) {
        setFound(old => old.includes(id) ? old : [...old, id])
        setMinutes(m => m + 5)
        playSound('clue')
      } else playSound('paper')
      setActiveClue(id); setClueOrigin('scene'); setOverlay('clue')
    }, reducedMotion ? 100 : 650)
    investigationTimer.current = timer
    return () => {
      window.clearTimeout(timer)
      if (investigationTimer.current === timer) investigationTimer.current = null
    }
  }, [investigating, overlay, screen, found])

  const notify = (text: string) => setToast(text)
  const openClue = (id: string, origin: 'scene' | 'evidence' = 'scene') => {
    const isNew = !found.includes(id)
    setNewDiscovery(isNew ? id : null)
    if (isNew) {
      setFound(old => [...old, id]); setMinutes(m => m + 5); playSound('clue')
    } else playSound('paper')
    setActiveClue(id); setClueOrigin(origin); setOverlay('clue')
  }
  const investigateClue = (id: string) => {
    if (investigating) return
    if (found.includes(id)) { openClue(id); return }
    setRecordedClue(null); setInvestigating(id)
  }
  const closeClue = () => {
    if (clueOrigin === 'scene' && newDiscovery) {
      setRecordedClue(newDiscovery)
      notify(`新线索 ${newDiscovery} · 已收入随身手记`)
    }
    setNewDiscovery(null)
    setOverlay(clueOrigin === 'evidence' ? 'evidence' : null)
  }
  const observe = () => {
    if (!soundOn) { setOverlay('sound'); notify('先打开声音，再聆听这里的动静。'); return }
    if (!observed.includes(scene)) { setObserved(old => [...old, scene]); setMinutes(m => m + 2) }
    setListening(true); setOverlay('observation')
    playEnvironment(scene, () => setListening(false))
  }
  const closeObservation = () => { stopEnvironment(); setOverlay(null) }
  const chooseMusic = (id: MusicId) => {
    setMusicId(id); localStorage.setItem('tianming-music', id)
    setSoundOn(true); localStorage.setItem('tianming-sound', 'on'); setSoundEnabled(true)
    startMusic(id)
  }
  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next); localStorage.setItem('tianming-sound', next ? 'on' : 'off'); setSoundEnabled(next)
    if (next) { startMusic(musicId); playSound('paper') }
  }
  const openPuzzle = (id: PuzzleId) => { setActivePuzzle(id); setOverlay('puzzle'); playSound('paper') }
  const completePuzzle = (id: PuzzleId, extra?: string[]) => {
    const firstCompletion = !done.includes(id)
    if (firstCompletion) setDone(old => [...old, id])
    if (extra) setFound(old => Array.from(new Set([...old, ...extra])))
    setMinutes(m => m + 8)
    notify(id === 'list' ? '三段去向已还原：部分信息先泄露，原件随后离开校长室，门房收到教职页。原件下落仍待查。' : `${puzzleNames[id]}已完成，新的内容已写入手记`)
    playSound('clue')
    if (firstCompletion && id === 'lock') playSpecialMusic('latch')
    if (firstCompletion && id === 'book') playSpecialMusic('letter')
  }
  const markConversation = (question?: string) => {
    const key = `${act}:${npc.id}${question ? `:${question}` : ''}`
    setConversations(old => old.includes(key) ? old : [...old, key])
  }
  const startConversation = (id: RoleId) => {
    const targetScene = npcLocations[id]
    const person = roles.find(r => r.id === id)!
    setNpcId(id); setScene(targetScene); setChat([{ speaker: person.name, text: person.statement }]); setInput(''); setPresenting(false)
    setOverlay('dialogue'); playSound('step')
  }
  const ask = (question: string, answer: string, trackedQuestion = question) => {
    setChat(old => [...old, { speaker: '你', text: question, player: true }, { speaker: npc.name, text: answer }])
    markConversation(trackedQuestion); setMinutes(m => m + 3); playSound('paper')
  }
  const askFree = () => {
    const value = input.trim(); if (!value) return
    const options = Object.entries(npc.acts)
      .filter(([number]) => Number(number) <= act)
      .sort(([a], [b]) => Number(b) - Number(a))
      .flatMap(([number, entries]) => entries.map(option => ({ ...option, current: Number(number) === act })))
    const unrecordedDetails = ['身高', '多高', '几厘米', '体重', '长相', '外貌', '血型', '星座', '几岁', '年龄']
    if (unrecordedDetails.some(term => value.includes(term))) {
      ask(value, '这个没有记录，我也不能凭印象编一个答案。你可以问今晚见过的事，或出示一件相关物证。')
      setInput('')
      return
    }
    const groups = [['何时', '最后', '几点', '时间'], ['名单', '名册', '抄件'], ['父亲', '校长'], ['钥匙'], ['陆老师', '陆静川'], ['门', '门闩', '密室'], ['游行', '上街'], ['文章', '底稿', '匿名'], ['纸条', '约人'], ['母亲', '家书'], ['学费', '资助'], ['棉线'], ['外衣', '衣服'], ['作证', '证词'], ['布控'], ['药', '死因'], ['摇柄'], ['原谅', '恨', '怨'], ['东北'], ['报道'], ['责任']]
    const ranked = options.map(option => ({ option, score: groups.reduce((score, group) => score + (group.some(term => value.includes(term)) && group.some(term => option.q.includes(term)) ? 1 : 0), option.current ? 0.25 : 0) })).sort((a, b) => b.score - a.score)
    const clearMatch = ranked[0]?.score > 0 && ranked[0].score !== ranked[1]?.score
    const matched = clearMatch ? ranked[0].option : undefined
    ask(value, matched?.a ?? '我不确定你问的是哪一段，不想随便拿一件事来回答你。请把人物、物件或时间说得更具体一些。', matched?.q); setInput('')
  }
  const present = (clueId: string) => {
    const clue = clues.find(c => c.id === clueId)!
    const response = npc.evidence[clueId]
    setChat(old => [...old, { speaker: '你', text: `出示证据 ${clueId}：${clue.title}`, player: true }, { speaker: npc.name, text: response ? `${response}（这段新证词已记入手记。）` : '这件东西我解释不了。它不能证明你现在的推测，你该去问真正知道它来源的人。' }])
    setPresenting(false); markConversation(); setMinutes(m => m + 4); playSound('clue')
    const zhouCounterpart = roleId === 'zhou' ? 'chen' : 'zhou'
    const guCounterpart = roleId === 'gu' ? 'lin' : 'gu'
    if (clueId === 'B01' && npc.id === zhouCounterpart && !decisions.includes('zhou')) { setChoiceKind('zhou'); setOverlay('choice') }
    if (clueId === 'C01' && npc.id === guCounterpart && !decisions.includes('gu')) { setChoiceKind('gu'); setOverlay('choice') }
  }
  const openMemory = () => { setMemoryPicked(memorySelections[`${roleId}-${act}`] ?? null); setOverlay('memory'); playSound('choice') }
  const tryAdvance = () => {
    if (!investigationReady) {
      const missing = [!cluesReady ? `本幕还有 ${requiredClues.length - foundThisAct} 条关键线索` : '', !talksReady && requiredTalk ? `还需询问${roles.find(item => item.id === requiredTalk.id)?.name}：${requiredTalk.q}` : '', !puzzlesReady ? '还有关联谜题未完成' : '', !confrontationReady ? '还需完成周鹤年的三段对质' : ''].filter(Boolean).join('；')
      notify(missing); playSound('paper'); return
    }
    if (act < 3 && !done.includes(`act${act}proof`)) { setOverlay('reasoning'); playSound('choice'); return }
    openMemory()
  }
  const completeReasoning = (number: number) => {
    setDone(old => old.includes(`act${number}proof`) ? old : [...old, `act${number}proof`])
    notify('本幕结论已写入手记'); openMemory()
  }
  const completeConfrontation = () => {
    setDone(old => old.includes('confrontation') ? old : [...old, 'confrontation'])
    setOverlay(null); notify('三次改口已记录：谎言与动机被击破，完整杀人链仍待最终整理。'); playSound('clue')
  }
  const continueAfterMemory = () => {
    if (memoryPicked === null) return
    if (act < 3) {
      const next = act + 1
      const nextMusic: MusicId = next === 2 ? 'ink' : 'dawn'
      setAct(next); setScene(next === 2 ? 'office' : 'library'); setMinutes(next === 2 ? 80 : 200); setOverlay(null)
      setMusicId(nextMusic); localStorage.setItem('tianming-music', nextMusic); startMusic(nextMusic)
      notify(`进入第${next}幕 · ${actInfo[next - 1].title}`)
    } else {
      setScreen('final'); setOverlay(null); startMusic('dawn'); playStinger('door')
    }
    playSound('step')
  }
  const finish = (result: EndingResult, action: string) => {
    setEnding(result); setLastAction(action); setScreen('ending'); setOverlay(null)
    localStorage.removeItem(SAVE_KEY); setHasSave(false); playSound('choice')
    startEndingMusic(result.title === '长街既明' ? 'ending' : 'unresolved')
  }
  const cluePuzzle = (id: string): PuzzleId | undefined => {
    if (id === 'B08') return 'oil'
    if (act >= 2 && ['A04', 'A05', 'B05', 'C08'].includes(id)) return 'lock'
    if (id === 'C02') return 'book'
    if (act >= 2 && ['B01', 'B02', 'B03', 'C03'].includes(id)) return 'list'
    return undefined
  }
  const sceneClues = clues.filter(c => c.scene === scene && c.act <= act && (!['C03', 'C04'].includes(c.id) || done.includes('book')))

  if (screen === 'title') return <main className="title-screen">
    <img className="full-bg" src="./images/gate.webp" alt="清晨前的北平校园与长街" /><div className="title-wash" />
    <header className="title-header"><span>单人网页解谜剧本杀</span><button className="text-button paper-chip" onClick={() => setOverlay('history')}><History size={16} />历史说明</button></header>
    <section className="title-copy"><p className="era">1935 年 12 月 9 日 · 北平</p><h1>天明以前</h1><p className="title-sub">一名真人，五名可询问角色。<br />这一次，不是点击菜单，而是亲手推开每一扇门。</p>
      <button className="primary-button enter" onClick={() => { setScreen('prologue'); startOpeningMusic(); playStinger('enter'); playSound('step') }}>进入那个夜晚<ArrowRight size={18} /></button>
      {hasSave && <button className="resume-button" onClick={resume}><Save size={15} />继续上次调查</button>}
    </section><footer className="title-footer"><span>纸 · 门 · 天明</span><span>虚构人物与案件，不改写真实历史</span></footer>
    {overlay === 'history' && <Sheet title="历史与虚构的边界" onClose={() => setOverlay(null)}><p>1935 年，东北已经沦陷四年，日本侵略势力继续向华北扩张。同年 12 月 9 日，北平学生走上街头，反对日本侵略和“华北自治”阴谋。</p><p>本游戏的学校、人物和命案均为虚构。玩家不扮演真实历史人物，也不能改变真实历史。你经历的是大时代中，一群虚构青年的夜晚。</p></Sheet>}
  </main>

  if (screen === 'prologue') return <main className="prologue-screen paper-grid">
    <header className="simple-header"><button className="text-button" onClick={() => setScreen('title')}><ArrowLeft size={16} />返回标题</button><span>故事前情</span><span>12 月 8 日深夜 · 北平</span></header>
    <section className="prologue-sheet">
      <p className="era">1935 年 12 月 8 日深夜 · 北平</p>
      <h1>有人死在门内，<br />但有些名字不能走到门外。</h1>
      <div className="prologue-story">
        <p><strong>第二天清晨，学生准备走上街头。</strong>为了彼此联络，他们整理过名册，上面写着姓名、联络方式和集合顺序。这样的纸一旦落入不该拿到它的人手里，名单上的学生就可能暴露，清晨的行动也可能被提前阻拦。</p>
        <p><strong>陆静川是你们的国文教师，也是陆清和的父亲。</strong>他没收过学生的告同学书，又劝阻大家出门，许多学生因此不信任他。与此同时，他又能接触校长室暂存的学生名册。</p>
        <p><strong>12 月 9 日 00:10，值夜门房巡到印刷室，发现门从里面闩着，连续敲门也无人应答。</strong>门房叫来熟悉门锁和油印机的顾延年，两人破门后，发现陆静川已经死亡。油灯翻倒，油印机的金属摇柄不见了。表面看来，这像是一场意外；但学生名册也在这一夜失去了去向。</p>
        <p>你们不是被请来的侦探。你们是他的学生、女儿、朋友和受过他帮助的人，也是名单泄露后可能受到伤害的人。</p>
      </div>
      <div className="prologue-stakes" aria-label="这一夜必须查清的三件事">
        <section><strong>他因何而死</strong><p>油灯事故能否解释死亡？真正的致命伤在哪里？</p></section>
        <section><strong>名册去了哪里</strong><p>哪些信息已经泄露，完整原件又被谁登记领出？</p></section>
        <section><strong>谁来承担</strong><p>谁愿意说出知道的事，公开真相时又要保护谁？</p></section>
      </div>
      <div className="prologue-deadline"><span>12 月 9 日 06:00 · 校门开启</span><p>在那以前，查清死亡与名单。查明真相以后，还要决定哪些内容可以公开，哪些名字必须被保护。</p></div>
      <button className="primary-button" onClick={() => { setScreen('select'); playSound('step') }}>带着这些问题，选择你的角色<ArrowRight size={18} /></button>
    </section>
  </main>

  if (screen === 'select') return <main className="select-screen paper-grid">
    <header className="simple-header"><button className="text-button" onClick={() => setScreen('prologue')}><ArrowLeft size={16} />返回前情</button><span>选择你的角色</span><span>点选后立即进入故事</span></header>
    <section className="select-intro"><p>你不是故事之外的侦探</p><h1>你带着谁的记忆，<br />走进这个夜晚？</h1><p>不必再次确认。点选角色，翻开属于你的随身手记。</p></section>
    <section className="role-grid">{roles.map((r, index) => <button key={r.id} className="role-card" onClick={() => startRole(r.id)} aria-label={`以${r.name}进入故事`}>
      <span className="role-portrait" aria-hidden="true"><img src={rolePortraits[r.id]} alt="" loading="lazy" decoding="async" /></span>
      <div className="role-copy"><span className="role-index">{String(index + 1).padStart(2, '0')}</span><h2>{r.name}<small>{r.age} 岁</small></h2><p className="role-identity">{r.identity}</p><span className="role-summary">{r.summary}</span><span className="role-enter">翻开手记<ArrowRight size={17} /></span></div>
    </button>)}</section>
  </main>

  if (screen === 'ending') {
    if (!ending) return null
    const roleEnding = role?.id === 'zhou' && !cooperation.zhou
      ? '你最终没有在完整证词末尾签名。七人抄件已经摆在众人面前，你仍需要决定，下一次能不能先说出自己知道的部分。'
      : role?.ending
    return <main className="ending-screen"><img className="full-bg" src="./images/dawn.webp" alt="天明后的长街与打开的校门" /><div className="ending-wash" />
      <section className="ending-copy"><p className="era">12 月 9 日 · 06:00</p><h1>{ending.title}</h1><h2>{ending.subtitle}</h2><p>{ending.text}</p><p className="action-result">{lastAction === 'walk' ? '你选择推开校门，走向长街。' : '你选择留下，让证据安全地等待下一个人。'}</p>
        <details className="ending-recap" open><summary>幕后真相 · 四步看懂完整案件</summary><div><p>以下是这一夜的完整事实，不代表你的本局选择已经证明了全部内容；本局实际证明范围见下方结果。</p><p><strong>第一步 · 12 月 8 日 21:00｜部分信息泄露</strong><br />周慎之为了替朋友斡旋，把七人抄件交给父亲，七名学生的姓名与两个联络时间因此提前泄露。他以为这样能保护朋友，却仍必须承担交件的责任；这与杀人不是同一件事。</p><p><strong>第二步 · 12 月 8 日 21:40—22:50｜完整名册的交接与领出</strong><br />周鹤年以校长室名义，称名册用于次日学生外出登记、随行教师安排与紧急联络；21:40，自治会值勤学生陈行简据此送交六页完整名册，周鹤年签收后暂存校长室。陆静川为了让学生名册脱离校长室控制，在 22:50 登记领出六页原件；教职页留在校长室，仅作次日随行教师与紧急联络登记。随后他把原件藏进女儿的国文课本。他准备与学生同行，却没有向学生和女儿解释，保护也因此留下了误解与伤害。</p><p><strong>第三步 · 12 月 8 日 22:52｜复核发现；22:55｜约见</strong><br />周鹤年复核时发现六页原件不见，决定追回名册。他所谓“以名册换暂安”，只是他准备把学生姓名交给来校巡警，并期待以此换取学校暂不被搜查、封校和学生暂不被集中带走；没有证据证明巡警作出过正式承诺。22:55，他让不知情的沈书宁送出约见纸条，把陆静川带回印刷室。陆静川拒绝交还原件，并表示天亮后会公开名单交易；周鹤年因此从追回原件转为阻止事情暴露，用拆下的油印机摇柄行凶，再以双股棉线布置密室。</p><p><strong>第四步 · 12 月 8 日 23:40—23:50｜目击与送件</strong><br />23:40，顾延年看见周鹤年离开印刷室方向；23:50，周鹤年明知只剩教职页，仍谎称学生名册还需核对，先把教职随行登记送到门房拖延，准备继续寻找原件。纸页只被证明送到门房，并未证明已经转交巡警。</p><p>泄露名单、递出纸条、因恐惧沉默和故意杀人，是不同的行为，也对应不同的责任。真相需要证据来证明，名单上的人则需要在真相公开时继续被保护。</p></div></details>
        <div className="ending-outcomes" aria-label="这一夜的三个结果"><section><span>案件证明</span><strong>{ending.caseLevel}</strong><p>{ending.caseDetail}</p></section><section><span>学生信息</span><strong>{ending.namesLevel}</strong><p>{ending.namesDetail}</p></section><section><span>人物承担</span><strong>{ending.peopleLevel}</strong><p>{ending.peopleDetail}</p></section></div>
        {role && <>{ending.title !== '长街既明' && <div className="role-ending"><span>{role.name} · 人物尾声</span><p>{roleEnding}</p></div>}<div className="journey-choices"><h3>这一夜，你留下的三句话</h3>{roleMemories[role.id].map(memory => {
          const choices = resolveMemoryChoices(role.id, memory.act, memory, cooperation)
          const selected = memorySelections[`${role.id}-${memory.act}`] ?? 0
          return <p key={memory.act}><span>第{memory.act}幕</span>{choices[selected].label}</p>
        })}</div></>}
        {ending.title === '长街既明' && <RescueEpilogue currentRole={roleId ?? undefined} />}
        <div className="ending-actions"><button className="primary-button" onClick={() => startRole(roleId ?? 'chen')}>以此角色重开<RotateCcw size={16} /></button><button className="text-button" onClick={() => { setRoleId(null); setScreen('select') }}>选择另一段记忆</button></div>
      </section><footer className="history-note">1935 年 12 月 9 日，北平学生举行抗日救国示威游行。游戏人物与案件均为虚构。</footer>
    </main>
  }

  if (screen === 'final') return <main className="final-screen paper-grid"><header className="final-header"><button className="text-button" onClick={() => setScreen('game')}><ArrowLeft size={16} />返回调查</button><div><span>05:30 · 天明以前</span><strong>{role?.name}的最终指认</strong></div></header><Final found={found} testimony={cooperation} onFinish={finish} /></main>

  return <main className="game-screen">
    <section className={`scene-stage ${investigating ? 'is-investigating' : ''}`} aria-label={`${currentScene.name}可调查场景`}>
      <div key={scene} className="scene-camera" style={{ transformOrigin: investigating ? `${hotspots[investigating].x}% ${hotspots[investigating].y}%` : '50% 50%' }}>
        <img className="scene-image" src={sceneDetail.image} alt={`${currentScene.name}，点击画面中的位置进行搜证`} /><div className="scene-shade" />
        <button data-listen={scene} disabled={Boolean(investigating)} className={`observation-point listening-point ${observed.includes(scene) ? 'seen' : ''} ${sceneDetail.observationPoint.x > 60 ? 'label-left' : ''}`} style={{ left: `${sceneDetail.observationPoint.x}%`, top: `${sceneDetail.observationPoint.y}%` }} onClick={observe} aria-label={sceneDetail.observationPoint.label}><Ear size={17} /><span>{sceneDetail.observationPoint.label}</span></button>
        {sceneClues.map(clue => { const point = hotspots[clue.id]; const isFound = found.includes(clue.id); const isActive = investigating === clue.id; return <button key={clue.id} data-clue={clue.id} disabled={Boolean(investigating)} aria-busy={isActive} className={`hotspot ${isFound ? 'found' : ''} ${isActive ? 'active' : ''} ${recordedClue === clue.id ? 'just-recorded' : ''} ${point.x > 75 ? 'label-left' : ''}`} style={{ left: `${point.x}%`, top: `${point.y}%` }} onClick={() => investigateClue(clue.id)} aria-label={`${isFound ? '复查' : '调查'}${point.label}`}><span className="hotspot-dot">{isFound ? <Check size={15} /> : <Search size={15} />}</span><span className="hotspot-label">{point.label}</span></button> })}
      </div>
      <header className="scene-hud"><button className="hud-back" onClick={() => { setScreen('title'); setOverlay(null) }} aria-label="返回标题"><ArrowLeft size={18} /></button><div><span>第{act}幕 · {currentAct.title}</span><h1>{currentScene.name}</h1></div><div className="hud-actions"><span><Clock3 size={14} />{timeText}</span><button onClick={() => setOverlay('sound')} aria-label="声音与背景音乐">{soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}</button><button onClick={() => setOverlay('help')} aria-label="调查帮助"><Lightbulb size={18} /></button></div></header>
      {investigating && <div className="scene-investigation-status" role="status"><Search size={18} /><span><small>正在靠近调查点</small><strong>{hotspots[investigating].label}</strong></span><i /></div>}
      <div className="scene-place"><span>{recordedClue && clues.find(clue => clue.id === recordedClue)?.scene === scene ? `${recordedClue} 已收入手记 · 点击标记可复查` : `${sceneDetail.time} · 点击画面中的调查点`}</span><p>{sceneDetail.atmosphere}</p></div>
    </section>

    <aside className="objective-panel"><div className="objective-heading"><div><span>当前目标</span><h2>{currentAct.text}</h2></div><strong>{foundThisAct}/{requiredClues.length}</strong></div>
      <div className="act-progress"><span style={{ width: `${(foundThisAct / requiredClues.length) * 100}%` }} /></div>
      <div className="objective-list"><span className={cluesReady ? 'complete' : ''}>{cluesReady ? <Check size={15} /> : <Search size={15} />}关键线索 {foundThisAct}/{requiredClues.length}</span>{requiredTalk && <span className={talksReady ? 'complete' : ''}>{talksReady ? <Check size={15} /> : <MessageCircle size={15} />}关键证词 · {roles.find(item => item.id === requiredTalk.id)?.name}</span>}{requiredPuzzles.length > 0 && <button className={puzzlesReady ? 'complete' : ''} onClick={() => { const next = requiredPuzzles.find(id => !done.includes(id)); if (next) openPuzzle(next); else openPuzzle(requiredPuzzles[0]) }}>{puzzlesReady ? <Check size={15} /> : <PuzzleIcon size={15} />}关联谜题 {finishedRequired}/{requiredPuzzles.length}<ChevronRight size={14} /></button>}{act === 3 && <button className={done.includes('confrontation') ? 'complete' : ''} disabled={!['B06', 'C06', 'C07'].every(id => found.includes(id))} onClick={() => setOverlay('confrontation')}><MessageCircle size={15} />对质周鹤年{done.includes('confrontation') ? ' · 已完成' : ''}<ChevronRight size={14} /></button>}{act < 3 && <span className={done.includes(`act${act}proof`) ? 'complete' : ''}><Check size={15} />本幕证明{done.includes(`act${act}proof`) ? '已成立' : '待提交'}</span>}</div>
      <p className="role-whisper">{role?.quote}</p>
      {availableNpcs.filter(person => npcLocations[person.id] === scene).map(person => <button key={person.id} className="in-scene-person" onClick={() => startConversation(person.id)}><span className="person-initial">{person.name.slice(0, 1)}</span><div><small>{conversations.some(key => key.startsWith(`${act}:${person.id}:`)) ? '他/她还愿意继续说' : '此刻也在这里'}</small><strong>和{person.name}谈谈</strong></div><MessageCircle size={18} /></button>)}
      <button className={`advance-button ${investigationReady ? 'ready' : ''}`} onClick={tryAdvance}>{!investigationReady ? '继续调查，完成本幕目标' : act < 3 && !done.includes(`act${act}proof`) ? '提交本幕判断与证据' : act < 3 ? '合上这一页，进入记忆' : '整理这一夜，准备指认'}<ArrowRight size={17} /></button>
    </aside>

    <nav className="game-dock" aria-label="调查功能"><button onClick={() => setOverlay('map')}><MapIcon size={20} /><span>场景</span></button><button onClick={() => setOverlay('people')}><MessageCircle size={20} /><span>人物</span></button><button onClick={() => setOverlay('evidence')}><BookOpen size={20} /><span>手记</span><small>{found.length}</small></button></nav>

    {overlay === 'notebook' && role && <Sheet title="你的随身手记" subtitle={`${role.name} · ${role.identity}`} onClose={closeNotebook} className="notebook-sheet"><div className="notebook-paper"><p className="handwritten">十二月八日，夜。</p><dl><dt>只有你知道的事</dt><dd>{role.secret}</dd><dt>这一夜，你必须面对</dt><dd>{role.task}</dd></dl><blockquote>{role.quote}</blockquote><p className="notebook-tip">你不是一个置身事外的侦探。你说的每一句话，都可能改变自己与朋友、家人之间的关系。</p><button className="primary-button" onClick={closeNotebook}>合上手记，走进印刷室<ArrowRight size={17} /></button></div></Sheet>}

    {overlay === 'map' && <Sheet title="校园里，还有哪些地方没查？" subtitle="切换地点不会丢失调查进度" onClose={() => setOverlay(null)} className="wide-sheet"><div className="map-grid">{scenes.map(item => { const unlocked = item.act <= act; const remaining = clues.filter(c => c.scene === item.id && c.act <= act && !found.includes(c.id)).length; return <button key={item.id} className={`map-card ${scene === item.id ? 'current' : ''}`} disabled={!unlocked} onClick={() => { setScene(item.id); setOverlay(null); playSound('step') }}><img src={sceneDetails[item.id].image} alt="" /><div><span>{unlocked ? (scene === item.id ? '当前位置' : `第${item.act}幕开放`) : `第${item.act}幕开放`}</span><h3>{item.name}</h3><p>{unlocked ? (remaining ? `${remaining} 处尚未调查` : '这里已经仔细查过') : '继续当前故事后解锁'}</p></div></button> })}</div></Sheet>}

    {overlay === 'people' && <Sheet title="你想找谁谈一谈？" subtitle="人物会在自己的活动地点等你" onClose={() => setOverlay(null)}><div className="people-list">{availableNpcs.map(person => { const location = scenes.find(s => s.id === npcLocations[person.id])!; const unlocked = location.act <= act; const talked = conversations.some(key => key.startsWith(`${act}:${person.id}:`)); return <button key={person.id} disabled={!unlocked} onClick={() => startConversation(person.id)}><span className="person-initial">{person.name.slice(0, 1)}</span><div><strong>{person.name}{talked && <Check size={14} />}</strong><small>{person.identity}</small><p>{unlocked ? `${location.name} · ${person.statement}` : `第${location.act}幕后才能找到`}</p></div><ChevronRight size={18} /></button> })}</div></Sheet>}

    {overlay === 'dialogue' && <Sheet title={npc.name} subtitle={`${npc.identity} · ${scenes.find(s => s.id === npcLocations[npc.id])?.name}`} onClose={() => setOverlay(null)} className="dialogue-sheet"><div className="dialogue-content"><aside className="person-card"><span className="person-initial large">{npc.name.slice(0, 1)}</span><p>{npc.summary}</p><blockquote>{npc.quote}</blockquote><small>深入交谈会推进本幕目标。出示相关证据，可能得到不同的回答。</small></aside><div className="chat-panel"><div className="chat-log" ref={chatLogRef}>{chat.map((message, index) => <div key={index} className={message.player ? 'chat-message player' : 'chat-message'}><span>{message.speaker}</span><p>{message.text}</p></div>)}</div>
      {presenting ? <div className="present-inline"><div><strong>出示哪一件证据？</strong><button className="text-button" onClick={() => setPresenting(false)}>返回提问</button></div><div className="present-list">{found.map(id => { const clue = clues.find(c => c.id === id)!; return <button key={id} onClick={() => present(id)}><b>{id}</b>{clue.title}<ArrowRight size={14} /></button> })}</div></div> : <><div className="question-list">{(npc.acts[act] ?? npc.acts[1]).map(item => <button key={item.q} onClick={() => ask(item.q, item.a)}>{item.q}</button>)}</div><div className="free-ask"><input value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') askFree() }} placeholder="用自己的话追问……" aria-label="自由追问" /><button onClick={askFree} disabled={!input.trim()}>询问</button><button className="present-button" onClick={() => setPresenting(true)} disabled={!found.length}><FileText size={15} />出示证据</button></div></>}
    </div></div></Sheet>}

    {overlay === 'evidence' && role && <Sheet title="随身手记" subtitle={`${role.name} · 已记录 ${found.length}/24 条线索`} onClose={() => setOverlay(null)} className="wide-sheet"><div className="evidence-summary"><section><span>我的秘密</span><p>{role.secret}</p></section><section><span>我的任务</span><p>{role.task}</p></section></div><div className="puzzle-shortcuts">{act >= 2 && <button onClick={() => openPuzzle('oil')}>油印拼版{done.includes('oil') && <Check size={14} />}</button>}{act >= 2 && <button onClick={() => openPuzzle('lock')}>密室还原{done.includes('lock') && <Check size={14} />}</button>}{act >= 2 && <button onClick={() => openPuzzle('list')}>名单流转{done.includes('list') && <Check size={14} />}</button>}{act >= 3 && <button onClick={() => openPuzzle('book')}>国文课本{done.includes('book') && <Check size={14} />}</button>}{act >= 3 && <button onClick={() => openPuzzle('time')}>行动窗口{done.includes('time') && <Check size={14} />}</button>}</div>
      <div className="cooperation-status"><section><span>周慎之 · {cooperation.zhou ? '完整证词已取得' : decisions.includes('zhou') ? '完整证词未形成' : `向${roleId === 'zhou' ? '陈行简' : '周慎之'}出示 B01 后作出处理`}</span><p>{cooperation.zhou ? '泄密与命案被分开记录，他愿意完整说明。' : '怎样处理他的秘密，会决定他是否愿意承担。'}</p></section><section><span>顾延年 · {cooperation.gu ? '目击证词已取得' : decisions.includes('gu') ? '目击证词未形成' : `向${roleId === 'gu' ? '林素秋' : '顾延年'}出示 C01 后提供保障`}</span><p>{cooperation.gu ? '证物分开保存，他只证明亲眼看见的部分。' : '他是否出面，取决于你怎样回应他的恐惧。'}</p></section></div>
      <div className="notebook-chains">{(['杀人链', '密室链', '动机链', '立场链', '人物线'] as const).map(chain => <section key={chain}><h3>{chain}<small>{clues.filter(c => c.chain === chain && found.includes(c.id)).length} 条</small></h3><div>{clues.filter(c => c.chain === chain && found.includes(c.id)).map(clue => <button key={clue.id} onClick={() => openClue(clue.id, 'evidence')}><b>{clue.id}</b><span>{clue.title}</span><ChevronRight size={15} /></button>)}{!clues.some(c => c.chain === chain && found.includes(c.id)) && <p>还没有相关记录。</p>}</div></section>)}</div>
    </Sheet>}

    {overlay === 'clue' && currentClue && <Sheet title={currentClue.title} subtitle={`${currentClue.id} · ${currentClue.chain} · ${scenes.find(s => s.id === currentClue.scene)?.name}`} onClose={closeClue} className="clue-sheet inspection-sheet"><div className="clue-discovery">{newDiscovery === currentClue.id && <div className="new-discovery-banner" role="status"><Check size={17} /><span><strong>新发现 · 已收入随身手记</strong><small>返回场景后，这个调查点会标记为可复查。</small></span></div>}<ClueInspection key={currentClue.id} clue={currentClue} /><p>{currentClue.text}</p><small>{newDiscovery === currentClue.id ? `新记录 ${currentClue.id} 已保存，可继续放大查验。` : '这条记录已经夹进你的随身手记。'}</small>{cluePuzzle(currentClue.id) && <button className="puzzle-link" onClick={() => openPuzzle(cluePuzzle(currentClue.id)!)}><PuzzleIcon size={18} /><span><strong>这件物证还需要进一步处理</strong><small>打开{puzzleNames[cluePuzzle(currentClue.id)!]}</small></span><ArrowRight size={17} /></button>}<button className="primary-button" onClick={closeClue}>记下，继续调查<ArrowRight size={16} /></button></div></Sheet>}

    {overlay === 'sound' && <Sheet title="声音与背景音乐" subtitle="点一首试听，最后停留的曲目就是你的选择" onClose={() => setOverlay(null)} className="sound-sheet"><div className="sound-panel"><button className="sound-master" onClick={toggleSound}><span className="sound-master-icon">{soundOn ? <Volume2 size={20} /> : <VolumeX size={20} />}</span><span><strong>{soundOn ? '声音已开启' : '声音已关闭'}</strong><small>背景音乐、环境音与操作音效</small></span><b>{soundOn ? '关闭' : '开启'}</b></button><div className="music-options"><h3>三种夜晚<small>每首约 60 秒，自动低音量循环</small></h3>{musicOptions.map(item => <button key={item.id} data-music={item.id} className={musicId === item.id ? 'selected' : ''} onClick={() => chooseMusic(item.id)}><span className="music-play">{musicId === item.id && soundOn ? <Volume2 size={18} /> : <Play size={17} />}</span><span className="music-copy"><strong>{item.title}</strong><small>{item.type}</small><span>{item.description}</span></span><b>{musicId === item.id ? (soundOn ? '正在播放' : '已选择') : '试听'}</b></button>)}</div><p className="sound-tip"><Headphones size={17} />场景里的耳机标记对应独立环境音；普通操作统一使用轻纸张音效。</p></div></Sheet>}

    {overlay === 'observation' && <Sheet title={sceneDetail.observationPoint.label} subtitle={`${currentScene.name} · 闭上眼，听清这个夜晚`} onClose={closeObservation}><div className="observation-copy listening-copy"><div className={`listening-visual ${listening ? 'active' : ''}`}><Headphones size={28} /><span><i /><i /><i /><i /></span></div><small className="listening-status">{listening ? '正在聆听 · 12 秒环境音' : '这一段已经听完，可以再听一遍'}</small><p>{sceneDetail.observation}</p><div className="listening-actions"><button className="text-button" onClick={observe}><RotateCcw size={15} />再听一遍</button><button className="text-button" onClick={closeObservation}>回到眼前<ArrowRight size={15} /></button></div></div></Sheet>}

    {overlay === 'puzzle' && <Sheet title={puzzleNames[activePuzzle]} subtitle="亲手处理物证，答案会留在你的手记里" onClose={() => setOverlay(null)} className="puzzle-sheet"><div className="puzzle-paper"><Puzzles key={activePuzzle} id={activePuzzle} done={done.includes(activePuzzle)} onComplete={completePuzzle} /></div>{done.includes(activePuzzle) && <button className="primary-button puzzle-return" onClick={() => setOverlay(null)}>回到场景<ArrowRight size={16} /></button>}</Sheet>}

    {overlay === 'reasoning' && <Sheet title={`第${act}幕 · 提交证明`} subtitle="判断与证据必须指向同一个结论" onClose={() => setOverlay(null)} className="puzzle-sheet"><Reasoning act={act} found={found} onComplete={completeReasoning} /></Sheet>}

    {overlay === 'confrontation' && <Sheet title="门内最后一次对质" subtitle="校长只回答当前陈述；每件证据都要用在真正的矛盾上" onClose={() => setOverlay(null)} className="puzzle-sheet"><Confrontation found={found} onComplete={completeConfrontation} /></Sheet>}

    {overlay === 'choice' && choiceKind && <Sheet title={choiceKind === 'zhou' ? '怎样处理周慎之的秘密' : '怎样回应顾延年的恐惧'} subtitle="这个决定会改变最终能够取得的证词" onClose={() => setOverlay('dialogue')} className="memory-sheet"><div className="consequence-choice"><p>{choiceKind === 'zhou' ? '抄件证明他泄露过部分信息，但不能因此把命案也推给他。你要怎样使用这个秘密？' : '他害怕公开目击后失去安身之处。只说“勇敢一点”并不能成为保障。你准备怎样做？'}</p><div>{(choiceKind === 'zhou' ? [
      { label: '把泄密与命案分开记录，先听完整经过', response: '周慎之愿意提交完整证词：名单由他交出，父亲的行为由证据说明。两件事都不再被沉默遮住。' },
      { label: '公开抄件与身份，让他先承受众人的怒气', response: '泄密责任与杀人嫌疑被混在了一起。周慎之不再愿意完整说明，最终证词没有形成。' },
    ] : [
      { label: '分开保存证物，共同署名，只证明亲眼所见', response: '顾延年接受这份保障，公开了 23:40 的目击证词。他只说亲眼看见的，不添一句。' },
      { label: '把他的名字放上头版，用公开压力逼他开口', response: '顾延年抽回了手。他仍然害怕，而这份害怕被用来逼他。公开目击证词没有形成。' },
    ]).map((choice, index) => <button key={choice.label} onClick={() => { const kind = choiceKind; setCooperation(old => ({ ...old, [kind]: index === 0 })); setDecisions(old => old.includes(kind) ? old : [...old, kind]); setChat(old => [...old, { speaker: npc.name, text: choice.response }]); setChoiceKind(null); setOverlay('dialogue'); playSound('choice') }}>{choice.label}</button>)}</div></div></Sheet>}

    {overlay === 'memory' && currentMemory && <Sheet title={currentMemory.title} subtitle={`第${currentMemory.act}幕 · 只有你能作出的选择`} onClose={() => setOverlay(null)} className="memory-sheet"><div className="memory-copy"><p>{currentMemory.text}</p><div className="memory-options">{currentMemory.choices.map((choice, index) => <button key={choice.label} className={memoryPicked === index ? 'selected' : ''} onClick={() => { setMemoryPicked(index); setMemorySelections(old => ({ ...old, [`${roleId}-${act}`]: index })); playSound('choice') }}><span>{String(index + 1).padStart(2, '0')}</span>{choice.label}</button>)}</div>{memoryPicked !== null && <div className="memory-response"><span>你在手记里写道</span><p>{currentMemory.choices[memoryPicked].response}</p></div>}<button className="primary-button" disabled={memoryPicked === null} onClick={continueAfterMemory}>{act < 3 ? `带着这段记忆，进入第${act + 1}幕` : '走向最终指认'}<ArrowRight size={17} /></button></div></Sheet>}

    {overlay === 'help' && <Sheet title="怎样调查" onClose={() => setOverlay(null)}><div className="help-copy"><p><Search size={17} /><span><strong>点画面，不点清单</strong><span>门闩、药包、课本等位置都可以直接调查。发光圆点表示尚未查看，勾选圆点表示可以复查。</span></span></p><p><MessageCircle size={17} /><span><strong>找人，也找他们说不出的话</strong><span>每幕有指定的关键证词。出示证据可能让人改口，也会开启影响合作的选择。</span></span></p><p><BookOpen size={17} /><span><strong>手记会自动保存</strong><span>场景、人物和手记都在屏幕下方。线索、交谈与关联谜题完成后，才能结束本幕。</span></span></p><p><Headphones size={17} /><span><strong>有些线索，要闭上眼睛听</strong><span>点击场景里的耳机标记，可以听窗外、走廊与长街的独立环境音。右上角可以选择三首背景音乐。</span></span></p><button className="primary-button" onClick={() => setOverlay(null)}>明白了，继续调查</button></div></Sheet>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function Sheet({ title, subtitle, onClose, className = '', children }: { title: string; subtitle?: string; onClose: () => void; className?: string; children: ReactNode }) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = dialogRef.current
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])') ?? [])
    ;(focusable()[0] ?? dialog)?.focus()
    const fn = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) { event.preventDefault(); dialog?.focus(); return }
      const first = items[0]; const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', fn)
    return () => { window.removeEventListener('keydown', fn); previous?.focus() }
  }, [])
  return <div className="sheet-backdrop" onClick={onClose}><section ref={dialogRef} tabIndex={-1} className={`sheet ${className}`} role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}><header><div><span>{subtitle}</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="关闭"><X size={19} /></button></header><div className="sheet-body">{children}</div></section></div>
}

export default App
