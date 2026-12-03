// The campaign is the whole game: five chapters, each with its own story beat,
// enemy mix, arena lighting and radio lines. Everything is data so the client
// can show briefings without duplicating text.

export const MAX_HEALTH = 250
export const REGEN_DELAY = 5
export const REGEN_RATE = 16
export const PLAYER_DAMAGE = { rifle: 26, head: 44, knife: 62 } as const

export type EnemyKind = 'scav' | 'raider' | 'marshal' | 'foreman'

export type EnemyType = {
  label: string
  health: number
  damage: number
  interval: number
  accuracy: number
  reaction: number
  scale: number
  vest: number
  helmet: number
  accent: number
}

export const enemyTypes: Record<EnemyKind, EnemyType> = {
  scav: {
    label: 'Scavenger',
    health: 90,
    damage: 8,
    interval: 0.95,
    accuracy: 0.085,
    reaction: 1.6,
    scale: 1,
    vest: 0x9b7346,
    helmet: 0x6f5738,
    accent: 0xe4c28a,
  },
  raider: {
    label: 'Ash Raider',
    health: 120,
    damage: 10,
    interval: 0.78,
    accuracy: 0.065,
    reaction: 1.4,
    scale: 1.02,
    vest: 0x8a4c3d,
    helmet: 0x4e342c,
    accent: 0xe8b98e,
  },
  marshal: {
    label: 'Marshal',
    health: 165,
    damage: 13,
    interval: 0.66,
    accuracy: 0.05,
    reaction: 1.2,
    scale: 1.06,
    vest: 0x3c5559,
    helmet: 0x26383c,
    accent: 0xa9d3cf,
  },
  foreman: {
    label: 'The Foreman',
    health: 460,
    damage: 15,
    interval: 0.5,
    accuracy: 0.038,
    reaction: 1,
    scale: 1.18,
    vest: 0x2c302c,
    helmet: 0x171c19,
    accent: 0xd9b15f,
  },
}

export type Mood = {
  sky: number
  fog: number
  near: number
  far: number
  sun: number
  sunColor: number
  hemi: number
  hemiSky: number
  hemiGround: number
  exposure: number
}

export type Chapter = {
  number: string
  title: string
  heading: string
  place: string
  time: string
  objective: string
  start: { x: number; z: number; yaw: number }
  enemies: EnemyKind[]
  spawns: { x: number; z: number }[]
  story: string[]
  recap?: string
  radio: { at: number; text: string }[]
  bossRadio?: string
  journal: { title: string; body: string }
  outro: string[]
  clearTitle: string
  downLine: string
  mood: Mood
}

const p = (x: number, z: number) => ({ x, z })

export const chapters: Chapter[] = [
  {
    number: 'I',
    title: 'The Gate',
    heading: 'Nine days of silence.',
    place: 'Quarry yard',
    time: '06:40',
    objective: 'Clear the yard',
    start: { x: -21, z: 18, yaw: -0.86 },
    enemies: ['scav', 'scav', 'scav', 'scav', 'scav', 'scav'],
    spawns: [p(-6, 18), p(6, 16), p(18, 18), p(4, 4), p(14, -4), p(8, -19)],
    story: [
      'Nine days ago the Quarry stopped answering. No trucks on the access road, no shift horn at dusk. Just one message from your sister Mara, eleven words long: they found a seam under the south wall, do not come.',
      'You came anyway. The gate is gone — cut off its hinges and dragged into the yard. Six pickets are walking the gravel where the morning shift used to queue.',
      'Somewhere below, the pumps are still running.',
    ],
    radio: [
      { at: 4, text: 'Rook. You are standing where the gate used to be.' },
      { at: 2, text: 'They are pulling back toward the workshop. Watch the container line.' },
    ],
    outro: [
      'The last picket folds into the gravel. In the quiet, the yard channel loops on a dead handset: Mara’s eleven words, again and again.',
      'The workshop lights are still on. That is where the crew kept the logs — and the keys to the lower terraces.',
    ],
    clearTitle: 'The yard is quiet.',
    downLine: 'The gravel takes you. When you come to, you are back at the gate, and the pickets have not moved.',
    journal: {
      title: 'Yard channel',
      body: 'Mara’s message, looping on the dead handset: “They found a seam under the south wall. Do not come.” Nine days of nothing before it. The battery is nearly flat.',
    },
    mood: {
      sky: 0xc6d2cc,
      fog: 0xc6d2cc,
      near: 48,
      far: 128,
      sun: 3.1,
      sunColor: 0xffe2b5,
      hemi: 2.7,
      hemiSky: 0xdfeef7,
      hemiGround: 0x9b7958,
      exposure: 1.18,
    },
  },
  {
    number: 'II',
    title: 'The Workshop',
    heading: 'Everything is catalogued.',
    place: 'Crew workshop',
    time: '09:15',
    objective: 'Sweep the workshop',
    recap: 'The gate is behind you and the workshop lights are still on.',
    start: { x: 0, z: 13, yaw: 0 },
    enemies: ['scav', 'raider', 'raider', 'raider', 'raider', 'raider', 'raider', 'raider'],
    spawns: [p(-20, 4), p(-15, -4), p(-5, -5), p(4, 4), p(14, -4), p(20, -7), p(-6, -13), p(8, -19)],
    story: [
      'The workshop smells of cold weld and rain. Someone has stacked the crew’s tools in a neat pile by the door. Not looted. Catalogued.',
      'Mara’s terminal is still warm. Her last log runs forty seconds: a sealed shaft under the south wall, and a man called Hale who wants it open. “If they cut into it,” she says, “the whole terrace comes down.”',
    ],
    radio: [
      { at: 6, text: 'Ash Line. We have a cutter in the workshop. Close the north door.' },
      { at: 3, text: 'Rook — the log. Take the log, not the fight.' },
      { at: 1, text: 'Ash Line, fall back to the cut. Fall back!' },
    ],
    outro: [
      'The workshop falls quiet. You pull Mara’s log onto a courier drive and pocket it.',
      'On the roof, the Ash Line has rigged lamps toward the storage cut — the long way down. Hale is already there. Somewhere, so is Mara.',
    ],
    clearTitle: 'The workshop is yours.',
    downLine: 'A rifle butt, then the floor. You wake under the workbench with a headache and a second chance.',
    journal: {
      title: 'Mara’s last log',
      body: 'Forty seconds, recorded at the terminal: “Hale’s crew cut the survey seals this morning. The old company buried the south shaft for a reason. If they pull the supports, the whole terrace comes down on the pump room. I am going down to stop them.”',
    },
    mood: {
      sky: 0xaebcbb,
      fog: 0xaebcbb,
      near: 44,
      far: 120,
      sun: 2.2,
      sunColor: 0xf3e6cf,
      hemi: 2.3,
      hemiSky: 0xd8e6ea,
      hemiGround: 0x8a7157,
      exposure: 1.12,
    },
  },
  {
    number: 'III',
    title: 'The Cut',
    heading: 'The cut opens downward.',
    place: 'Storage cut',
    time: '13:30',
    objective: 'Break the cut',
    recap: 'Mara’s log names the seam. The lamps lead down to the storage cut.',
    start: { x: 21, z: -18, yaw: 2.28 },
    enemies: ['scav', 'scav', 'raider', 'raider', 'raider', 'raider', 'marshal', 'marshal', 'marshal', 'marshal'],
    spawns: [p(-21, 18), p(-20, 4), p(-17, 11), p(-15, 15), p(-15, -13), p(-5, 5), p(4, -7), p(14, -4), p(18, 18), p(0, -19)],
    story: [
      'The storage cut is a knife wound through the Quarry: containers stacked three high, a rusted gantry, and the loading ramp that drops to the lower terraces.',
      'Hale’s crew are stripping the pit supports to widen the ramp. When it gives, it takes the south wall with it.',
    ],
    radio: [
      { at: 7, text: 'Marshals, front. The cutter is not carrying anything worth your life.' },
      { at: 4, text: 'Rook. Your sister went down the ramp an hour ago. She was not walking.' },
      { at: 2, text: 'The ramp is giving! Get off the ramp!' },
    ],
    outro: [
      'The cut is yours. The ramp holds, for now. Under the gantry you find the crew roster: six names crossed out, one circled. Mara.',
      'A marshal’s radio crackles. “Foreman, we have the pump room. The woman is inside.”',
    ],
    clearTitle: 'The cut holds.',
    downLine: 'You wake against a container with your ears ringing. The gantry is still groaning — and still there.',
    journal: {
      title: 'The crew roster',
      body: 'Six names crossed out in pencil — the night shift. One circled: MARA VOSS, pump room, 18:00. Underneath, in a different hand: “She went lower.”',
    },
    mood: {
      sky: 0xd3ab83,
      fog: 0xd3ab83,
      near: 40,
      far: 112,
      sun: 2.8,
      sunColor: 0xffbf85,
      hemi: 2.1,
      hemiSky: 0xf6dcc0,
      hemiGround: 0x8a5b41,
      exposure: 1.2,
    },
  },
  {
    number: 'IV',
    title: 'The Deep',
    heading: 'Two hundred steps down.',
    place: 'Lower terraces',
    time: '17:05',
    objective: 'Reach the pump room',
    recap: 'The cut holds. The ramp drops two hundred steps into concrete the company never mapped.',
    start: { x: 0, z: -19, yaw: Math.PI },
    enemies: ['raider', 'raider', 'marshal', 'marshal', 'marshal', 'marshal', 'marshal', 'raider', 'raider', 'raider', 'marshal', 'marshal'],
    spawns: [p(-21, 18), p(-20, 4), p(-17, 11), p(-15, 15), p(6, 16), p(18, 18), p(21, 13), p(20, -7), p(14, -4), p(4, 4), p(-5, 5), p(-10, 8)],
    story: [
      'Two hundred steps down, the Quarry changes. The terraces give way to concrete, then to a corridor the company cut in 1974 and never put on a map.',
      'Hale’s marshals hold the pump room. Mara is behind that door. Under the pumps, something is grinding at the seam they opened.',
    ],
    radio: [
      { at: 9, text: 'This is the pump room. She is not talking. She keeps looking at the floor.' },
      { at: 5, text: 'Rook, the floor is moving. Whatever she was warning them about — it is awake.' },
      { at: 2, text: 'The pumps just stopped. Rook, the pumps stopped.' },
    ],
    outro: [
      'The pump room is open. Mara’s jacket is on the hook, her radio still warm. She is not here — she is lower, at the face, with Hale.',
      'The grinding under the floor is louder now. You take the last stair down.',
    ],
    clearTitle: 'The pump room is empty.',
    downLine: 'The water is colder than you expect. You climb back up the steps and start again.',
    journal: {
      title: 'The pump room',
      body: 'Mara’s jacket on the hook, her radio still warm. The pumps are running dry. Chalk on the wall, in her hand: “Hale is at the face. Do not follow me. — M.”',
    },
    mood: {
      sky: 0x7f959a,
      fog: 0x7f959a,
      near: 34,
      far: 100,
      sun: 1.8,
      sunColor: 0xd7e2ea,
      hemi: 2,
      hemiSky: 0xc8dde3,
      hemiGround: 0x5f5b52,
      exposure: 1.1,
    },
  },
  {
    number: 'V',
    title: 'The Foreman',
    heading: 'Tell me I am wrong.',
    place: 'The seam',
    time: '21:40',
    objective: 'Put down Hale',
    recap: 'The pump room was empty. Only the last stair is left.',
    start: { x: 0, z: 13, yaw: 0 },
    enemies: ['foreman', 'marshal', 'marshal', 'marshal', 'marshal', 'marshal', 'marshal'],
    spawns: [p(0, -19), p(-15, 15), p(18, 18), p(-20, 4), p(20, -7), p(-5, 5), p(4, -7)],
    story: [
      'The seam is a black mouth at the bottom of the Quarry, propped open with stolen pit supports. Hale stands in front of it like he owns the dark.',
      '“You are the cutter,” he says. “Tell me I am wrong. Tell me there is nothing down there worth a whole crew.” He does not wait for an answer.',
    ],
    radio: [
      { at: 4, text: 'Hale, the supports. The supports are moving.' },
      { at: 1, text: 'Rook — the seam. Close the seam.' },
    ],
    bossRadio: 'Hale is not slowing down. He has the whole seam behind him.',
    outro: [
      'Hale goes down in the gravel. The supports creak, then hold.',
      'Behind the seam, on the radio channel, a woman’s voice — tired, annoyed, alive: “Rook. You took your time.”',
      'You wedge the seam shut with the Foreman’s own steel and climb the two hundred steps with your sister’s voice in your ear. The Quarry is quiet again. Not empty. Quiet.',
      'Above you, the shift horn sounds for the first time in nine days.',
    ],
    clearTitle: 'The Quarry is quiet.',
    downLine: 'Hale steps back and lets the dark have you. You wake at the top of the stairs with his voice still in the room.',
    journal: {
      title: 'The seam',
      body: 'The shaft the company sealed in 1974, propped open with stolen pit supports. Behind it, a cavity the survey maps leave blank. Hale’s last entry in the job book: “Worth a whole crew.”',
    },
    mood: {
      sky: 0x223039,
      fog: 0x223039,
      near: 26,
      far: 96,
      sun: 1.7,
      sunColor: 0x9cc2e0,
      hemi: 1.6,
      hemiSky: 0x8fb2c8,
      hemiGround: 0x3a3a35,
      exposure: 1.32,
    },
  },
]
