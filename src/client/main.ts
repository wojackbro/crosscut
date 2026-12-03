import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import './style.css'
import { World } from './scene'
import { Sound } from './audio'
import { DT, idleInput, type Input } from '../shared/physics'
import type { Phase, Player, Snapshot } from '../shared/protocol'
import {
  SoloSession,
  readProgress,
  saveProgress,
  type Storage as ProgressStorage,
} from '../shared/session'
import { chapters, enemyTypes, MAX_HEALTH } from '../shared/campaign'

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(
    {
      arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
      close: '<path d="m6 6 12 12M6 18 18 6"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 3v4l3 1 1 3 3 3h4l1-3 3-1 3-3v-4l-3-1-1-3-3-3z"/>',
      target: '<circle cx="12" cy="12" r="7"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
      user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    } as Record<string, string>
  )[name] ?? ''}</svg>`
const logo = `<svg class="brand-mark" viewBox="0 0 36 32" aria-hidden="true"><path d="m2 3 9 13-9 13h8l9-13L10 3zm14 0 9 13-9 13h8l9-13-9-13z" fill="currentColor"/></svg>`

$('app').innerHTML = `
 <div id="menu" class="menu">
  <header>${logo}<span class="wordmark">Crosscut</span><div class="header-right"><button id="journalButton" class="quiet">Journal</button><button id="logButton" class="quiet">Chapters</button></div></header>
  <main class="entry">
   <div class="eyebrow"><span class="live-dot"></span> A Quarry story</div>
   <h1>Cross<br>cut.</h1>
   <p class="blurb">Nine days ago the Quarry stopped answering. One message from your sister Mara, eleven words long, said not to come.</p>
   <div class="play-panel">
    <button id="play" class="primary">Begin the story ${icon('arrow')}</button>
    <button id="replay" class="quiet" hidden>Start from the beginning</button>
   </div>
   <div class="chapter-strip" id="chapterStrip"></div>
  </main>
  <div class="map-caption"><span class="map-line"></span><div><span>The Quarry</span><small>Five chapters</small></div><span class="map-number">05</span></div>
  <footer><button id="controls" class="quiet">${icon('target')} Controls</button><button id="settings" class="quiet">${icon('gear')} Settings</button><span class="footer-end" id="footerProgress"></span></footer>
 </div>

 <div id="hud" hidden>
  <div class="match-top"><span id="chapterLabel">I · The Gate</span><div id="matchClock">0:00</div><span id="remainingLabel">6 hostiles</span></div>
  <div class="connection"><span id="fps">— fps</span></div>
  <div id="feed"></div>
  <div id="crosshair"><i></i><i></i><i></i><i></i></div>
  <div id="hitmarker"></div>
  <div id="damage"></div>
  <div id="healFlash"></div>
  <div id="killConfirm"></div>
  <div id="radio" role="status"></div>
  <div class="health"><span class="health-icon">+</span><span id="health">${MAX_HEALTH}</span><div class="health-track"><i id="healthBar"></i></div><div class="stimms" id="stimms"><kbd>f</kbd><span id="stimmsCount">2</span><small>stims</small></div></div>
  <div class="weapon"><div class="weapon-title"><span id="weaponName">Ak-47</span><kbd id="weaponKey">1</kbd></div><div id="ammo">30 <small>/ 30</small></div><div id="reloadProgress"><i></i></div></div>
  <div class="game-bottom"><span id="speed"></span><span><kbd>tab</kbd> Field log <kbd>esc</kbd> Pause</span></div>
 </div>

 <div id="briefing" class="scrim story-scrim" hidden>
  <article class="story-card">
   <div class="story-kicker" id="briefKicker"></div>
   <h2 id="briefTitle"></h2>
   <div class="story-body" id="briefStory"></div>
   <div class="objective"><span>Objective</span><strong id="briefObjective"></strong></div>
   <button id="beginChapter" class="primary">Step into the Quarry ${icon('arrow')}</button>
   <button id="briefBack" class="quiet">Return to the title</button>
  </article>
 </div>

 <div id="cleared" class="scrim story-scrim" hidden>
  <article class="story-card">
   <div class="story-kicker" id="clearKicker"></div>
   <h2 id="clearTitle"></h2>
   <div class="story-body" id="clearStory"></div>
   <div class="chapter-stats" id="clearStats"></div>
   <button id="nextChapter" class="primary">Continue ${icon('arrow')}</button>
   <button id="clearMenu" class="quiet">Return to the title</button>
  </article>
 </div>

 <div id="dead" class="scrim story-scrim" hidden>
  <article class="story-card">
   <div class="story-kicker" id="deadKicker"></div>
   <h2>You go down.</h2>
   <div class="story-body"><p id="deadText"></p></div>
   <button id="retry" class="primary">Try this chapter again ${icon('arrow')}</button>
   <button id="deadMenu" class="quiet">Return to the title</button>
  </article>
 </div>

 <div id="pause" class="scrim" hidden><section class="dialog compact"><div class="eyebrow" id="pauseChapter">Crosscut</div><h2>Paused.</h2><button id="resume" class="primary">Resume ${icon('arrow')}</button><button id="freeLook" class="secondary" hidden>Play without mouse capture</button><button id="pauseSettings" class="secondary">Settings</button><button id="pauseJournal" class="secondary">Journal</button><button id="restartChapter" class="secondary">Restart chapter</button><button id="leave" class="quiet">Return to the title</button></section></div>

 <div id="scoreboard" class="scrim" hidden><section class="dialog score-dialog"><div class="dialog-heading"><div><div class="eyebrow" id="logKicker">Chapter I</div><h2>Field log</h2></div><span id="logCount"></span></div><div class="log-head"><span>Hostile</span><span>Status</span></div><div id="logRows"></div></section></div>

 <div id="modal" class="scrim" hidden><section class="dialog"><div class="dialog-heading"><h2 id="modalTitle"></h2><button id="modalClose" class="icon-button" aria-label="Close">${icon('close')}</button></div><div id="modalBody"></div></section></div>

 <div id="toast" role="status" hidden></div><div id="unsupported" hidden>Mouse &amp; keyboard required</div>`

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  )
const formatTime = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')

const canvas = $<HTMLCanvasElement>('world')
const sound = new Sound()
let world: World
try {
  world = new World(canvas)
} catch {
  $('menu').hidden = true
  $('unsupported').textContent = 'WebGL is unavailable in this browser.'
  $('unsupported').hidden = false
  throw Error('WebGL unavailable')
}

const storage: ProgressStorage = {
  getItem(key: string) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      toast('Browser storage is unavailable.')
    }
  },
}

let progress = readProgress(storage)
let session = new SoloSession('Rook', storage)
let sensitivity = Number(storage.getItem('crosscut-sensitivity') ?? 1)
let volume = Number(storage.getItem('crosscut-volume') ?? 0.5)
world.fov = Number(storage.getItem('crosscut-fov') ?? 85)
sound.setVolume(volume)

let local: Player | undefined
let latest: Snapshot | undefined
let previous: Snapshot | undefined
let yaw = 0
let pitch = 0
let weapon: 'rifle' | 'knife' = 'rifle'
let fire = false
let aim = false
let reload = false
const keys = new Set<string>()
let accumulator = 0
let hudClock = 0
let frameCount = 0
let fpsTime = 0
let fps = 0
let tab = false
let lastReload = 0
let lastPhase: Phase = 'briefing'
let radioShown: boolean[] = []
let pending = 0
let bossAnnounced = false
let freeLook = false
let captureFailed = false
let modalFromPause = false
let toastTimer: ReturnType<typeof setTimeout> | undefined
let killTimer: ReturnType<typeof setTimeout> | undefined
let radioTimer: ReturnType<typeof setTimeout> | undefined

const running = () =>
  !!session && !session.paused && latest?.phase === 'playing'

function toast(message: string) {
  $('toast').textContent = message
  $('toast').hidden = false
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').hidden = true), 4500)
}
function clearInput() {
  keys.clear()
  fire = aim = reload = tab = false
  accumulator = 0
}
function flashDamage() {
  $('damage').classList.remove('flash')
  void $('damage').offsetWidth
  $('damage').classList.add('flash')
}
function showRadio(text: string) {
  $('radio').textContent = text
  $('radio').className = 'visible'
  if (radioTimer) clearTimeout(radioTimer)
  radioTimer = setTimeout(() => ($('radio').className = ''), 6500)
}
function exitLock() {
  if (document.pointerLockElement) document.exitPointerLock()
}

function pause() {
  if (!running()) return
  session.pause()
  freeLook = false
  clearInput()
  $('pauseChapter').textContent = `Chapter ${chapters[session.game.chapterIndex].number} · ${chapters[session.game.chapterIndex].title}`
  $('pause').hidden = false
  $('scoreboard').hidden = true
  canvas.classList.remove('playing')
  exitLock()
}
function captureError() {
  if (!local) return
  captureFailed = true
  pause()
  $('freeLook').hidden = false
  toast('Mouse capture is unavailable here. You can still play in this window.')
}
function lock() {
  if (captureFailed) {
    session.resume()
    resume(false)
    return
  }
  sound.start()
  try {
    const result = canvas.requestPointerLock()
    if (result) result.catch(captureError)
  } catch {
    captureError()
  }
}
function resume(capture = true) {
  if (!session) return
  clearInput()
  sound.start()
  session.resume()
  freeLook = !capture
  $('pause').hidden = true
  $('modal').hidden = true
  $('briefing').hidden = true
  $('cleared').hidden = true
  $('dead').hidden = true
  canvas.classList.add('playing')
  if (capture) lock()
}

function openBriefing(index: number) {
  const chapter = chapters[index]
  pending = Math.max(0, Math.min(chapters.length - 1, index))
  session.pause()
  world.setMood(chapter.mood)
  world.updatePlayers([], 'you')
  $('briefKicker').textContent = `Chapter ${chapter.number} · ${chapter.place} · ${chapter.time}`
  $('briefTitle').textContent = chapter.heading
  const recap = chapter.recap
    ? `<p class="recap">Previously — ${esc(chapter.recap)}</p>`
    : ''
  $('briefStory').innerHTML =
    recap + chapter.story.map((line) => `<p>${esc(line)}</p>`).join('')
  $('briefObjective').textContent = `${chapter.objective} — ${chapter.enemies.length} hostiles`
  for (const id of ['menu', 'hud', 'pause', 'cleared', 'dead', 'scoreboard'])
    $(id).hidden = true
  $('briefing').hidden = false
  canvas.classList.remove('playing')
  exitLock()
}

function startChapter(index: number) {
  pending = Math.max(0, Math.min(chapters.length - 1, index))
  session.start(pending)
  latest = session.game.snapshot()
  previous = latest
  local = latest.players.find((p) => p.id === 'you')!
  yaw = local.yaw
  pitch = local.pitch
  weapon = 'rifle'
  lastReload = 0
  lastPhase = 'playing'
  radioShown = []
  bossAnnounced = false
  tab = false
  clearInput()
  world.setMood(chapters[pending].mood)
  for (const id of ['menu', 'hud', 'pause', 'cleared', 'dead', 'scoreboard', 'briefing'])
    $(id).hidden = true
  $('hud').hidden = false
  $('feed').innerHTML = ''
  $('radio').className = ''
  $('killConfirm').className = ''
  displayHud()
  resume()
}

function leave() {
  session.pause()
  local = undefined
  latest = undefined
  previous = undefined
  freeLook = false
  clearInput()
  exitLock()
  canvas.classList.remove('playing')
  world.updatePlayers([], 'you')
  for (const id of ['hud', 'pause', 'scoreboard', 'modal', 'cleared', 'dead', 'briefing'])
    $(id).hidden = true
  $('menu').hidden = false
  refreshMenu()
}

function chapterCleared() {
  const index = session.game.chapterIndex
  const chapter = chapters[index]
  const you = session.game.actors.get('you')!.p
  const complete = session.game.phase === 'complete'
  session.pause()
  exitLock()
  canvas.classList.remove('playing')
  progress = {
    chapter: Math.max(progress.chapter, Math.min(chapters.length - 1, index + 1)),
    completed: complete,
    kills: progress.kills + you.kills,
    deaths: progress.deaths + you.deaths,
  }
  saveProgress(storage, progress)
  $('clearKicker').textContent = `Chapter ${chapter.number} · ${chapter.place} · complete`
  $('clearTitle').textContent = chapter.clearTitle
  $('clearStory').innerHTML = chapter.outro.map((line) => `<p>${esc(line)}</p>`).join('')
  const accuracy = you.shots
    ? Math.round((you.hits / you.shots) * 100) + '%'
    : '—'
  $('clearStats').innerHTML = [
    [formatTime(session.game.elapsed), 'Time'],
    [String(you.kills), 'Hostiles down'],
    [accuracy, 'Accuracy'],
    [String(you.deaths), 'Deaths'],
  ]
    .map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`)
    .join('')
  const next = chapters[index + 1]
  $('nextChapter').innerHTML =
    complete || !next
      ? `Close the story ${icon('arrow')}`
      : `Chapter ${next.number} · ${next.title} ${icon('arrow')}`
  $('nextChapter').onclick = complete || !next ? leave : () => openBriefing(index + 1)
  $('cleared').hidden = false
  refreshMenu()
}

function playerDown() {
  const index = session.game.chapterIndex
  const chapter = chapters[index]
  session.pause()
  exitLock()
  canvas.classList.remove('playing')
  progress = { ...progress, deaths: progress.deaths + 1 }
  saveProgress(storage, progress)
  $('deadKicker').textContent = `Chapter ${chapter.number} · ${chapter.title}`
  $('deadText').textContent = chapter.downLine
  $('dead').hidden = false
}

function refreshMenu() {
  const unlocked = Math.max(0, Math.min(chapters.length - 1, progress.chapter))
  const hasProgress = progress.chapter > 0 || progress.completed
  if (progress.completed) {
    $('play').innerHTML = `Replay the story ${icon('arrow')}`
    $('replay').hidden = true
    $('play').onclick = () => openBriefing(0)
  } else if (hasProgress) {
    const chapter = chapters[unlocked]
    $('play').innerHTML = `Continue — Chapter ${chapter.number} ${icon('arrow')}`
    $('play').onclick = () => openBriefing(unlocked)
    $('replay').hidden = false
    $('replay').onclick = () => openBriefing(0)
  } else {
    $('play').innerHTML = `Begin the story ${icon('arrow')}`
    $('play').onclick = () => openBriefing(0)
    $('replay').hidden = true
  }
  $('chapterStrip').innerHTML = chapters
    .map((chapter, index) => {
      const done = progress.completed || index < progress.chapter
      const current = !progress.completed && index === progress.chapter && progress.chapter > 0
      return `<span class="chapter-dot${done ? ' done' : ''}${current ? ' current' : ''}"><b>${chapter.number}</b><span>${chapter.title}</span></span>`
    })
    .join('')
  $('footerProgress').textContent = progress.completed
    ? 'The Quarry is quiet.'
    : hasProgress
      ? `${progress.kills} hostiles down · Chapter ${chapters[unlocked].number}`
      : 'A five-chapter story'
}

function openModal(title: string, body: string) {
  $('modalTitle').textContent = title
  $('modalBody').innerHTML = body
  $('modal').hidden = false
}
function settings() {
  modalFromPause = !$('pause').hidden
  openModal(
    'Settings',
    `<label class="setting"><span>Sensitivity</span><output id="sensitivityValue">${sensitivity.toFixed(2)}</output><input id="sensitivityInput" type="range" min="0.3" max="2.5" step=".05" value="${sensitivity}"></label><label class="setting"><span>Field of view</span><output id="fovValue">${world.fov}°</output><input id="fovInput" type="range" min="70" max="105" step="1" value="${world.fov}"></label><label class="setting"><span>Volume</span><output id="volumeValue">${Math.round(volume * 100)}%</output><input id="volumeInput" type="range" min="0" max="1" step=".05" value="${volume}"></label>`,
  )
  $<HTMLInputElement>('sensitivityInput').oninput = (e) => {
    sensitivity = Number((e.target as HTMLInputElement).value)
    $('sensitivityValue').textContent = sensitivity.toFixed(2)
    storage.setItem('crosscut-sensitivity', String(sensitivity))
  }
  $<HTMLInputElement>('fovInput').oninput = (e) => {
    world.fov = Number((e.target as HTMLInputElement).value)
    $('fovValue').textContent = world.fov + '°'
    storage.setItem('crosscut-fov', String(world.fov))
  }
  $<HTMLInputElement>('volumeInput').oninput = (e) => {
    volume = Number((e.target as HTMLInputElement).value)
    sound.setVolume(volume)
    $('volumeValue').textContent = Math.round(volume * 100) + '%'
    storage.setItem('crosscut-volume', String(volume))
  }
}
function controls() {
  modalFromPause = !$('pause').hidden
  openModal(
    'Controls',
    `<dl class="controls-list">${[
      ['Move', 'w a s d'],
      ['Look', 'Mouse'],
      ['Fire', 'Left click'],
      ['Aim', 'Right click'],
      ['Jump / bunny hop', 'Hold space'],
      ['Reload', 'r'],
      ['Rifle / knife', '1 / 2'],
      ['Stimpack', 'f'],
      ['Field log', 'tab'],
      ['Pause', 'esc'],
    ]
      .map(([label, key]) => `<div><dt>${label}</dt><dd>${key}</dd></div>`)
      .join('')}</dl><p class="record-note">Your health does not reset between fights — it recovers slowly when you stay out of fire. If you go down, the chapter starts over. Progress is kept.</p>`,
  )
}
function journal() {
  modalFromPause = !$('pause').hidden
  const entries = chapters.filter(
    (_, index) => progress.completed || index < progress.chapter,
  )
  openModal(
    'Journal',
    entries.length
      ? entries
          .map(
            (chapter) =>
              `<div class="journal-entry"><div class="story-kicker">Chapter ${chapter.number} · ${esc(chapter.journal.title)}</div><p>${esc(chapter.journal.body)}</p></div>`,
          )
          .join('')
      : '<p class="journal-empty">No entries yet. Clear a chapter and whatever you find will be written here.</p>',
  )
}
function chapterList() {
  modalFromPause = false
  openModal(
    'Chapters',
    chapters
      .map((chapter, index) => {
        const done = progress.completed || index < progress.chapter
        return `<div class="log-row${done ? '' : ' down'}"><span>${chapter.number} · ${esc(chapter.title)}<small>${done ? 'Cleared' : index === progress.chapter ? 'Next' : 'Locked'}</small></span><span>${esc(chapter.place)}</span></div>`
      })
      .join(''),
  )
}

$('settings').onclick = settings
$('pauseSettings').onclick = settings
$('controls').onclick = controls
$('logButton').onclick = chapterList
$('journalButton').onclick = journal
$('pauseJournal').onclick = journal
$('modalClose').onclick = () => {
  $('modal').hidden = true
  if (modalFromPause && running() === false && !$('pause').hidden) modalFromPause = false
}
$('beginChapter').onclick = () => startChapter(pending)
$('briefBack').onclick = leave
$('clearMenu').onclick = leave
$('deadMenu').onclick = leave
$('retry').onclick = () => startChapter(session.game.chapterIndex)
$('resume').onclick = () => resume()
$('freeLook').onclick = () => resume(false)
$('leave').onclick = leave
$('restartChapter').onclick = () => startChapter(session.game.chapterIndex)

window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).matches('input,textarea')) return
  if (running() && ['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code))
    e.preventDefault()
  if (e.code === 'Escape') {
    if (!$('modal').hidden) {
      $('modal').hidden = true
      return
    }
    if (!$('pause').hidden) {
      resume()
      return
    }
    if (running()) pause()
    return
  }
  if (!running()) return
  if (e.code === 'Tab') {
    tab = true
    updateLog()
  }
  keys.add(e.code)
  if (e.code === 'Digit1') weapon = 'rifle'
  if (e.code === 'Digit2') weapon = 'knife'
  if (e.code === 'KeyF') useStim()
  if (e.code === 'KeyR') reload = true
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'Tab') {
    tab = false
    $('scoreboard').hidden = true
  }
})
window.addEventListener('blur', () => {
  if (running()) pause()
})
window.addEventListener('pagehide', () => saveProgress(storage, progress))
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running()) pause()
})
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    session.resume()
    $('pause').hidden = true
    $('modal').hidden = true
    canvas.classList.add('playing')
  } else if (running() && !freeLook) pause()
})
canvas.addEventListener('mousemove', (e) => {
  if (!running()) return
  yaw -= e.movementX * 0.002 * sensitivity
  pitch = Math.max(-1.48, Math.min(1.48, pitch - e.movementY * 0.002 * sensitivity))
  yaw = ((((yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
})
canvas.addEventListener('mouseleave', () => {
  if (freeLook) fire = aim = false
})
canvas.addEventListener('mousedown', (e) => {
  if (!running()) return
  if (e.button === 0) fire = true
  if (e.button === 2) aim = true
})
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) fire = false
  if (e.button === 2) aim = false
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener(
  'wheel',
  (e) => {
    if (running()) {
      e.preventDefault()
      weapon = weapon === 'rifle' ? 'knife' : 'rifle'
    }
  },
  { passive: false },
)

function updateLog() {
  const s = latest
  if (!s || !running() || !tab) {
    $('scoreboard').hidden = true
    return
  }
  const chapter = chapters[s.chapter]
  const enemies = s.players
    .filter((p) => p.bot)
    .sort((a, b) => Number(b.health > 0) - Number(a.health > 0))
  const alive = enemies.filter((p) => p.health > 0).length
  $('logKicker').textContent = `Chapter ${chapter.number} · ${chapter.title}`
  $('logCount').textContent = `${alive} of ${enemies.length} standing`
  $('logRows').innerHTML = enemies
    .map(
      (p) =>
        `<div class="log-row${p.health > 0 ? '' : ' down'}"><span>${esc(p.name)}<small>${enemyTypes[p.kind ?? 'scav'].label}</small></span><span>${p.health > 0 ? 'Alive' : 'Down'}</span></div>`,
    )
    .join('')
  $('scoreboard').hidden = false
}

function useStim() {
  if (!running()) return
  const result = session.game.useStimpack()
  if (result === 'empty') toast('No stimpacks left this chapter.')
  else if (result === 'full') toast('Health is already full.')
}

function displayHud() {
  if (!local || !latest) return
  const p = local
  const s = latest
  const chapter = chapters[s.chapter]
  $('chapterLabel').textContent = `${chapter.number} · ${chapter.title}`
  $('matchClock').textContent = formatTime(s.elapsed)
  $('remainingLabel').textContent = `${s.remaining} ${s.remaining === 1 ? 'hostile' : 'hostiles'} left`
  $('health').textContent = String(Math.ceil(p.health))
  $('healthBar').style.width = Math.max(0, (p.health / MAX_HEALTH) * 100) + '%'
  $('healthBar').className = p.health / MAX_HEALTH <= 0.35 ? 'low' : ''
  $('stimmsCount').textContent = String(p.stimms)
  $('stimms').className = 'stimms' + (p.stimms === 0 ? ' empty' : '')
  $('weaponName').textContent = weapon === 'rifle' ? 'Ak-47' : 'Knife'
  $('weaponKey').textContent = weapon === 'rifle' ? '1' : '2'
  $('ammo').innerHTML =
    weapon === 'rifle' ? p.ammo + ' <small>/ 30</small>' : '<span class="knife-glyph">⌁</span>'
  $('reloadProgress').className = p.reloadUntil ? 'active' : ''
  ;($('reloadProgress').firstElementChild as HTMLElement).style.width =
    (1 - Math.max(0, p.reloadUntil - s.time) / 1.65) * 100 + '%'
  world.reload = p.reloadUntil ? 1 - Math.max(0, p.reloadUntil - s.time) / 1.65 : 0
  $('speed').textContent = Math.hypot(p.vx, p.vz).toFixed(1) + ' m/s'
  $('fps').textContent = fps + ' fps'
  $('crosshair').className =
    (aim ? 'aim ' : '') + (p.health <= 0 ? 'hidden' : '')
  $('crosshair').style.setProperty(
    '--gap',
    5 + Math.hypot(p.vx, p.vz) * 0.35 + world.kick * 90 + 'px',
  )
  if (tab) updateLog()
}

function receive(s: Snapshot) {
  previous = latest
  latest = s
  const p = s.players.find((x) => x.id === 'you')!
  const wasAlive = local && local.health > 0
  if (local && p.health < local.health) flashDamage()
  if (p.reloadUntil && lastReload !== p.reloadUntil) {
    lastReload = p.reloadUntil
    sound.reload()
  }
  if (wasAlive && p.health === 0) {
    fire = aim = false
    keys.clear()
  }
  local = p

  for (const e of s.events) {
    world.event(e, 'you')
    if (e.type === 'shot') {
      if (e.id === 'you') {
        world.shot(e.weapon)
        if (e.weapon === 'rifle') sound.shot()
        else sound.knife()
        if (e.hit && e.weapon === 'rifle') {
          sound.hit()
          $('hitmarker').className = e.head ? 'head hit' : 'hit'
          setTimeout(() => ($('hitmarker').className = ''), 120)
        }
      } else if (e.weapon === 'rifle') {
        const d = local
          ? Math.hypot(e.from.x - local.x, e.from.z - local.z)
          : 100
        if (d < 34) sound.shot(true)
      }
    }
    if (e.type === 'heal') {
      sound.heal()
      $('healFlash').classList.remove('flash')
      void $('healFlash').offsetWidth
      $('healFlash').classList.add('flash')
    }
    if (e.type === 'kill') {
      const killer = s.players.find((x) => x.id === e.killer)?.name ?? 'Ash Line'
      const victim = s.players.find((x) => x.id === e.victim)?.name ?? 'Unknown'
      const item = document.createElement('div')
      item.className = 'feed-item' + (e.killer === 'you' ? ' yours' : '')
      item.innerHTML = `<span>${esc(killer)}</span><span class="feed-weapon">${e.weapon === 'rifle' ? '⌁' : '／'}</span><span>${esc(victim)}</span>`
      $('feed').prepend(item)
      while ($('feed').children.length > 4) $('feed').lastChild?.remove()
      setTimeout(() => item.remove(), 4500)
      if (e.killer === 'you') {
        sound.kill()
        $('killConfirm').textContent =
          (e.head ? 'Headshot · ' : '') + victim
        $('killConfirm').className = 'visible'
        if (killTimer) clearTimeout(killTimer)
        killTimer = setTimeout(() => ($('killConfirm').className = ''), 1700)
      }
    }
  }

  const chapter = chapters[s.chapter]
  chapter.radio.forEach((line, index) => {
    if (!radioShown[index] && s.remaining <= line.at && s.remaining > 0) {
      radioShown[index] = true
      showRadio(line.text)
    }
  })

  const boss = s.players.find((p) => p.kind === 'foreman')
  if (
    chapter.bossRadio &&
    boss &&
    boss.health > 0 &&
    boss.health <= boss.maxHealth * 0.4 &&
    !bossAnnounced
  ) {
    bossAnnounced = true
    showRadio(chapter.bossRadio)
  }

  if (lastPhase !== s.phase) {
    lastPhase = s.phase
    if (s.phase === 'cleared' || s.phase === 'complete') chapterCleared()
    else if (s.phase === 'dead') playerDown()
  }
}

function interpolated(): Player[] {
  if (!latest) return []
  const alpha = accumulator / DT
  return latest.players.map((p) => {
    const b = previous?.players.find((q) => q.id === p.id)
    if (!b || p.health <= 0 || b.health <= 0 || Math.hypot(b.x - p.x, b.z - p.z) > 4)
      return p
    const turn = ((p.yaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    return {
      ...p,
      x: b.x + (p.x - b.x) * alpha,
      y: b.y + (p.y - b.y) * alpha,
      z: b.z + (p.z - b.z) * alpha,
      yaw: b.yaw + turn * alpha,
    }
  })
}

let last = performance.now()
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  frameCount++
  fpsTime += dt
  if (fpsTime >= 0.5) {
    fps = Math.round(frameCount / fpsTime)
    frameCount = 0
    fpsTime = 0
  }
  if (running() && local) {
    accumulator += dt
    hudClock += dt
    while (accumulator >= DT) {
      accumulator -= DT
      const alive = local.health > 0 && latest?.phase === 'playing'
      const input: Input = {
        ...idleInput(),
        yaw,
        pitch,
        weapon,
        forward: alive ? Number(keys.has('KeyW')) - Number(keys.has('KeyS')) : 0,
        side: alive ? Number(keys.has('KeyD')) - Number(keys.has('KeyA')) : 0,
        jump: alive && keys.has('Space'),
        fire: alive && fire,
        reload: alive && reload,
        aim: alive && aim,
      }
      reload = false
      const snapshot = session.step(input)
      if (snapshot) receive(snapshot)
      if (!running()) break
    }
    if (hudClock >= 0.1) {
      hudClock = 0
      displayHud()
    }
    if (
      local.grounded &&
      Math.hypot(local.vx, local.vz) > 2 &&
      local.health > 0
    )
      sound.step(session.game.time, Math.hypot(local.vx, local.vz))
  }
  const players = running() ? interpolated() : latest?.players ?? []
  world.updatePlayers(players, 'you')
  world.render(
    running() ? dt : 0,
    players.find((p) => p.id === 'you'),
    local ? { yaw, pitch, aim } : undefined,
    false,
  )
}
requestAnimationFrame(frame)

world.setMood(chapters[0].mood)
refreshMenu()
if (matchMedia('(pointer: coarse)').matches) {
  $('unsupported').hidden = false
  $('play').setAttribute('disabled', '')
}
