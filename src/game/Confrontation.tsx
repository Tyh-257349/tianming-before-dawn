import { useState } from 'react'
import { ArrowRight, Check, MessageSquareWarning } from 'lucide-react'
import { clues } from './data'

interface Props { found: string[]; onComplete: () => void }

const rounds = [
  {
    statement: '“我整夜没有离开校长室。门房若说什么，那是他记错了。”',
    candidates: ['C07', 'A07', 'B01', 'A02', 'B08'],
    valid: ['C07'],
    rebuttal: '周鹤年沉默片刻：“我去过门房，只是送一份普通材料。除此之外，我没有离开。”',
    note: '回执击破了他的不在场陈述，但仅能证明他去过门房。',
  },
  {
    statement: '“我没有约陆老师见面。你们手里的纸条，与学生之间的玩笑没有区别。”',
    candidates: ['B06', 'A08', 'B05', 'C02', 'A06'],
    valid: ['B06'],
    rebuttal: '他看向草稿：“是我写的。我只是想谈学生安全。他离开印刷室方向时，还活着。”',
    note: '草稿与沈书宁的送信证词相互印证，证明他创造了最后一段独处时间。',
  },
  {
    statement: '“名单只是学校的普通登记材料。我怎么会为了几页纸伤人？”',
    candidates: ['C06', 'B03', 'C04', 'A04', 'A03'],
    valid: ['B03', 'C06'],
    rebuttal: '“学校要活下去，我别无选择。”他终于承认争夺名单，却仍把命案称作一场意外。',
    note: '账页与记事册证明动机，却仍不能单独证明行为人。凶器、机关、时间与目击证词必须合并使用。',
  },
]

export default function Confrontation({ found, onComplete }: Props) {
  const [round, setRound] = useState(0)
  const [selected, setSelected] = useState('')
  const [message, setMessage] = useState('')
  const [rebutted, setRebutted] = useState(false)
  const current = rounds[round]

  const submit = () => {
    if (!selected) { setMessage('先选择一件能直接反驳这句话的证据。'); return }
    if (!current.valid.includes(selected)) {
      setMessage('这件证据与这句陈述没有直接矛盾。它也许能证明别的事，但不能用来替当前结论凑数。')
      return
    }
    setRebutted(true); setMessage('')
  }
  const next = () => {
    if (round < rounds.length - 1) {
      setRound(round + 1); setSelected(''); setRebutted(false); setMessage('')
    } else onComplete()
  }

  return <div className="confrontation-wrap">
    <div className="confrontation-progress" aria-label={`对质进度 ${round + 1}/3`}><span>周鹤年 · 终幕对质</span><div>{rounds.map((_, index) => <i key={index} className={index <= round ? 'active' : ''} />)}</div><b>{round + 1}/3</b></div>
    <blockquote className="headmaster-statement"><MessageSquareWarning size={22} /><p>{current.statement}</p></blockquote>
    {!rebutted ? <>
      <h3>出示哪一件证据？</h3>
      <div className="confrontation-evidence">{current.candidates.filter(id => found.includes(id)).map(id => { const clue = clues.find(item => item.id === id)!; return <button key={id} className={selected === id ? 'selected' : ''} aria-pressed={selected === id} onClick={() => { setSelected(id); setMessage('') }}><b>{id}</b><span>{clue.title}</span>{selected === id && <Check size={15} />}</button> })}</div>
      {message && <p className="form-message" role="alert">{message}</p>}
      <button className="primary-button confrontation-submit" onClick={submit}>指出陈述中的矛盾</button>
    </> : <div className="rebuttal-result"><span>陈述被击破</span><p>{current.rebuttal}</p><small>{current.note}</small><button className="primary-button" onClick={next}>{round < rounds.length - 1 ? '追问下一段陈述' : '记下三次改口'}<ArrowRight size={16} /></button></div>}
  </div>
}
