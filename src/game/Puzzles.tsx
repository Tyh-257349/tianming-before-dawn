import { useMemo, useState } from 'react'
import { Check, Lightbulb, RotateCcw } from 'lucide-react'
import { timelineEvents } from './data'

export type PuzzleId = 'oil' | 'list' | 'lock' | 'book' | 'time'

interface Props {
  id: PuzzleId
  done: boolean
  onComplete: (id: PuzzleId, clues?: string[]) => void
}

function Hint({ text }: { text: string }) {
  return <p className="puzzle-hint"><Lightbulb size={15} />{text}</p>
}

export default function Puzzles({ id, done, onComplete }: Props) {
  const [order, setOrder] = useState<number[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [hint, setHint] = useState(0)
  const [message, setMessage] = useState('')
  const [bookStep, setBookStep] = useState<string[]>([])
  const shuffledOil = useMemo(() => [3, 1, 5, 2, 6, 4], [])
  const shuffledTime = useMemo(() => [5, 0, 7, 3, 1, 6, 4, 2], [])

  const reset = () => { setOrder([]); setMessage(''); setBookStep([]) }
  const pickOrder = (n: number, target: number[]) => {
    if (order.includes(n)) return
    const next = [...order, n]
    setOrder(next)
    if (next.length === target.length) {
      if (next.every((value, index) => value === target[index])) onComplete(id, id === 'book' ? ['C03', 'C04'] : undefined)
      else { setMessage(id === 'oil' ? '文字、撕口或墨线仍有接不上的位置。纸片已经复位，可以再试一次。' : '顺序还无法与证词吻合。卡片已经复位，可以再试一次。'); setTimeout(reset, 650) }
    }
  }

  if (done) {
    const doneText: Record<PuzzleId, string> = {
      oil: '六块蜡纸按撕口与墨线拼合：“同学们。明日我先出校门，学生随后。随行教员登记留校。若有人索取学生名册，不得交出学生姓名、联络方式和集合顺序。”',
      list: '周慎之为了替朋友斡旋，在 21:00 交出七人抄件，造成部分信息提前泄露。校长室通知称完整名册用于次日外出登记、随行教师安排与紧急联络；21:40，陈行简交来六页，周鹤年签收。陆静川在 22:50 登记领出六页原件，教职页留存校长室；22:52，周鹤年复核发现六页被领出，并在 22:55 约见陆静川。23:50，送到门房的只是教职页，并未证明已经转交巡警。结合收取通知、随行登记、蜡纸留言与之后的藏匿位置，才能确认自治会交件的原因和陆静川的保护意图。原件后来被藏在哪里、周鹤年的完整交换计划是什么，仍要继续查。',
      lock: '双股棉线套住门闩柄，两头同向穿过递纸窗。门外斜向牵引入扣，再抽回棉线。',
      book: '封面夹层已经打开，六页原件与陆静川的信都在里面。',
      time: '与命案背景及行动窗口相关的八段事件已经排好。它限定了行动窗口，但没有代替凶手证据链；21:40 与 22:52 的名册节点仍由名单流转记录。',
    }
    return <div className="puzzle-done"><Check size={22} /><div><strong>谜题已完成</strong><p>{doneText[id]}</p></div></div>
  }

  if (id === 'oil') {
    const fragments = [
      { text: '同学们', ink: 'M0 18 C25 4 55 32 100 20' },
      { text: '明日我先', ink: 'M0 20 C30 8 60 8 100 30' },
      { text: '出校门，', ink: 'M0 30 C25 45 70 10 100 16' },
      { text: '学生随后。', ink: 'M0 16 C30 2 65 38 100 24' },
      { text: '随行教员登记留校。', ink: 'M0 24 C25 36 65 4 100 12' },
      { text: '若有人索取学生名册，不得交出学生姓名、联络方式和集合顺序。', ink: 'M0 12 C35 0 70 26 100 18' },
    ]
    return <div>
      <div className="puzzle-heading"><span>网页谜题 · 油印拼版</span><h2>让断裂的文字与印迹重新连起来</h2><p>从第一块依次点选。相邻纸片不仅语义相连，撕口要互补，底部墨线的高度与走势也要接上。</p></div>
      <div className="oil-assembly" aria-label="当前拼合顺序">
        {order.length ? order.map((n, index) => <span key={n}><small>{index + 1}</small>{fragments[n - 1].text}</span>) : <p>尚未拼合。先找出能够作为全文起首的纸片。</p>}
      </div>
      <div className="paper-pieces six oil-pieces">
        {shuffledOil.map(n => <button key={n} disabled={order.includes(n)} className={`oil-piece oil-piece-${n} ${order.includes(n) ? 'picked' : ''}`} onClick={() => pickOrder(n, [1, 2, 3, 4, 5, 6])} aria-label={`${fragments[n - 1].text}，观察撕口与底部墨线`}>
          <small>{order.includes(n) ? '已接入' : '未拼合'}</small><span className="oil-fragment-text">{fragments[n - 1].text}</span>
          <svg className="oil-ink-line" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d={fragments[n - 1].ink} vectorEffect="non-scaling-stroke" /></svg>
        </button>)}
      </div>
      <div className="puzzle-actions"><button className="text-button" onClick={() => setHint(hint + 1)}><Lightbulb size={15} />提示</button><button className="text-button" onClick={reset}><RotateCcw size={15} />重排</button></div>
      {hint === 1 && <Hint text="先不看文字：比较每块纸右侧缺口与另一块左侧凸起，再核对墨线是否在相同高度相接。" />}
      {hint >= 2 && <Hint text="全文先是一句题辞，再写出门的先后，最后交代教职登记留校，以及有人索取学生名册时不得交出什么。依次寻找这三层意思。" />}
      {message && <p className="form-message">{message}</p>}
    </div>
  }

  if (id === 'list') {
    const questions = [
      { key: 'leak', time: '12 月 8 日 21:00 · 部分信息泄露', label: '周慎之为了替朋友斡旋，把什么交给了父亲？', purpose: '先确认周鹤年为什么提前知道部分学生姓名。这份纸只有七人，不是完整名册。', options: [['gu', '顾延年把六页原件交给门房'], ['zhouCopy', '只有七人姓名与两个联络时间的抄件'], ['lu', '陆静川公开的六页原件']], answer: 'zhouCopy' },
      { key: 'swap', time: '12 月 8 日 21:40—22:50 · 收件与领出', label: '完整名册为什么进入校长室？21:40 谁交件、谁签收？22:50 谁领出六页、留下哪页？', purpose: '把收取通知、21:40 收件栏和 22:50 领出栏分开读，再与随行登记及蜡纸留言相互印证。', options: [['burn', '周鹤年当场焚毁全部学生材料'], ['recopy', '沈书宁重新抄写了七人姓名'], ['luSwap', '校方称用于外出登记、随行教师与紧急联络；21:40 陈行简交件、周鹤年签收；22:50 陆静川领出六页，教职页留存']], answer: 'luSwap' },
      { key: 'gate', time: '12 月 8 日 23:50 · 教职页被送出', label: '门房最后收到哪一页？它是不是完整学生名册？', purpose: '确认送到门房的是原件还是教职页；送到门房不等于已经转交巡警。', options: [['faculty', '只有“随行教职员”的教职页，不是学生名册'], ['original', '完整的六页学生原件'], ['partial', '周慎之抄写的七人抄件']], answer: 'faculty' },
    ]
    return <div>
      <div className="puzzle-heading"><span>网页谜题 · 名单流转</span><h2>三类纸件，三段去向</h2><p>完整名册写着姓名、联络方式和集合顺序，一旦暴露，名单上的学生与清晨行动都会陷入危险。分别查明：部分信息怎样先泄露，校方为何收取、自治会为何交件，六页原件怎样离开校长室，门房最后收到了什么。</p></div>
      <p className="puzzle-source"><strong>先问人，再看纸</strong>第二幕向周慎之询问“你交给了父亲什么？”，或出示 B01。他会说明 21:00 交件的时间、内容与斡旋动机；完整名册的通知、交接和领出由 B03 记录，交件原因结合通知与陈行简的证词判断，门房收件则由 B02 证明。</p>
      <div className="list-puzzle flow-puzzle">
        {questions.map((q, index) => <section className="list-question flow-row" key={q.key}><header><span>{q.time}</span><b>第 {index + 1} 段</b></header><p>{q.label}</p><p className="flow-purpose">{q.purpose}</p><div>{q.options.map(([value, label]) => <button key={value} className={answers[q.key] === value ? 'selected' : ''} aria-pressed={answers[q.key] === value} onClick={() => { setAnswers({ ...answers, [q.key]: value }); setMessage('') }}>{label}</button>)}</div></section>)}
      </div>
      <div className="puzzle-actions"><button className="text-button" onClick={() => setHint(hint + 1)}><Lightbulb size={15} />提示</button><button className="primary-button small" onClick={() => {
        if (questions.every(q => answers[q.key] === q.answer)) onComplete('list')
        else setMessage('至少有一段去向与记录不符。核对 21:00 的七人抄件、B03 的收取通知与 21:40 收件、22:50 领出记录，以及 23:50 门房实际收到的教职页。')
      }}>还原三段去向</button></div>
      {hint > 0 && <Hint text="先把行为分开：周慎之在 21:00 交出部分抄件；校长室发出安全登记通知，陈行简在 21:40 交来六页、周鹤年签收；陆静川在 22:50 登记领出，教职页留存。自治会为何交件，要把通知用途与交件人证词连起来。门房后来收到的只是教职页。" />}
      {message && <p className="form-message">{message}</p>}
    </div>
  }

  if (id === 'lock') {
    const groups = [
      { key: 'loop', label: '套线位置', options: [['double', '双股套住门闩柄'], ['single', '单线缠死门闩柄'], ['frame', '把棉线系在门框上']] },
      { key: 'route', label: '穿线方向', options: [['opposite', '两线头分别穿向相反方向'], ['same', '两线头同向穿过递纸窗'], ['keyhole', '两线头穿过锁孔']] },
      { key: 'pull', label: '牵引方式', options: [['vertical', '垂直向上猛拉'], ['inside', '由室内的人推门'], ['diagonal', '门外斜向牵引，入扣后抽回']] },
    ]
    const result = answers.result ?? 'idle'
    const test = () => {
      const missing = groups.filter(group => !answers[group.key]).map(group => group.label)
      if (missing.length) { setAnswers({ ...answers, result: 'idle' }); setMessage(`还没有完成操作：请先选择${missing.join('、')}。`); return }
      if (answers.loop === 'frame') { setAnswers({ ...answers, result: 'frame' }); setMessage('棉线系在门框上，牵引时门闩没有移动。'); return }
      if (answers.route !== 'same') { setAnswers({ ...answers, result: 'route' }); setMessage('两个线头受力不一致，门闩偏向后无法进入扣座。'); return }
      if (answers.pull !== 'diagonal') { setAnswers({ ...answers, result: 'pull' }); setMessage('牵引方向不对，门闩只在原处颤动，也没有留下斜向摩擦。'); return }
      if (answers.loop === 'single') { setAnswers({ ...answers, result: 'single' }); setMessage('门闩可以入扣，但单线缠死后仍留在室内，无法解释现场只有少量纤维。'); return }
      setAnswers({ ...answers, result: 'success' }); setMessage('门闩斜向入扣；两根线头同时抽回，只留下凹槽里的少量纤维。')
      window.setTimeout(() => onComplete('lock'), 1000)
    }
    const observation = result === 'success' ? '入扣成功，棉线正在抽回' : result === 'single' ? '门闩已入扣，但棉线残留' : ['route', 'pull', 'frame'].includes(result) ? '门闩未能正确入扣' : '选择操作后验证门闩与棉线'
    return <div>
      <div className="puzzle-heading"><span>网页谜题 · 密室还原</span><h2>让每一处痕迹都能被解释</h2><p>分别选择套线、穿线与牵引方式。验证后，门闩和棉线会按你的实际操作变化。</p></div>
      <div className={`lock-diagram loop-${answers.loop ?? 'none'} route-${answers.route ?? 'none'} result-${result}`} aria-label={`门闩与棉线验证：${observation}`}><div className="paper-window">递纸窗</div><div className="bolt-seat">扣座</div><div className="bolt-line"><div className="bolt-handle" /></div><div className="thread-demo"><i /><i /></div><span className="lock-observation">{observation}</span></div>
      <div className="lock-controls">{groups.map(group => <fieldset key={group.key}><legend>{group.label}</legend>{group.options.map(([value, label]) => <button type="button" key={value} className={answers[group.key] === value ? 'selected' : ''} disabled={result === 'success'} onClick={() => { const next = { ...answers, [group.key]: value }; delete next.result; setAnswers(next); setMessage('') }}>{label}</button>)}</fieldset>)}</div>
      <div className="puzzle-actions"><button className="text-button" onClick={() => setHint(hint + 1)}><Lightbulb size={15} />提示</button><button className="primary-button small" disabled={result === 'success'} onClick={test}>{result === 'success' ? '机关已还原' : '动手验证'}</button></div>
      {hint > 0 && <Hint text="双道平行划痕对应双股棉线；斜向摩擦来自牵引方向，不是钥匙。" />}
      {message && <p className="form-message" role="status">{message}</p>}
    </div>
  }

  if (id === 'book') {
    const labels: Record<string, string> = { cover: '检查封面内衬', spine: '沿折痕展开书脊', take: '取出夹层纸张' }
    const choose = (step: string) => {
      const target = ['cover', 'spine', 'take']
      if (step !== target[bookStep.length]) { setMessage('这里没有找到东西。换个部位，按已有磨损继续检查。'); setBookStep([]); return }
      const next = [...bookStep, step]
      setBookStep(next)
      if (next.length === 3) onComplete('book', ['C02', 'C03', 'C04'])
    }
    return <div>
      <div className="puzzle-heading"><span>网页谜题 · 国文课本</span><h2>清和翻过书页，却没有检查封皮</h2><p>观察课本磨损，依次检查三个部位。不需要猜密码。</p></div>
      <div className="book-object"><div className="book-spine" /><div className="book-cover"><span>国文</span><small>第三册</small></div></div>
      <div className="book-actions">{Object.entries(labels).map(([key, label]) => <button key={key} className={bookStep.includes(key) ? 'selected' : ''} onClick={() => choose(key)}>{label}</button>)}</div>
      <div className="puzzle-actions"><button className="text-button" onClick={() => setHint(hint + 1)}><Lightbulb size={15} />提示</button><button className="text-button" onClick={reset}><RotateCcw size={15} />重新检查</button></div>
      {hint > 0 && <Hint text="封面内衬略厚，书脊有反复折压的痕迹。先看封面，再展开书脊。" />}
      {message && <p className="form-message">{message}</p>}
    </div>
  }

  return <div>
    <div className="puzzle-heading"><span>网页谜题 · 命案行动窗口</span><h2>排列与命案背景及行动窗口相关的八段事件</h2><p>这里依次还原七人抄件、油灯事故、包扎、领出原件、送信、目击、门房送件和发现遗体，不预先写出凶手与遇害时刻。21:40 的完整名册交接与 22:52 的复核发现已在名单流转中还原，不在本题重复排列。</p></div>
    <div className="timeline-puzzle">{shuffledTime.map(n => <button key={n} className={order.includes(n) ? 'picked' : ''} onClick={() => pickOrder(n, [0, 1, 2, 3, 4, 5, 6, 7])}><small>{order.includes(n) ? `第 ${order.indexOf(n) + 1} 段` : '待放置'}</small>{timelineEvents[n]}</button>)}</div>
    <div className="puzzle-actions"><button className="text-button" onClick={() => setHint(hint + 1)}><Lightbulb size={15} />提示</button><button className="text-button" onClick={reset}><RotateCcw size={15} />重排</button></div>
    {hint > 0 && <Hint text="七人抄件早于油灯事故；包扎在陆静川登记领出原件之前；送信之后才是目击与门房收件。" />}
    {message && <p className="form-message">{message}</p>}
  </div>
}
