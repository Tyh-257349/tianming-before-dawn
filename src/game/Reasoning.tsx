import { useState } from 'react'
import { Check, FileSearch, Scale } from 'lucide-react'
import { clues } from './data'
import { evidenceReasoning } from './argumentation'

interface Props {
  act: number
  found: string[]
  onComplete: (act: number) => void
}

const configs = {
  1: {
    eyebrow: '第一幕 · 死亡',
    claim: '油灯事故后他仍意识清楚；真正致命伤在后脑。',
    question: '油灯翻倒能否解释陆静川的死亡？',
    answers: [
      { id: 'accident', text: '能。油灯引起了无法扑灭的连续燃烧。' },
      { id: 'alive', text: '不能。事故后他仍意识清楚，真正的致命伤在后脑。' },
      { id: 'medicine', text: '不能。止痛散先使他昏迷，随后油灯造成死亡。' },
    ],
    answer: 'alive',
    candidates: ['A01', 'A02', 'A06', 'A07', 'A04', 'A08'],
    valid: ['A01', 'A02', 'A06'],
    required: ['A01', 'A06'],
    gaps: {
      A01: { gap: '你还没有用伤情说明真正的死因。', direction: '比较不同部位的伤，寻找能够直接说明致命位置的记录。', concrete: '补入 A01《尸体初检记录》。' },
      A06: { gap: '你还没有解释他为什么能在事故后继续活动。', direction: '检查事故之后的义诊登记，重点看领取时间与意识状态。', concrete: '补入 A06《药包与纱布登记》。' },
    },
    success: '你证明了“事故后仍然活着”，也找到了真正死因。接下来要查的不再是意外，而是谁制造了这个夜晚。',
  },
  2: {
    eyebrow: '第二幕 · 名单',
    claim: '自治会因校方所述安全登记用途送交六页名册；陆静川随后登记领出，周鹤年后来把教职页送到门房。',
    question: '完整名册为什么进入校长室，21:40 谁交件、谁签收，22:50 的六页与一页又发生了什么变化？',
    answers: [
      { id: 'theft', text: '顾延年偷走六页原件，又把七人抄件塞进课本。' },
      { id: 'burned', text: '周慎之焚毁了六页原件，另外两份都是校长重抄的。' },
      { id: 'swap', text: '校方称用于外出登记、随行教师与紧急联络；21:40 陈行简交件、周鹤年签收；22:50 陆静川领出六页，教职页留存。' },
    ],
    answer: 'swap',
    candidates: ['B01', 'B02', 'B03', 'B08', 'B07', 'B04', 'A07'],
    valid: ['B01', 'B02', 'B03', 'B07', 'B08'],
    required: ['B01', 'B02', 'B03'],
    gaps: {
      B01: { gap: '你还没有区分更早的部分泄露与后来的完整名册领出。', direction: '寻找 12 月 8 日 21:00、人数只有七人的那份纸。', concrete: '补入 B01《七人抄件》。' },
      B02: { gap: '你还没有证明门房最终收到的是哪一份纸。', direction: '核对门房纸张的格式、内容、归档时间与送达时间。', concrete: '补入 B02《门房收件》。' },
      B03: { gap: '你还没有证明校方提出收取的理由、自治会交件原因，以及 22:50 谁经手、页数怎样变化。', direction: '在校长室寻找收件记录，核对收取通知、21:40 交件与签收、22:50 经手画押及六页、一页的变化。', concrete: '补入 B03《校长室纸张收件记录》。' },
    },
    success: '校长室通知称名册用于外出登记、随行教师安排与紧急联络；21:40，陈行简交来六页，周鹤年签收。陆静川于 22:50 登记领出原件，教职页留存校长室；22:52，周鹤年复核发现六页被领出，随后在 22:55 发出约见纸条。最后送到门房的只是教职页，并未证明已经转交巡警。自治会交件原因须结合通知与证词判断，教职页用途须结合随行登记和蜡纸判断。原件藏在哪里、周鹤年为什么非要追回名单，仍需继续寻找。',
  },
} as const

export default function Reasoning({ act, found, onComplete }: Props) {
  const config = configs[act as 1 | 2]
  const [answer, setAnswer] = useState('')
  const [evidence, setEvidence] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [missing, setMissing] = useState<string[]>([])
  const [helpLevel, setHelpLevel] = useState(0)
  const [success, setSuccess] = useState(false)
  if (!config) return null

  const available = config.candidates.filter(id => found.includes(id))
  const gaps = config.gaps as Record<string, { gap: string; direction: string; concrete: string }>
  const clearFeedback = () => { setMessage(''); setMissing([]); setHelpLevel(0) }
  const toggle = (id: string) => {
    clearFeedback()
    setEvidence(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id])
  }
  const submit = () => {
    setHelpLevel(0)
    if (!answer) { setMessage('先提交一个判断，再选择能支持它的证据。'); setMissing([]); return }
    if (answer !== config.answer) { setMessage('这个判断与现有记录不一致。回到原始记录，再检查它是否真能推出这个结论。'); setMissing([]); return }
    const invalid = evidence.filter(id => !(config.valid as readonly string[]).includes(id))
    if (invalid.length) {
      const exclusions = invalid.map(id => {
        const clue = clues.find(item => item.id === id)
        const reasoning = evidenceReasoning[id]
        return `${id}《${clue?.title ?? '所选材料'}》：${reasoning?.supports ?? '这份材料需要结合原始记录判断。'}${reasoning?.boundary ? `但${reasoning.boundary}` : '它没有说明本组待证明主张。'}`
      })
      setMessage(`需要排除：${exclusions.join(' ')}`)
      setMissing([])
      return
    }
    const absent = config.required.filter(id => !evidence.includes(id))
    if (absent.length) {
      setMissing(absent)
      setMessage(`证明还不完整：${gaps[absent[0]].gap}`)
      return
    }
    setMissing([])
    setSuccess(true)
  }
  const showHelp = () => {
    if (!missing.length) return
    const next = Math.min(helpLevel + 1, 2)
    setHelpLevel(next)
    setMessage(next === 1 ? gaps[missing[0]].direction : gaps[missing[0]].concrete)
  }

  return <div className="reasoning-wrap">
    <div className="reasoning-intro"><Scale size={24} /><div><span>{config.eyebrow}</span><h2>不是找齐纸页，而是证明一个结论。</h2></div></div>
    <p className="reasoning-claim"><span>待证明</span>{config.claim}</p>
    <fieldset className="reasoning-question"><legend>{config.question}</legend><div>{config.answers.map(item => <button type="button" key={item.id} className={answer === item.id ? 'selected' : ''} aria-pressed={answer === item.id} onClick={() => { setAnswer(item.id); clearFeedback() }}>{answer === item.id && <Check size={15} />}{item.text}</button>)}</div></fieldset>
    <section className="reasoning-evidence"><h3><FileSearch size={18} />选择支持这个判断的证据<small>无关证据会使证明失效</small></h3><div>{available.map(id => { const clue = clues.find(item => item.id === id)!; const reasoning = evidenceReasoning[id]; const selected = evidence.includes(id); return <button key={id} className={selected ? 'selected' : ''} aria-pressed={selected} onClick={() => toggle(id)}><b>{id}</b><span>{clue.title}<small>{clue.text}</small>{reasoning && <small className="evidence-argument">作用：{reasoning.supports}{reasoning.boundary && <span>边界：{reasoning.boundary}</span>}</small>}</span>{selected && <Check size={15} />}</button> })}</div></section>
    {message && <p className="form-message" role="alert">{message}</p>}
    {success ? <div className="reasoning-success"><Check size={20} /><p>{config.success}</p><button className="primary-button" onClick={() => onComplete(act)}>把结论写入手记</button></div> : <div className="reasoning-actions"><button className="text-button" disabled={!missing.length} onClick={showHelp}>{helpLevel >= 2 ? '已显示具体证据' : '进一步提示'}</button><button className="primary-button reasoning-submit" onClick={submit}>提交本幕判断</button></div>}
  </div>
}
