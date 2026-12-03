import {
  body,
  DT,
  EYE,
  HEIGHT,
  idleInput,
  move,
  spray,
  type Input,
} from './physics'
import { direction, rayBox, wallDistance, type Vec3 } from './world'
import { route } from './navigation'
import {
  chapters,
  enemyTypes,
  MAX_HEALTH,
  PLAYER_DAMAGE,
  REGEN_DELAY,
  REGEN_RATE,
  type EnemyKind,
} from './campaign'
import type { GameEvent, Phase, Player, Snapshot } from './protocol'

const callsigns = [
  'Pike', 'Voss', 'Reed', 'Tallow', 'Wren', 'Corley', 'Moss', 'Dunn',
  'Sable', 'Harker', 'Quill', 'Brunt', 'Lark', 'Cobb', 'Fenn', 'Orr',
  'Stagg', 'Marsh', 'Bell', 'Crane', 'Rusk', 'Dace', 'Nell', 'Gorse',
]

type Actor = {
  p: Player
  input: Input
  queue: Input[]
  lastSeq: number
  nextShot: number
  lastFire: number
  target: number
  stuck: number
  path: Vec3[]
  nextRoute: number
  spawned: number
  lastDamage: number
  kind?: EnemyKind
}

export class Game {
  actors = new Map<string, Actor>()
  events: GameEvent[] = []
  time = 0
  chapterIndex = 0
  phase: Phase = 'briefing'
  startedAt = 0

  constructor() {
    this.setPlayer('Rook')
  }

  get chapter() {
    return chapters[this.chapterIndex]
  }
  get total() {
    return this.chapter.enemies.length
  }
  get remaining() {
    let alive = 0
    for (const a of this.actors.values())
      if (a.p.bot && a.p.health > 0) alive++
    return alive
  }
  get elapsed() {
    return this.phase === 'briefing' ? 0 : Math.max(0, this.time - this.startedAt)
  }

  setPlayer(name: string) {
    const existing = this.actors.get('you')
    if (existing) {
      existing.p.name = name
      return existing.p
    }
    return this.create('you', name, false).p
  }

  private create(id: string, name: string, bot: boolean, kind?: EnemyKind) {
    const maxHealth = bot && kind ? enemyTypes[kind].health : MAX_HEALTH
    const actor: Actor = {
      p: {
        ...body(),
        id,
        name,
        yaw: 0,
        pitch: 0,
        health: maxHealth,
        maxHealth,
        kills: 0,
        deaths: 0,
        weapon: 'rifle',
        ammo: 30,
        stimms: 2,
        shots: 0,
        hits: 0,
        reloadUntil: 0,
        protectedUntil: 0,
        ack: 0,
        bot,
        shot: 0,
        kind,
      },
      input: idleInput(),
      queue: [],
      lastSeq: 0,
      nextShot: 0,
      lastFire: 0,
      target: Math.random() * 10,
      stuck: 0,
      path: [],
      nextRoute: 0,
      spawned: 0,
      lastDamage: -99,
      kind,
    }
    this.actors.set(id, actor)
    return actor
  }

  // A chapter always starts the same way: the player at the mouth of the level,
  // every hostile alive, full health and a fresh magazine.
  start(index: number) {
    const chapter = chapters[Math.max(0, Math.min(chapters.length - 1, index))]
    this.chapterIndex = chapters.indexOf(chapter)
    this.phase = 'playing'
    this.startedAt = this.time
    this.events = []
    for (const [id, actor] of [...this.actors])
      if (actor.p.bot) this.actors.delete(id)

    const you = this.actors.get('you')!
    Object.assign(you.p, body(chapter.start.x, 0, chapter.start.z), {
      yaw: chapter.start.yaw,
      pitch: 0,
      health: MAX_HEALTH,
      maxHealth: MAX_HEALTH,
      ammo: 30,
      stimms: 2,
      shots: 0,
      hits: 0,
      reloadUntil: 0,
      kills: 0,
      deaths: 0,
      weapon: 'rifle' as const,
      shot: 0,
      protectedUntil: this.time + 2,
    })
    you.lastDamage = -99
    you.spawned = this.time
    // Session input sequences restart at 1 for every chapter (and every retry),
    // so the actor must forget the last sequence it accepted.
    you.lastSeq = 0
    you.p.ack = 0
    you.queue = []
    you.input = { ...idleInput(), yaw: chapter.start.yaw }
    you.path = []
    you.nextShot = 0
    you.lastFire = 0
    you.stuck = 0

    chapter.enemies.forEach((kind, n) => {
      const spot = chapter.spawns[n] ?? chapter.spawns[chapter.spawns.length - 1]
      const stats = enemyTypes[kind]
      const actor = this.create(
        `${kind}-${n}`,
        kind === 'foreman' ? 'Hale' : callsigns[(n + this.chapterIndex * 3) % callsigns.length],
        true,
        kind,
      )
      Object.assign(actor.p, body(spot.x, 0, spot.z), {
        yaw: Math.atan2(
          -(chapter.start.x - spot.x),
          -(chapter.start.z - spot.z),
        ),
        health: stats.health,
        maxHealth: stats.health,
        ammo: 30,
        protectedUntil: 0,
        weapon: 'rifle' as const,
      })
      actor.spawned = this.time + stats.reaction
      actor.nextShot = this.time + stats.reaction
    })
  }

  retry() {
    this.start(this.chapterIndex)
  }

  advance() {
    if (this.phase === 'playing') return
    if (this.chapterIndex < chapters.length - 1) this.start(this.chapterIndex + 1)
  }

  // A limited tactical heal: two per chapter, 90 health, never above the cap.
  useStimpack(): 'used' | 'empty' | 'full' | 'blocked' {
    if (this.phase !== 'playing') return 'blocked'
    const you = this.actors.get('you')
    if (!you || you.p.health <= 0) return 'blocked'
    if (you.p.stimms <= 0) return 'empty'
    if (you.p.health >= MAX_HEALTH) return 'full'
    you.p.stimms--
    you.p.health = Math.min(MAX_HEALTH, you.p.health + 90)
    this.events.push({ type: 'heal', amount: 90 })
    return 'used'
  }

  enqueue(id: string, inputs: Input[]) {
    const actor = this.actors.get(id)
    if (!actor) return
    for (const input of inputs) {
      if (
        input.seq <= actor.lastSeq ||
        input.seq > actor.lastSeq + 512 ||
        actor.queue.length >= 12
      )
        continue
      actor.lastSeq = input.seq
      actor.queue.push(input)
    }
  }

  tick() {
    if (this.phase !== 'playing') return
    this.time += DT

    const you = this.actors.get('you')
    if (
      you &&
      you.p.health > 0 &&
      you.p.health < MAX_HEALTH &&
      this.time - you.lastDamage > REGEN_DELAY
    )
      you.p.health = Math.min(MAX_HEALTH, you.p.health + REGEN_RATE * DT)

    for (const actor of this.actors.values()) {
      const p = actor.p
      if (p.health <= 0) continue
      if (p.bot) this.bot(actor)
      else {
        const next = actor.queue.shift()
        if (next) {
          actor.input = next
          p.ack = next.seq
        } else
          actor.input = {
            ...actor.input,
            forward: 0,
            side: 0,
            jump: false,
            fire: false,
            reload: false,
          }
      }
      const input = actor.input
      p.yaw = input.yaw
      p.pitch = input.pitch
      p.weapon = input.weapon
      if (p.weapon === 'knife') p.reloadUntil = 0
      move(p, input)
      if (p.reloadUntil && this.time >= p.reloadUntil) {
        p.ammo = 30
        p.reloadUntil = 0
      }
      if (p.weapon === 'rifle' && input.reload && p.ammo < 30 && !p.reloadUntil)
        p.reloadUntil = this.time + 1.65
      if (this.time - actor.lastFire > 0.25) p.shot = 0
      if (input.fire && this.time >= actor.nextShot && !p.reloadUntil) {
        if (p.weapon === 'rifle' && p.ammo === 0) {
          p.reloadUntil = this.time + 1.65
          continue
        }
        this.fire(actor)
      }
    }

    const player = this.actors.get('you')
    if (player && player.p.health <= 0) {
      this.phase = 'dead'
      this.events.push({ type: 'phase', phase: 'dead' })
      return
    }
    if (this.remaining === 0) {
      this.phase =
        this.chapterIndex === chapters.length - 1 ? 'complete' : 'cleared'
      this.events.push({ type: 'phase', phase: this.phase })
    }
  }

  fire(actor: Actor) {
    const p = actor.p
    const stats = actor.kind ? enemyTypes[actor.kind] : undefined
    const knife = p.weapon === 'knife'
    const enraged =
      actor.kind === 'foreman' && p.health <= p.maxHealth * 0.4
    actor.nextShot =
      this.time +
      (stats ? stats.interval * (enraged ? 0.72 : 1) : knife ? 0.46 : 0.11)
    actor.lastFire = this.time
    p.protectedUntil = 0
    if (!knife) p.ammo--
    const recoil = spray(p.shot, actor.input.aim)
    const dir = direction(
      p.yaw + (knife ? 0 : recoil.yaw),
      p.pitch + (knife ? 0 : recoil.pitch),
    )
    p.shot++
    p.shots++
    const origin = { x: p.x, y: p.y + EYE, z: p.z }
    let distance = Math.min(knife ? 2.25 : 90, wallDistance(origin, dir))
    let victim: Actor | undefined
    let head = false

    for (const other of this.actors.values()) {
      const q = other.p
      if (q.id === p.id || q.health <= 0 || q.protectedUntil > this.time) continue
      const hit = rayBox(
        origin,
        dir,
        { x: q.x - 0.32, y: q.y, z: q.z - 0.32 },
        { x: q.x + 0.32, y: q.y + HEIGHT, z: q.z + 0.32 },
      )
      if (hit < distance) {
        distance = hit
        victim = other
        head = origin.y + dir.y * hit > q.y + 1.3
      }
    }

    const to = {
      x: origin.x + dir.x * distance,
      y: origin.y + dir.y * distance,
      z: origin.z + dir.z * distance,
    }
    this.events.push({
      type: 'shot',
      id: p.id,
      from: origin,
      to,
      weapon: p.weapon,
      hit: victim?.p.id,
      head,
    })

    if (!victim) return
    const v = victim.p
    p.hits++
    const damage = stats
      ? stats.damage * (enraged ? 1.2 : 1) * (head ? 1.4 : 1)
      : knife
        ? PLAYER_DAMAGE.knife
        : head
          ? PLAYER_DAMAGE.head
          : PLAYER_DAMAGE.rifle
    v.health = Math.max(0, v.health - Math.round(damage))
    victim.lastDamage = this.time
    if (v.health > 0) {
      // A headshot throws off the next shot instead of only adding damage.
      if (head && v.bot)
        victim.nextShot = Math.max(victim.nextShot, this.time + 0.45)
      return
    }

    p.kills++
    if (!v.bot) v.deaths++
    v.vx = v.vy = v.vz = 0
    this.events.push({
      type: 'kill',
      killer: p.id,
      victim: v.id,
      weapon: p.weapon,
      head,
    })
  }

  bot(actor: Actor) {
    const p = actor.p
    const kind = actor.kind!
    const stats = enemyTypes[kind]
    const input = idleInput()
    input.seq = ++actor.lastSeq
    input.yaw = p.yaw
    const player = this.actors.get('you')
    if (!player || player.p.health <= 0) {
      actor.input = input
      return
    }

    const dx = player.p.x - p.x
    const dz = player.p.z - p.z
    const distance = Math.hypot(dx, dz)
    const yawTo = Math.atan2(-dx, -dz)
    const turn = ((yawTo - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    const sight = direction(yawTo, 0)
    const clear =
      distance < 38 &&
      wallDistance({ x: p.x, y: p.y + EYE, z: p.z }, sight) > distance - 0.4

    if (clear) {
      input.yaw = p.yaw + Math.max(-0.09, Math.min(0.09, turn))
      const sway =
        Math.sin(this.time * 1.9 + actor.target * 1.7) * stats.accuracy
      input.yaw += sway
      input.pitch =
        Math.atan2(
          player.p.y + 1.1 - (p.y + EYE),
          Math.max(0.4, distance),
        ) +
        sway * 0.7
      input.fire =
        this.time > actor.spawned &&
        Math.abs(turn) < 0.16 &&
        Math.sin(this.time * 2.3 + actor.target) > -0.5
      input.forward = distance > 14 ? 1 : distance < 6 ? -1 : 0
      input.side =
        Math.sin(this.time * 0.9 + actor.target) > 0.2
          ? 1
          : Math.sin(this.time * 0.9 + actor.target) < -0.2
            ? -1
            : 0
    } else {
      if (this.time >= actor.nextRoute || !actor.path.length || actor.stuck > 1) {
        actor.path = route(p, player.p)
        actor.nextRoute = this.time + 1.2
        actor.stuck = 0
      }
      while (
        actor.path.length &&
        Math.hypot(actor.path[0].x - p.x, actor.path[0].z - p.z) < 0.5
      )
        actor.path.shift()
      const step = actor.path[0]
      input.yaw = step
        ? Math.atan2(-(step.x - p.x), -(step.z - p.z))
        : yawTo
      input.forward = 1
      input.pitch = 0
      input.fire =
        this.time > actor.spawned &&
        Math.abs(turn) < 0.3 &&
        Math.sin(this.time * 2.3 + actor.target) > 0.1
    }

    if (p.ammo === 0) input.reload = true
    if (Math.hypot(p.vx, p.vz) < 0.35) actor.stuck += DT
    else actor.stuck = 0
    actor.input = input
  }

  snapshot(): Snapshot {
    return {
      type: 'snapshot',
      time: this.time,
      chapter: this.chapterIndex,
      phase: this.phase,
      elapsed: this.elapsed,
      remaining: this.remaining,
      total: this.total,
      players: [...this.actors.values()].map((a) => ({ ...a.p })),
      events: this.events.splice(0),
    }
  }
}
