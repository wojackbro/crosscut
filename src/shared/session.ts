import { chapters } from './campaign'
import { Game } from './game'
import type { Input } from './physics'
import type { Progress } from './protocol'

export type Storage = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const progressKey = 'crosscut-campaign-v1'

export const emptyProgress = (): Progress => ({
  chapter: 0,
  completed: false,
  kills: 0,
  deaths: 0,
})

export function readProgress(storage: Storage): Progress {
  try {
    const value = JSON.parse(storage.getItem(progressKey) ?? '{}')
    const progress = emptyProgress()
    if (Number.isSafeInteger(value.chapter))
      progress.chapter = Math.max(
        0,
        Math.min(chapters.length - 1, value.chapter),
      )
    if (typeof value.completed === 'boolean') progress.completed = value.completed
    for (const key of ['kills', 'deaths'] as const)
      if (Number.isSafeInteger(value[key]) && value[key] >= 0)
        progress[key] = value[key]
    return progress
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(storage: Storage, progress: Progress) {
  storage.setItem(progressKey, JSON.stringify(progress))
}

export class SoloSession {
  game = new Game()
  paused = true
  private sequence = 0

  constructor(name: string, _storage?: Storage) {
    this.game.setPlayer(name)
  }

  start(chapter: number) {
    this.game.start(chapter)
    this.sequence = 0
    this.paused = false
  }

  step(input: Input) {
    if (this.paused) return
    this.game.enqueue('you', [{ ...input, seq: ++this.sequence }])
    this.game.tick()
    return this.game.snapshot()
  }

  pause() {
    this.paused = true
  }

  resume() {
    this.paused = false
  }
}
