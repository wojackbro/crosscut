import type { Body, Weapon } from './physics'
import type { Vec3 } from './world'
import type { EnemyKind } from './campaign'

export type Phase = 'briefing' | 'playing' | 'cleared' | 'dead' | 'complete'

export type Player = Body & {
  id: string
  name: string
  yaw: number
  pitch: number
  health: number
  maxHealth: number
  kills: number
  deaths: number
  weapon: Weapon
  ammo: number
  stimms: number
  shots: number
  hits: number
  reloadUntil: number
  protectedUntil: number
  ack: number
  bot: boolean
  shot: number
  kind?: EnemyKind
}

export type GameEvent =
  | {
      type: 'shot'
      id: string
      from: Vec3
      to: Vec3
      weapon: Weapon
      hit?: string
      head?: boolean
    }
  | {
      type: 'kill'
      killer: string
      victim: string
      weapon: Weapon
      head: boolean
    }
  | { type: 'heal'; amount: number }
  | { type: 'phase'; phase: Phase }

export type Snapshot = {
  type: 'snapshot'
  time: number
  chapter: number
  phase: Phase
  elapsed: number
  remaining: number
  total: number
  players: Player[]
  events: GameEvent[]
}

export type Progress = {
  chapter: number
  completed: boolean
  kills: number
  deaths: number
}
