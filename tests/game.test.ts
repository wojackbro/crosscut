import { describe, expect, test } from 'bun:test'
import { body, idleInput, move, validInput } from '../src/shared/physics'
import { Game } from '../src/shared/game'
import { chapters, enemyTypes, MAX_HEALTH } from '../src/shared/campaign'
import { direction, wallDistance } from '../src/shared/world'
import { route } from '../src/shared/navigation'

const run = (
  p: ReturnType<typeof body>,
  input: ReturnType<typeof idleInput>,
  ticks: number,
) => {
  for (let n = 0; n < ticks; n++) move(p, input)
}

describe('movement', () => {
  test('gravity lands and standing remains stable', () => {
    const p = body(0, 5, 12)
    run(p, idleInput(), 180)
    expect(p.y).toBeCloseTo(0, 5)
    expect(p.grounded).toBe(true)
  })
  test('walls block movement at speed without tunneling', () => {
    const p = body(-22, 0, 12)
    const i = { ...idleInput(), side: -1, weapon: 'knife' as const }
    run(p, i, 600)
    expect(p.x).toBeGreaterThanOrEqual(-23.691)
    expect(p.x).toBeLessThan(-23)
  })
  test('jump lands, held jump chains and knife is faster', () => {
    const p = body(0, 0, 10)
    run(p, idleInput(), 2)
    run(p, { ...idleInput(), jump: true }, 20)
    expect(p.y).toBeGreaterThan(1)
    run(p, idleInput(), 100)
    expect(p.y).toBeCloseTo(0, 5)
    const rifle = body(0, 0, 10),
      knife = body(0, 0, 10)
    run(rifle, { ...idleInput(), side: 1 }, 35)
    run(knife, { ...idleInput(), side: 1, weapon: 'knife' }, 35)
    expect(knife.x).toBeGreaterThan(rifle.x)
    run(p, { ...idleInput(), jump: true }, 55)
    expect(p.y).toBeGreaterThan(0)
  })
  test('diagonal input cannot exceed cardinal ground speed', () => {
    const a = body(0, 0, 12),
      b = body(0, 0, 12)
    run(a, { ...idleInput(), forward: 1 }, 20)
    run(b, { ...idleInput(), forward: 1, side: 1 }, 20)
    expect(Math.hypot(b.vx, b.vz)).toBeCloseTo(Math.hypot(a.vx, a.vz), 4)
  })
  test('malformed and time-cheating inputs are rejected', () => {
    expect(validInput({ ...idleInput(), seq: 1 })).toBe(true)
    for (const patch of [
      { yaw: NaN },
      { forward: 3 },
      { pitch: Infinity },
      { seq: -1 },
      { jump: 1 },
      { weapon: 'rocket' },
    ])
      expect(validInput({ ...idleInput(), seq: 1, ...patch })).toBe(false)
  })
})

describe('campaign', () => {
  const start = (index = 0) => {
    const game = new Game()
    game.start(index)
    return game
  }

  test('a chapter starts at full health with every hostile alive', () => {
    const game = start()
    expect(game.phase).toBe('playing')
    expect(game.actors.get('you')!.p.health).toBe(MAX_HEALTH)
    expect(game.actors.get('you')!.p.maxHealth).toBe(MAX_HEALTH)
    expect(game.remaining).toBe(6)
    expect(game.total).toBe(6)
  })

  test('a body shot wounds instead of deleting an enemy', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), {
      yaw: 0,
      pitch: -0.14,
      protectedUntil: 0,
    })
    Object.assign(enemy.p, body(0, 0, 7), {
      health: enemyTypes.scav.health,
      protectedUntil: 0,
    })
    you.input = { ...idleInput(), pitch: -0.14 }
    game.fire(you)
    expect(enemy.p.health).toBe(enemyTypes.scav.health - 26)
    expect(enemy.p.health).toBeGreaterThan(0)
    expect(game.remaining).toBe(6)
  })

  test('no enemy comes back after it is down', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), { yaw: 0, pitch: 0, protectedUntil: 0 })
    Object.assign(enemy.p, body(0, 0, 7), {
      health: 26,
      protectedUntil: 0,
    })
    you.input = { ...idleInput(), pitch: 0 }
    game.fire(you)
    expect(enemy.p.health).toBe(0)
    expect(game.remaining).toBe(5)
    for (let n = 0; n < 120; n++) game.tick()
    expect(enemy.p.health).toBe(0)
    expect(game.remaining).toBe(5)
  })

  test('a chapter clears only when the last hostile is down', () => {
    const game = start()
    for (const actor of game.actors.values())
      if (actor.p.bot) actor.p.health = 0
    game.tick()
    expect(game.phase).toBe('cleared')
    expect(game.remaining).toBe(0)
  })

  test('a new chapter accepts input sequences starting from one again', () => {
    const game = start()
    const you = game.actors.get('you')!
    for (let n = 1; n <= 30; n++) {
      game.enqueue('you', [{ ...idleInput(), seq: n, forward: 1 }])
      game.tick()
    }
    expect(you.p.ack).toBe(30)
    for (const actor of game.actors.values())
      if (actor.p.bot) actor.p.health = 0
    game.tick()
    game.advance()
    game.enqueue('you', [{ ...idleInput(), seq: 1, forward: 1 }])
    game.tick()
    expect(you.p.ack).toBe(1)
  })

  test('clearing advances the story and restores the player', () => {
    const game = start()
    for (const actor of game.actors.values())
      if (actor.p.bot) actor.p.health = 0
    game.tick()
    game.advance()
    expect(game.chapterIndex).toBe(1)
    expect(game.phase).toBe('playing')
    expect(game.actors.get('you')!.p.health).toBe(MAX_HEALTH)
    expect(game.remaining).toBe(chapters[1].enemies.length)
  })

  test('going down ends the chapter and retry restores the enemies', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), { health: 1, protectedUntil: 0 })
    Object.assign(enemy.p, body(0, 0, 7), { yaw: Math.PI, pitch: 0 })
    enemy.input = { ...idleInput(), yaw: Math.PI }
    game.fire(enemy)
    expect(you.p.health).toBe(0)
    game.tick()
    expect(game.phase).toBe('dead')
    expect(you.p.deaths).toBe(1)
    game.retry()
    expect(game.phase).toBe('playing')
    expect(game.actors.get('you')!.p.health).toBe(MAX_HEALTH)
    expect(game.remaining).toBe(6)
  })

  test('health recovers slowly when the player is not being hit', () => {
    const game = start()
    const you = game.actors.get('you')!
    you.p.health = 100
    you.lastDamage = -99
    game.tick()
    expect(you.p.health).toBeGreaterThan(100)
    expect(you.p.health).toBeLessThan(MAX_HEALTH)
  })

  test('one hostile shot costs a small slice of the health pool', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), {
      health: MAX_HEALTH,
      protectedUntil: 0,
    })
    Object.assign(enemy.p, body(0, 0, 7), { yaw: Math.PI, pitch: 0 })
    enemy.input = { ...idleInput(), yaw: Math.PI }
    game.fire(enemy)
    const lost = MAX_HEALTH - you.p.health
    expect(lost).toBeGreaterThan(0)
    expect(lost).toBeLessThan(24)
  })

  test('walls absorb bullets in the campaign too', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(-1, 0, 6), { yaw: 0, pitch: 0, protectedUntil: 0 })
    Object.assign(enemy.p, body(-1, 0, -6), { health: 90 })
    you.input = { ...idleInput(), pitch: 0 }
    game.fire(you)
    expect(enemy.p.health).toBe(90)
    expect(wallDistance({ x: -1, y: 1.5, z: 6 }, direction(0, 0))).toBeLessThan(10)
  })

  test('the knife still has a short reach', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), {
      yaw: 0,
      pitch: 0,
      protectedUntil: 0,
      weapon: 'knife' as const,
    })
    Object.assign(enemy.p, body(0, 0, 7), { health: 90 })
    you.input = { ...idleInput(), pitch: 0, weapon: 'knife' as const }
    game.fire(you)
    expect(enemy.p.health).toBe(90)
    enemy.p.z = 10.5
    game.fire(you)
    expect(enemy.p.health).toBe(90 - 62)
  })

  test('fire rate and ammo are enforced through the input queue', () => {
    const game = start()
    const you = game.actors.get('you')!
    for (let n = 1; n <= 120; n++) {
      game.enqueue('you', [{ ...idleInput(), seq: n, fire: true }])
      game.tick()
    }
    expect(you.p.ammo).toBeGreaterThan(10)
    expect(you.p.ammo).toBeLessThan(18)
  })

  test('stimpacks heal a limited amount and refill next chapter', () => {
    const game = start()
    const you = game.actors.get('you')!
    you.p.health = 100
    expect(game.useStimpack()).toBe('used')
    expect(you.p.health).toBe(190)
    expect(you.p.stimms).toBe(1)
    expect(game.events.some((e) => e.type === 'heal')).toBe(true)
    expect(game.useStimpack()).toBe('used')
    expect(you.p.health).toBe(MAX_HEALTH)
    expect(you.p.stimms).toBe(0)
    expect(game.useStimpack()).toBe('empty')
    expect(start(1).useStimpack()).toBe('full')
    for (const actor of game.actors.values())
      if (actor.p.bot) actor.p.health = 0
    game.tick()
    game.advance()
    expect(game.actors.get('you')!.p.stimms).toBe(2)
  })

  test('a headshot delays the target when it survives', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), { yaw: 0, pitch: 0, protectedUntil: 0 })
    Object.assign(enemy.p, body(0, 0, 7), { health: 90, protectedUntil: 0 })
    enemy.nextShot = 0
    you.input = { ...idleInput(), pitch: 0 }
    game.fire(you)
    expect(enemy.p.health).toBe(46)
    expect(enemy.nextShot).toBeGreaterThan(game.time + 0.4)
  })

  test('the Foreman enrages below forty percent health', () => {
    const game = start(4)
    const boss = game.actors.get('foreman-0')!
    const you = game.actors.get('you')!
    Object.assign(you.p, body(0, 0, 12), {
      health: MAX_HEALTH,
      protectedUntil: 0,
    })
    Object.assign(boss.p, body(0, 0, 7), {
      yaw: Math.PI,
      pitch: -0.14,
      health: boss.p.maxHealth * 0.3,
    })
    boss.nextShot = 0
    boss.input = { ...idleInput(), yaw: Math.PI, pitch: -0.14 }
    const before = game.time
    game.fire(boss)
    const lost = MAX_HEALTH - you.p.health
    expect(lost).toBeGreaterThan(enemyTypes.foreman.damage)
    expect(boss.nextShot - before).toBeCloseTo(
      enemyTypes.foreman.interval * 0.72,
      5,
    )
  })

  test('shots and hits feed the chapter accuracy', () => {
    const game = start()
    const you = game.actors.get('you')!
    const enemy = game.actors.get('scav-0')!
    Object.assign(you.p, body(0, 0, 12), { yaw: 0, pitch: -0.14, protectedUntil: 0 })
    Object.assign(enemy.p, body(0, 0, 7), { health: 90, protectedUntil: 0 })
    you.input = { ...idleInput(), pitch: -0.14 }
    game.fire(you)
    expect(you.p.shots).toBe(1)
    expect(you.p.hits).toBe(1)
    you.p.yaw = Math.PI
    game.fire(you)
    expect(you.p.shots).toBe(2)
    expect(you.p.hits).toBe(1)
  })

  test('input flooding cannot speed up the simulation', () => {
    const game = start()
    const you = game.actors.get('you')!
    Object.assign(you.p, body(0, 0, 12))
    game.enqueue(
      'you',
      Array.from({ length: 100 }, (_, n) => ({
        ...idleInput(),
        seq: n + 1,
        side: 1,
      })),
    )
    game.tick()
    expect(you.p.ack).toBe(1)
    expect(you.queue.length).toBeLessThanOrEqual(11)
    expect(you.p.x).toBeLessThan(0.1)
  })
})

describe('chapters', () => {
  test('the campaign runs five chapters with escalating mixes', () => {
    expect(chapters).toHaveLength(5)
    expect(chapters.map((c) => c.enemies.length)).toEqual([6, 8, 10, 12, 7])
    expect(chapters[4].enemies.filter((k) => k === 'foreman')).toHaveLength(1)
    for (const chapter of chapters) {
      expect(chapter.story.length).toBeGreaterThan(0)
      expect(chapter.outro.length).toBeGreaterThan(0)
      expect(chapter.spawns.length).toBe(chapter.enemies.length)
      expect(chapter.title.length).toBeGreaterThan(0)
    }
  })

  test('story follow-ups carry recaps, journals and a boss callout', () => {
    for (const chapter of chapters.slice(1))
      expect((chapter.recap ?? '').length).toBeGreaterThan(10)
    for (const chapter of chapters) {
      expect(chapter.journal.title.length).toBeGreaterThan(0)
      expect(chapter.journal.body.length).toBeGreaterThan(30)
      expect(chapter.radio.length).toBeGreaterThanOrEqual(2)
    }
    expect(chapters[4].bossRadio?.length).toBeGreaterThan(10)
    expect(chapters[4].outro.length).toBeGreaterThanOrEqual(4)
  })

  test('the finale has a boss with a real health pool', () => {
    expect(enemyTypes.foreman.health).toBeGreaterThan(enemyTypes.marshal.health * 2)
    expect(enemyTypes.raider.health).toBeGreaterThan(enemyTypes.scav.health)
  })

  test('every hostile spawn can be reached from the chapter start', () => {
    for (const chapter of chapters)
      for (const spot of chapter.spawns)
        expect(
          route(
            { x: chapter.start.x, y: 0, z: chapter.start.z },
            { x: spot.x, y: 0, z: spot.z },
          ).length,
        ).toBeGreaterThan(0)
  })
})
