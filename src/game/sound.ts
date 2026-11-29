import type { SceneId } from './data'

export type MusicId = 'lamp' | 'ink' | 'dawn'
type SpecialMusicId = 'opening' | 'printNight' | 'letter' | 'latch' | 'ending' | 'unresolved'
type StingerId = 'enter' | 'close' | 'door'
type UiSound = 'paper' | 'clue' | 'step' | 'choice'

let enabled = true
let activeMusic: MusicId = 'lamp'
let music: HTMLAudioElement | null = null
let specialMusic: HTMLAudioElement | null = null
let environment: HTMLAudioElement | null = null
let environmentEnd: (() => void) | undefined
let uiTemplate: HTMLAudioElement | null = null
let lastUiSoundAt = 0
const stingers = new Set<HTMLAudioElement>()

const musicFiles: Record<MusicId, string> = {
  lamp: './audio/music-lamp.mp3',
  ink: './audio/music-ink.mp3',
  dawn: './audio/music-dawn.mp3',
}
const specialFiles: Record<SpecialMusicId, string> = {
  opening: './audio/music-opening.mp3',
  printNight: './audio/music-print-night.mp3',
  letter: './audio/music-letter.mp3',
  latch: './audio/music-latch.mp3',
  ending: './audio/music-ending.mp3',
  unresolved: './audio/sfx-unresolved.mp3',
}
const specialVolumes: Record<SpecialMusicId, number> = {
  opening: .22, printNight: .25, letter: .25, latch: .24, ending: .3, unresolved: .34,
}
const stingerFiles: Record<StingerId, string> = {
  enter: './audio/sfx-enter.mp3', close: './audio/sfx-close.mp3', door: './audio/sfx-door.mp3',
}
const environmentFiles: Record<SceneId, string> = {
  print: './audio/listen-print.mp3', clinic: './audio/listen-clinic.mp3',
  classroom: './audio/listen-classroom.mp3', office: './audio/listen-office.mp3',
  gate: './audio/listen-gate.wav', library: './audio/listen-library.mp3',
}

function stopStingers() {
  stingers.forEach(audio => audio.pause())
  stingers.clear()
}

function clearSpecialMusic() {
  specialMusic?.pause()
  specialMusic = null
}

export function setSoundEnabled(value: boolean) {
  enabled = value
  if (!enabled) {
    music?.pause()
    specialMusic?.pause()
    stopStingers()
    stopEnvironment()
  } else if (specialMusic) {
    void specialMusic.play().catch(() => undefined)
  } else if (music) {
    void music.play().catch(() => undefined)
  }
}

export function startMusic(id: MusicId = activeMusic) {
  const changed = !music || activeMusic !== id
  activeMusic = id
  clearSpecialMusic()
  if (!enabled) return
  if (changed) {
    music?.pause()
    music = new Audio(musicFiles[id])
    music.loop = true
    music.preload = 'auto'
    music.volume = .2
  }
  void music?.play().catch(() => undefined)
}

function startSpecialMusic(id: SpecialMusicId, resumeMain: boolean, loop = false) {
  if (!enabled) return
  clearSpecialMusic()
  music?.pause()
  const audio = new Audio(specialFiles[id])
  specialMusic = audio
  audio.loop = loop
  audio.preload = 'auto'
  audio.volume = specialVolumes[id]
  const finish = () => {
    if (specialMusic !== audio) return
    specialMusic = null
    if (resumeMain) startMusic(activeMusic)
  }
  audio.onended = finish
  audio.onerror = finish
  void audio.play().catch(finish)
}

export function startOpeningMusic() {
  startSpecialMusic('opening', false, true)
}

export function playSpecialMusic(id: 'printNight' | 'letter' | 'latch') {
  startSpecialMusic(id, true)
}

export function startEndingMusic(id: 'ending' | 'unresolved') {
  startSpecialMusic(id, false)
}

export function playStinger(id: StingerId) {
  if (!enabled) return
  const audio = new Audio(stingerFiles[id])
  audio.preload = 'auto'
  audio.volume = id === 'close' ? .62 : .48
  stingers.add(audio)
  const finish = () => { stingers.delete(audio) }
  audio.onended = finish
  audio.onerror = finish
  void audio.play().catch(finish)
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
  environment = new Audio(environmentFiles[scene])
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
