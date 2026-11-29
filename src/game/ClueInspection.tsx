import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeftRight, RotateCcw, ScanSearch, ZoomIn, ZoomOut } from 'lucide-react'
import type { Clue } from './data'
import { clueInspections } from './inspection'

const revisedImages: Record<string, string> = {
  A03: 'A03-revised',
  A06: 'A06-revised',
  B01: 'B01-revised',
}

export default function ClueInspection({ clue }: { clue: Clue }) {
  const inspection = clueInspections[clue.id]
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [face, setFace] = useState<'front' | 'back'>('front')
  const [activeDetail, setActiveDetail] = useState(0)
  const viewportRef = useRef<HTMLElement>(null)
  const dragRef = useRef<{ pointerId: number; x: number; y: number; offsetX: number; offsetY: number } | null>(null)
  const detail = inspection?.details[activeDetail]

  const boundedOffset = (next: { x: number; y: number }, nextScale = scale) => {
    const viewport = viewportRef.current
    if (!viewport) return next
    const maxX = (nextScale - 1) * viewport.clientWidth / 2
    const maxY = (nextScale - 1) * viewport.clientHeight / 2
    return { x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) }
  }
  const updateScale = (next: number) => {
    const bounded = Math.max(1, Math.min(3, next))
    setScale(bounded)
    setOffset(old => bounded === 1 ? { x: 0, y: 0 } : boundedOffset(old, bounded))
  }
  const reset = () => { setScale(1); setOffset({ x: 0, y: 0 }); setActiveDetail(0) }
  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if (scale === 1 || (event.target as Element).closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y }
  }
  const drag = (event: PointerEvent<HTMLElement>) => {
    const start = dragRef.current
    if (!start || start.pointerId !== event.pointerId) return
    setOffset(boundedOffset({ x: start.offsetX + event.clientX - start.x, y: start.offsetY + event.clientY - start.y }))
  }
  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }
  const handleKeys = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.target as Element).closest('button, input')) return
    if (event.key === '+' || event.key === '=') { event.preventDefault(); updateScale(scale + .5); return }
    if (event.key === '-') { event.preventDefault(); updateScale(scale - .5); return }
    if (event.key === 'Home') { event.preventDefault(); reset(); return }
    if (scale === 1) return
    const directions: Record<string, { x: number; y: number }> = {
      ArrowLeft: { x: 40, y: 0 }, ArrowRight: { x: -40, y: 0 },
      ArrowUp: { x: 0, y: 40 }, ArrowDown: { x: 0, y: -40 },
    }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    setOffset(old => boundedOffset({ x: old.x + direction.x, y: old.y + direction.y }))
  }

  if (!inspection) return null

  return <div className="clue-inspection">
    <div className="inspection-toolbar">
      <div className="inspection-zoom" aria-label="证物缩放控制">
        <button type="button" aria-label="缩小证物" disabled={face === 'back' || scale === 1} onClick={() => updateScale(scale - .5)}><ZoomOut size={17} /></button>
        <input aria-label="证物放大倍率" type="range" min="1" max="3" step="0.5" value={scale} disabled={face === 'back'} onChange={event => updateScale(Number(event.target.value))} />
        <button type="button" aria-label="放大证物" disabled={face === 'back' || scale === 3} onClick={() => updateScale(scale + .5)}><ZoomIn size={17} /></button>
        <output aria-live="polite">{Math.round(scale * 100)}%</output>
        <button type="button" aria-label="复位证物视图" onClick={reset}><RotateCcw size={16} /></button>
      </div>
      {inspection.back && <button type="button" className={`inspection-face ${face === 'back' ? 'selected' : ''}`} aria-pressed={face === 'back'} onClick={() => { setFace(face === 'front' ? 'back' : 'front'); setScale(1); setOffset({ x: 0, y: 0 }) }}><ArrowLeftRight size={16} />{face === 'front' ? '背面查验' : '返回正面'}</button>}
    </div>

    {face === 'front' ? <>
      <figure ref={viewportRef} tabIndex={0} aria-label={`${clue.title}查验图像；放大后可拖动，或用方向键移动`} style={{ aspectRatio: clue.id === 'C02' ? '1024 / 540' : '1024 / 704' }} className={`clue-closeup inspection-viewport ${scale > 1 ? 'is-zoomed' : ''}`} onKeyDown={handleKeys} onPointerDown={startDrag} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <div className="inspection-transform" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}>
          <img src={`./images/clues/${revisedImages[clue.id] ?? clue.id}.webp`} alt={`${clue.title}物证特写，可放大并点击细节标记`} draggable="false" />
          {inspection.details.map((item, index) => <button type="button" key={item.label} className={`inspection-point ${activeDetail === index ? 'selected' : ''}`} style={{ left: `${item.x}%`, top: `${item.y}%`, transform: `translate(-50%, -50%) scale(${1 / scale})` }} aria-label={`查验细节：${item.label}`} aria-pressed={activeDetail === index} onPointerDown={event => event.stopPropagation()} onClick={() => setActiveDetail(index)}><span>{index + 1}</span></button>)}
        </div>
        <figcaption><ScanSearch size={14} />正面查验 · 点击编号核对局部</figcaption>
      </figure>
      {detail && <section className="inspection-detail" aria-live="polite"><span>细节 {String(activeDetail + 1).padStart(2, '0')} · {detail.label}</span><p>{detail.text}</p><small>{scale > 1 ? '拖动图像，或聚焦图像后用方向键移动；Home 键复位。' : '可放大后拖动查看；细节编号会随图像一起移动。'}</small></section>}
    </> : <section className="inspection-back" aria-label={`${clue.title}背面查验抄录`}>
      <div className="inspection-back-record"><span>背面查验抄录 · {clue.id}</span><h3>{inspection.back?.title}</h3><p>{inspection.back?.text}</p><small>{inspection.back?.note}</small></div>
    </section>}
  </div>
}
