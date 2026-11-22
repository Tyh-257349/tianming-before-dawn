import type { SceneId } from './data'

export type MusicId = 'lamp' | 'ink' | 'dawn'
type UiSound = 'paper' | 'clue' | 'step' | 'choice'

let enabled = true
let activeMusic: MusicId = 'lamp'
let music: HTMLAudioElement | null = null
let environment: HTMLAudioElement | null = null
let environmentEnd: (() => void) | undefined
let uiTemplate: HTMLAudioElement | null = null
let lastUiSoundAt = 0

export function setSoundEnabled(value: boolean) {
  enabled = value
  if (!enabled) {
    music?.pause()
    stopEnvironment()
  } else if (music) {
    void music.play().catch(() => undefined)
  }
}

export function startMusic(id: MusicId = activeMusic) {
  if (!enabled) return
  if (!music || activeMusic !== id) {
    music?.pause()
    activeMusic = id
    music = new Audio(`./audio/bgm-${id}.wav`)
    music.loop = true
    music.preload = 'auto'
    music.volume = .2
  }
  void music.play().catch(() => undefined)
}

export function playSound(kind: UiSound) {
  if (!enabled) return
  const now = performance.now()
  if (now - lastUiSoundAt < 45) return
  lastUiSoundAt = now
  try {
    uiTemplate ??= new Audio('./audio/ui-tap.wav')
    const sound = uiTemplate.cloneNode(true) as HTMLAudioElement
    sound.volume = kind === 'clue' ? .42 : kind === 'choice' ? .34 : .27
    void sound.play().catch(() => undefined)
  } catch {
    // Audio never blocks an investigation action.
  }
}

export function playEnvironment(scene: SceneId, onEnd?: () => void) {
  if (!enabled) return false
  stopEnvironment()
  environmentEnd = onEnd
  environment = new Audio(`./audio/listen-${scene}.wav`)
  environment.preload = 'auto'
  environment.volume = .72
  environment.onended = () => {
    environment = null
    environmentEnd?.()
    environmentEnd = undefined
  }
  environment.onerror = () => stopEnvironment()
  void environment.play().catch(() => stopEnvironment())
  return true
}

export function stopEnvironment() {
  environment?.pause()
  environment = null
  environmentEnd?.()
  environmentEnd = undefined
}
