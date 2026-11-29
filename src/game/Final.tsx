import { useState } from 'react'
import { Check, FileCheck2, Scale, UserCheck, UserX } from 'lucide-react'
import { clues } from './data'
import { evidenceReasoning } from './argumentation'

export interface EndingResult {
  title: string
  subtitle: string
  text: string
  caseLevel: '完整证明' | '部分证明' | '证明断裂'
  namesLevel: '名单安全' | '信息泄露' | '仍然悬置'
  peopleLevel: '共同承担' | '有人沉默'
  caseDetail: string
  namesDetail: string
  peopleDetail: string
}

interface Props {
  found: string[]
  testimony: { zhou: boolean; gu: boolean }
  onFinish: (result: EndingResult, action: string) => void
}

const questions = [
  { key: 'death', label: '油灯事故与死亡是什么关系？', options: [['medicine', '止痛药先使他昏迷，随后发生火灾'], ['alive', '事故后他仍然清醒，真正致命伤在后脑'], ['accident', '油灯引起连续燃烧，直接造成死亡']], answer: 'alive' },
  { key: 'killer', label: '现有证据共同指向谁？', options: [['gu', '顾延年'], ['shen', '沈书宁'], ['zhou', '周鹤年']], answer: 'zhou' },
  { key: 'lock', label: '密室如何形成？', options: [['thread', '双股棉线穿过递纸窗，在门外牵引门闩'], ['key', '凶手只用私配钥匙锁门'], ['inside', '必须有人留在室内闩门']], answer: 'thread' },
  { key: 'stance', label: '陆静川领出原件并留下教职页的目的是什么？', options: [['betray', '主动把学生姓名交给校外人员'], ['neutral', '只为保留教职登记，与学生名册的去向无关'], ['protect', '让学生原件脱离校长控制并准备同行；教职页留校作随行与联络登记']], answer: 'protect' },
  { key: 'lists', label: '三份纸各自的来源与去向是什么？', options: [['wrong1', '三份都是周慎之抄写，且都已焚毁'], ['right', '七人抄件更早泄露；校方称用于安全登记，自治会据此送交六页；陆静川领出后藏入课本，教职页被送到门房'], ['wrong2', '六页原件被送到门房；教职页一直藏在课本']], answer: 'right' },
]

const proofs = [
  { key: 'death', title: '证明一 · 事故后仍然活着', claim: '油灯事故后陆静川仍然活着，真正致命伤在后脑。', candidates: ['A01', 'A02', 'A06', 'A07', 'A08'], valid: ['A01', 'A02', 'A06'], required: ['A01', 'A06'] },
  { key: 'killer', title: '证明二 · 约谈、藏匿与行动矛盾', claim: '周鹤年约见陆静川、藏匿击打物，并对夜间行动作出矛盾陈述。', candidates: ['B06', 'C01', 'C07', 'B04', 'A07', 'C04'], valid: ['B06', 'C01', 'C07', 'B04'], required: ['B06', 'C01', 'C07'], testimony: true },
  { key: 'lock', title: '证明三 · 密室机关与痕迹', claim: '无需钥匙或室内帮手，双股棉线可在门外形成密室。', candidates: ['A04', 'A05', 'C08', 'B05', 'A03', 'C06'], valid: ['A04', 'A05', 'C08', 'B05'], required: ['A04', 'A05', 'C08'] },
  { key: 'lists', title: '证明四 · 三份纸的流转', claim: '七人抄件更早泄露；校方以安全登记为由收取六页名册，自治会据此送交；陆静川登记领出后藏入课本，教职页留校作随行登记，后来送到门房。', candidates: ['B01', 'B02', 'C03', 'B08', 'B03', 'A08'], valid: ['B01', 'B02', 'C03', 'B08', 'B03'], required: ['B01', 'B02', 'B03', 'C03'] },
] as const

export default function Final({ found, testimony, onFinish }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [evidence, setEvidence] = useState<Record<string, string[]>>({})
  const [crime, setCrime] = useState('')
  const [names, setNames] = useState('')
  const [action, setAction] = useState('')
  const [message, setMessage] = useState('')
  const [reviewKey, setReviewKey] = useState('')
  const [helpLevel, setHelpLevel] = useState(0)
  const [acceptedIncomplete, setAcceptedIncomplete] = useState(false)

  const clearReview = () => {
    setMessage(''); setReviewKey(''); setHelpLevel(0); setAcceptedIncomplete(false)
  }
  const toggleEvidence = (key: string, id: string) => {
    clearReview()
    const current = evidence[key] ?? []
    setEvidence({ ...evidence, [key]: current.includes(id) ? current.filter(item => item !== id) : [...current, id] })
  }
  const proofValid = (proof: typeof proofs[number]) => {
    const selected = evidence[proof.key] ?? []
    return selected.length > 0
      && selected.every(id => (proof.valid as readonly string[]).includes(id))
      && proof.required.every(id => selected.includes(id))
      && (!('testimony' in proof) || testimony.gu)
  }
  const proofIssue = (proof: typeof proofs[number]) => {
    const selected = evidence[proof.key] ?? []
    return {
      invalid: selected.filter(id => !(proof.valid as readonly string[]).includes(id)),
      absent: proof.required.filter(id => !selected.includes(id)),
      testimonyMissing: 'testimony' in proof && !testimony.gu,
    }
  }
  const gapText = (proof: typeof proofs[number]) => {
    const issue = proofIssue(proof)
    if (issue.invalid.length) {
      const exclusions = issue.invalid.map(id => {
        const clue = clues.find(item => item.id === id)
        const reasoning = evidenceReasoning[id]
        return `${id}《${clue?.title ?? '所选材料'}》：${reasoning?.supports ?? '这份材料需要结合原始记录判断。'}${reasoning?.boundary ? `但${reasoning.boundary}` : '它没有说明本组待证明主张。'}`
      })
      return `${proof.title}需要排除误选。${exclusions.join(' ')}`
    }
    if (issue.absent.includes('B03')) return '名单流转还没有证明校方为何收取、自治会为何交件，以及 22:50 谁经手、页数怎样变化。'
    if (issue.absent.length) return `${proof.title}仍有必要的物证没有纳入。`
    if (issue.testimonyMissing) return '约谈、藏匿与行动矛盾还缺少顾延年实际提交的 23:40 目击证词；周慎之的名单证词不能替代它。'
    return `${proof.title}还没有形成完整证明。`
  }
  const showHelp = () => {
    const proof = proofs.find(item => item.key === reviewKey)
    if (!proof) return
    const next = Math.min(helpLevel + 1, 2)
    setHelpLevel(next)
    const issue = proofIssue(proof)
    if (next === 1) {
      const directions: Record<string, string> = {
        death: '核对真正致命的位置，以及事故之后他是否仍有清楚意识。',
        killer: '把约人草稿、藏匿的金属件和门房回执放在一起，并取得顾延年亲眼看见周鹤年离开的证词。',
        lock: '核对门闩纤维、递纸窗双道划痕和最后的痕迹比对。',
        lists: issue.absent.includes('B03') ? '回到校长室的纸张收件记录，核对收取说明、交件原因、经手画押与六页、一页的变化。' : '分别核对早期抄件、校长室交接、门房收件和课本中最后留下的纸。',
      }
      setMessage(directions[proof.key])
      return
    }
    const additions = issue.absent.map(id => {
      const clue = clues.find(item => item.id === id)
      return `补入 ${id}《${clue?.title ?? '相关记录'}》`
    })
    const removals = issue.invalid.map(id => `移除不能支持本组结论的 ${id}`)
    if (issue.testimonyMissing) additions.push('回到此前的人物选择，向顾延年出示 C01 并提供保障，取得他的 23:40 目击证词')
    setMessage([...additions, ...removals].join('；') || '重新检查这一组判断与证据是否指向同一个结论。')
  }

  const submit = () => {
    if (questions.some(q => !answers[q.key]) || !crime || !names || !action) {
      clearReview()
      setMessage('请完成五组判断、证据处置、名单处置和最后行动。')
      return
    }
    const allJudgments = questions.every(q => answers[q.key] === q.answer)
    const allProofs = proofs.every(proofValid)
    if (!allProofs && !acceptedIncomplete) {
      const incomplete = proofs.find(proof => !proofValid(proof))!
      setReviewKey(incomplete.key); setHelpLevel(0); setAcceptedIncomplete(true)
      setMessage(`提交前检查：${gapText(incomplete)}你可以补证，也可以明确接受这个缺口。`)
      return
    }
    const evidencePreserved = crime === 'triple' || crime === 'press'
    const coreCorrect = answers.death === 'alive' && answers.killer === 'zhou'
    const caseLevel = !coreCorrect ? '证明断裂' : allJudgments && allProofs && evidencePreserved ? '完整证明' : '部分证明'
    const namesLevel = ['public', 'return'].includes(names) ? '信息泄露' : names === 'hide' ? '仍然悬置' : '名单安全'
    const peopleLevel = testimony.zhou && testimony.gu ? '共同承担' : '有人沉默'
    const proofCount = proofs.filter(proofValid).length
    const caseDetail = caseLevel === '完整证明'
      ? '死因、凶手、机关与名单流转相互印证，罪证也被妥善保存。'
      : caseLevel === '证明断裂'
        ? answers.death !== 'alive'
          ? '死因判断与现场记录冲突，陆静川之死仍可能被解释成事故。'
          : '死因已经查明，但行凶者判断与现有证据冲突，完整杀人链未能成立。'
        : `四组证明中有 ${proofCount} 组完整；缺少的证词、物证或证据保存方式留下了漏洞。`
    const namesDetail = namesLevel === '名单安全'
      ? names === 'sealed' ? '先隐去学生姓名、联络方式和集合顺序，通知相关学生，再由多人共同封存原件。' : '先通知相关学生，再焚毁原件，只保留不含姓名的汇总。'
      : namesLevel === '信息泄露'
        ? names === 'public' ? '全文张贴让更多目光看见了姓名与联络方式。' : '原件重新回到校长室，学生信息再次失去保护。'
        : '课本暂时没有公开，但已泄露的人尚未得到提醒，风险仍然留着。'
    const peopleDetail = peopleLevel === '共同承担'
      ? '周慎之与顾延年都提交了各自能够证明的部分。'
      : `${!testimony.zhou ? '周慎之没有提交完整证词。' : ''}${!testimony.gu ? '顾延年没有公开目击证词。' : ''}`
    const title = caseLevel === '证明断裂' ? '门未推开' : namesLevel === '信息泄露' ? '纸上的名字' : caseLevel === '完整证明' && namesLevel === '名单安全' && peopleLevel === '共同承担' ? '长街既明' : '各自天明'
    const subtitle = caseLevel === '完整证明' ? '真相被证明了，但它带来的后果并不相同' : '有些结论得出了，有些证明仍留在门内'
    const text = title === '门未推开'
      ? '你们得出了一个暂时能够接受的说法，却没能让关键证据彼此咬合。清晨六点，校门照常打开，一些疑问被带出了校园，也一些名字再也没有回到教室。'
      : title === '纸上的名字'
        ? '你们接近了真相，却让学生信息再次暴露。纸可以撕掉，读过的人不会忘记。你们终于明白，真相并不等于把所有纸都摊开。'
        : title === '长街既明'
          ? action === 'stay'
            ? '沈书宁写完《天明以前》。报道里有周鹤年的罪证，也有每个人需要承担的部分，却没有写出任何学生姓名、联络方式或集合顺序。写好的报道抄件由同学分送，你留在门内看守罪证与原物。六点整，校门只开了一条缝，学生们陆续离开；你仍守在原地，等下一位来接管证据的人。'
            : '沈书宁写完《天明以前》。报道里有周鹤年的罪证，也有每个人需要承担的部分，却没有写出任何学生姓名、联络方式或集合顺序。六点整，校门只开了一条缝，刚好够一个人先侧身出去，再让后面的人慢慢跟上。'
          : '你们保住了能够保住的东西，却仍有一些证明和关系留在门内。真相与名单并不总要由同一群人承担；天亮以后，每个人还要面对自己没有说出口的部分。'
    onFinish({ title, subtitle, text, caseLevel, namesLevel, peopleLevel, caseDetail, namesDetail, peopleDetail }, action)
  }

  return <div className="final-wrap">
    <div className="final-intro"><Scale size={24} /><div><span>05:30 · 最终指认</span><h2>不是猜一个名字，而是证明这一夜。</h2><p>每组证据只支持一个具体结论。全部勾选不能替代推理，已经取得的证词也不能临时补选。</p></div></div>
    <div className="final-questions">
      {questions.map((q, index) => <fieldset key={q.key} className="question-block"><legend><span>{String(index + 1).padStart(2, '0')}</span>{q.label}</legend><div className="answer-options">{q.options.map(([value, label]) => <button type="button" key={value} className={answers[q.key] === value ? 'selected' : ''} onClick={() => setAnswers({ ...answers, [q.key]: value })}>{answers[q.key] === value && <Check size={14} />}{label}</button>)}</div></fieldset>)}
    </div>
    <div className="final-proofs">{proofs.map(proof => <section className="proof-group" key={proof.key}><h3><FileCheck2 size={18} />{proof.title}<small>已选 {(evidence[proof.key] ?? []).length} 项</small></h3><p className="proof-claim"><span>待证明</span>{proof.claim}</p>{'testimony' in proof && <p className="testimony-requirement">本组还需要顾延年实际提交的 23:40 目击证词；周慎之的名单证词不能替代它。</p>}<div>{proof.candidates.filter(id => found.includes(id)).map(id => { const clue = clues.find(item => item.id === id)!; const reasoning = evidenceReasoning[id]; const selected = (evidence[proof.key] ?? []).includes(id); return <button key={id} className={selected ? 'selected' : ''} aria-pressed={selected} onClick={() => toggleEvidence(proof.key, id)}><b>{id}</b><span className="proof-evidence-copy">{clue.title}{reasoning && <small className="evidence-argument">作用：{reasoning.supports}{reasoning.boundary && <span>边界：{reasoning.boundary}</span>}</small>}</span>{selected && <Check size={14} />}</button> })}</div></section>)}</div>
    <section className="testimony-earned"><h3>这一夜实际取得的证词</h3><div><span className={testimony.zhou ? 'earned' : ''}>{testimony.zhou ? <UserCheck size={18} /> : <UserX size={18} />}周慎之 · {testimony.zhou ? '完整证词已取得' : '尚未取得完整证词'}</span><span className={testimony.gu ? 'earned' : ''}>{testimony.gu ? <UserCheck size={18} /> : <UserX size={18} />}顾延年 · {testimony.gu ? '目击证词已取得' : '尚未公开目击证词'}</span></div><p>它们由此前你怎样处理秘密与恐惧决定，不能在最后临时勾选。</p></section>
    <section className="disposition"><h3>怎样处理这些东西？</h3>
      <label>周鹤年的罪证<select value={crime} onChange={e => setCrime(e.target.value)}><option value="">请选择</option><option value="headmaster">交给周鹤年内部处理</option><option value="triple">抄录三份分送，原物封存</option><option value="burn">全部焚毁</option><option value="press">只交给一家可靠报馆</option></select></label>
      <label>六页学生原件<select value={names} onChange={e => setNames(e.target.value)}><option value="">请选择</option><option value="public">全文张贴，证明老师清白</option><option value="sealed">隐去学生信息并通知，原件共同封存</option><option value="return">交还校长室</option><option value="hide">继续藏在课本里</option><option value="burnNames">通知后焚毁，只留匿名汇总</option></select></label>
    </section>
    <section className="last-action"><h3>校门打开以前</h3><p>出门与留下都不是怯懦。选择你要承担的事。</p><div><button className={action === 'walk' ? 'selected' : ''} onClick={() => setAction('walk')}>推门走向长街</button><button className={action === 'stay' ? 'selected' : ''} onClick={() => setAction('stay')}>留下看守证据</button></div></section>
    {message && <p className="form-message" role="alert">{message}</p>}
    <div className="reasoning-actions final-review-actions"><button className="text-button" disabled={!reviewKey} onClick={showHelp}>{helpLevel >= 2 ? '已显示具体证据' : '进一步提示'}</button><button className="primary-button final-submit" onClick={submit}>{acceptedIncomplete && !proofs.every(proofValid) ? '接受缺口并提交' : '提交这一夜的答案'}</button></div>
  </div>
}
