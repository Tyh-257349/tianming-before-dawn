import type { RoleId } from './data'
import { collectiveEpilogue, roleEpilogues } from './epilogues'

interface Props {
  currentRole?: RoleId
}

export default function RescueEpilogue({ currentRole }: Props) {
  return <section className="rescue-epilogue" aria-labelledby="rescue-epilogue-title">
    <header className="rescue-epilogue-header">
      <span>天明以后 · 六个人的后来</span>
      <h2 id="rescue-epilogue-title">他们各自向前</h2>
      <p>真相与名单都有了处置，六个人也把那一夜未完成的责任，带进了此后的岁月。</p>
    </header>
    <div className="rescue-role-list">
      {roleEpilogues.map(item => <article className={`rescue-role${currentRole === item.id ? ' is-current' : ''}`} key={item.id} aria-labelledby={`epilogue-${item.id}`}>
        <figure><img src={item.image} alt={item.alt} loading="lazy" decoding="async" /></figure>
        <div className="rescue-role-heading">
          <h3 id={`epilogue-${item.id}`}>{item.name}</h3>
          <span>{item.action}</span>
          {currentRole === item.id && <small>你扮演的角色</small>}
        </div>
        {item.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <blockquote>{item.theme}</blockquote>
      </article>)}
    </div>
    <section className="collective-finale" aria-labelledby="collective-finale-title">
      <figure><img src={collectiveEpilogue.image} alt={collectiveEpilogue.alt} loading="lazy" decoding="async" /></figure>
      <div className="collective-finale-copy">
        <span>同一个天明</span>
        <h2 id="collective-finale-title">六条路，一个方向</h2>
        {collectiveEpilogue.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <strong>{collectiveEpilogue.finalLine}</strong>
      </div>
    </section>
  </section>
}
