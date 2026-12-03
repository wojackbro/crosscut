import { expect, test } from 'bun:test'
import {
  SoloSession,
  readProgress,
  saveProgress,
} from '../src/shared/session'
import { body, idleInput } from '../src/shared/physics'
import { route } from '../src/shared/navigation'
import { spawns } from '../src/shared/world'
import { chapters, MAX_HEALTH } from '../src/shared/campaign'

const memory = () => {
  const values = new Map<string, string>()
  return {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v)
    },
  }
}

test('pause freezes the simulation and stepping resumes it', () => {
  const session = new SoloSession('Rook', memory())
  session.start(0)
  const before = session.game.time
  session.pause()
  for (let i = 0; i < 600; i++) session.step(idleInput())
  expect(session.game.time).toBe(before)
  session.resume()
  session.step(idleInput())
  expect(session.game.time).toBeGreaterThan(before)
  session.pause()
  const paused = session.game.snapshot()
  for (let i = 0; i < 300; i++) session.step(idleInput())
  expect(session.game.snapshot()).toEqual(paused)
})

test('progress starts empty and survives a save', () => {
  const store = memory()
  expect(readProgress(store)).toEqual({
    chapter: 0,
    completed: false,
    kills: 0,
    deaths: 0,
  })
  saveProgress(store, { chapter: 3, completed: false, kills: 21, deaths: 2 })
  expect(readProgress(store)).toEqual({
    chapter: 3,
    completed: false,
    kills: 21,
    deaths: 2,
  })
  store.setItem('crosscut-campaign-v1', '{not json')
  expect(readProgress(store)).toEqual({
    chapter: 0,
    completed: false,
    kills: 0,
    deaths: 0,
  })
})

test('chapter numbers are clamped to the campaign', () => {
  const store = memory()
  saveProgress(store, { chapter: 99, completed: true, kills: 40, deaths: 3 })
  expect(readProgress(store).chapter).toBe(chapters.length - 1)
  expect(readProgress(store).completed).toBe(true)
})

test('clearing a chapter is a stable result for the menu', () => {
  const store = memory()
  const session = new SoloSession('Rook', store)
  session.start(0)
  for (const actor of session.game.actors.values())
    if (actor.p.bot) actor.p.health = 0
  session.step(idleInput())
  expect(session.game.phase).toBe('cleared')
  const you = session.game.actors.get('you')!.p
  saveProgress(store, {
    chapter: session.game.chapterIndex + 1,
    completed: false,
    kills: you.kills,
    deaths: you.deaths,
  })
  expect(readProgress(store).chapter).toBe(1)
})

test('the player can move and shoot in the chapter after the first', () => {
  const session = new SoloSession('Rook', memory())
  session.start(0)
  for (let i = 0; i < 90; i++)
    session.step({ ...idleInput(), forward: 1, fire: true })
  for (const actor of session.game.actors.values())
    if (actor.p.bot) actor.p.health = 0
  session.step(idleInput())
  expect(session.game.phase).toBe('cleared')
  session.start(1)
  const you = session.game.actors.get('you')!
  const before = { x: you.p.x, z: you.p.z, ammo: you.p.ammo }
  for (let i = 0; i < 90; i++)
    session.step({ ...idleInput(), forward: 1, fire: true })
  expect(you.p.ack).toBeGreaterThan(0)
  expect(Math.hypot(you.p.x - before.x, you.p.z - before.z)).toBeGreaterThan(1)
  expect(you.p.ammo).toBeLessThan(before.ammo)
})

test('retrying a chapter does not freeze the player', () => {
  const session = new SoloSession('Rook', memory())
  session.start(0)
  for (let i = 0; i < 60; i++)
    session.step({ ...idleInput(), forward: 1 })
  session.game.actors.get('you')!.p.health = 1
  const enemy = session.game.actors.get('scav-0')!
  Object.assign(enemy.p, body(0, 0, 7), { yaw: Math.PI, pitch: 0 })
  const player = session.game.actors.get('you')!
  Object.assign(player.p, body(0, 0, 12), { health: 1, protectedUntil: 0 })
  session.game.fire(enemy)
  session.step(idleInput())
  expect(session.game.phase).toBe('dead')
  session.start(session.game.chapterIndex)
  const before = { x: player.p.x, z: player.p.z }
  for (let i = 0; i < 90; i++)
    session.step({ ...idleInput(), forward: 1 })
  expect(player.p.ack).toBeGreaterThan(0)
  expect(Math.hypot(player.p.x - before.x, player.p.z - before.z)).toBeGreaterThan(1)
})

test('a hostile left alone with the player eventually draws blood', () => {
  const session = new SoloSession('Rook', memory())
  session.start(0)
  const player = session.game.actors.get('you')!
  Object.assign(player.p, body(0, 0, 12), {
    protectedUntil: 0,
    health: MAX_HEALTH,
  })
  const enemy = session.game.actors.get('scav-0')!
  Object.assign(enemy.p, body(0, 0, 7), { yaw: Math.PI, pitch: 0 })
  for (let i = 0; i < 360; i++) session.step(idleInput())
  expect(player.p.health).toBeLessThan(MAX_HEALTH)
})

test('opponents can navigate between every arena spawn', () => {
  for (let i = 0; i < spawns.length; i++)
    for (let j = 0; j < spawns.length; j++)
      if (i !== j) expect(route(spawns[i], spawns[j]).length).toBeGreaterThan(0)
})
