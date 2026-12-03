# Crosscut — A Quarry Story

A single-player, story-driven voxel shooter that runs as a **desktop application**.
Five chapters take you down through a silent quarry: a briefing, a yard full of
hostiles, a story beat when the last one falls, then the next chapter — all the way
to the seam at the bottom.

There is no round timer, no respawn countdown and no restart from the beginning.
You carry 250 health between fights, it recovers when you stay out of fire, and
going down sends you back to the start of the **current chapter**. Progress is
kept.

![Crosscut](public/favicon.svg)

## The story

Nine days ago the Quarry stopped answering. No trucks on the access road, no
shift horn at dusk. One message arrived from your sister Mara, eleven words long:

> They found a seam under the south wall. Don't come.

You came anyway.

You are **Rook**, a cutter who left the Quarry seven years ago. Mara stayed and
ran the night crew. The yard is held by the **Ash Line**, scavengers stripping
the pit under a man called **the Foreman** — Hale — who is cutting into a sealed
shaft the old company buried on purpose. Mara's voice is still on the yard
channel. Her jacket is still on the hook. She is somewhere below, and the seam
is opening.

The campaign follows the descent:

| Chapter | Title | Where | What happens |
| --- | --- | --- | --- |
| I | The Gate | Quarry yard | The gate has been cut off its hinges. Six pickets hold the gravel where the morning shift used to queue. |
| II | The Workshop | Crew workshop | Mara's terminal is still warm. Her last log names the seam — and Hale. |
| III | The Cut | Storage cut | The Ash Line is stripping the pit supports to widen the ramp. If they give, the south wall goes with them. |
| IV | The Deep | Lower terraces | Two hundred steps down, the pump room. Mara's jacket, her radio, no Mara. |
| V | The Foreman | The seam | Hale, his marshals, and a black mouth in the floor propped open with stolen steel. |

Story briefings, in-level radio lines, chapter outros and the ending are in
`src/shared/campaign.ts`. The premise is above; the last chapter is best played
unspoiled.

## The game

Crosscut is a first-person shooter built on a hand-rolled 60 Hz simulation and a
procedural low-poly rendering layer (Three.js). Everything you see — the quarry
walls, containers, workshop, crates, weapons, enemies — is generated in code;
there are no texture or model assets to download.

- **Five chapters**, each with its own enemy mix, spawn layout, objective, radio
  lines and lighting (dawn haze, overcast, ochre dusk, storm light, night).
- **Permadead enemies.** Every hostile you put down stays down for the chapter.
  Clear them all and the story advances.
- **A real health pool.** 250 HP, enemy shots cost 8–15, headshots 1.4×. Health
  regenerates after roughly five seconds without taking fire.
- **Two weapons.** A rifle with controlled spray and a faster knife, plus
  bunny-hop movement and air control.
- **Stimpacks.** Two per chapter, `f` to use, 90 health each. A limited tactical
  heal that refills when the next chapter starts.
- **Headshot stagger.** A headshot that does not kill throws off the target's
  next shot, so precision buys you breathing room.
- **Boss finale.** Hale has 460 HP, his own damage profile and six marshals —
  and enrages below 40% health, firing faster and hitting harder.
- **Story journal.** Clearing a chapter files an entry you can reread from the
  title screen or the pause menu; later chapters also open with a recap.
- **Saved progress.** Unlocked chapter, story completion, kills and deaths are
  stored locally. No account, no server, no telemetry.
- **Desktop first.** The game ships as an Electron app; the same build also runs
  in a browser as a mirror.

### Enemies

| Enemy | Health | Damage | Notes |
| --- | --- | --- | --- |
| Scavenger | 90 | 8 | Chapter I pickets; slow, inaccurate |
| Ash Raider | 120 | 10 | Chapters II–IV |
| Marshal | 165 | 13 | Chapters III–V, better aim |
| The Foreman | 460 | 15 | Chapter V boss |

## Gameplay

1. Pick **Begin the story** (or **Continue** from your highest unlocked chapter).
2. Read the chapter briefing — it sets the place, the objective and the stakes.
3. Clear every hostile in the level. Hostiles never respawn.
4. Use a stimpack with `f` when the fight goes badly — you carry two per
   chapter, 90 health each. Out of combat, health also regenerates.
5. The chapter outro plays and a journal entry is filed; continue to the next
   briefing.
6. Finish Chapter V to close the story.

Getting shot does not end the run. Health recovers out of combat, so the rhythm
is to break contact, heal, and re-engage — not to die in three hits. If you do go
down, the chapter restarts with full health and all its enemies; your unlocked
chapter and totals are untouched.

`Tab` opens the field log: every hostile in the chapter, its type, and whether it
is still standing.

### Controls

| Action | Key |
| --- | --- |
| Move | `w` `a` `s` `d` |
| Look | Mouse |
| Fire | Left click |
| Aim | Right click |
| Jump / bunny hop | Hold `Space` |
| Reload | `r` |
| Rifle / knife | `1` / `2` |
| Stimpack | `f` |
| Field log | `Tab` |
| Pause | `Esc` |
| Fullscreen (app) | `F11` |

## Install

### Requirements

- **macOS on Apple Silicon** for the packaged `.app` (the included
  `electron-builder` target is `mac-arm64`).
- **Bun** 1.3+ — https://bun.sh
- **Node.js** is not required for the app itself; the Netlify deploy tooling uses
  `npx` if you want to redeploy the web mirror.

### 1. Get the code

```sh
git clone https://github.com/wojackbro/crosscut.git
cd crosscut
```

### 2. Install dependencies

```sh
bun install
```

This installs Three.js, the bundled fonts, Vite, TypeScript, Wrangler and the
Electron toolchain. The Electron runtime is a large download the first time.

### 3. Run the app

```sh
bun run app
```

That builds the client and opens Crosscut in its own window. The build output is
written to `dist/client` and loaded from disk — the game does not need a local
web server.

### 4. Build a standalone application

```sh
bun run package
```

The app is written to:

```
release/mac-arm64/Crosscut.app
```

Open it with:

```sh
open release/mac-arm64/Crosscut.app
```

Optionally build a `.dmg`:

```sh
bun run dist
```

The `.app` and `.dmg` are **not committed** — `release/` is ignored. Build them
from source. The app is unsigned, so a copy moved to another Mac may need
right-click → Open the first time.

### Browser mirror (optional)

```sh
bun run dev          # http://127.0.0.1:5178, hot reload
bun run build        # dist/client + the Worker bundle
bun run preview      # http://127.0.0.1:8796 through Wrangler
```

`deploy.json` deploys the same build to Freebuff Sites. The live mirror is
https://crosscut-game.netlify.app and
https://crosscut-v4xmld.freebuff.site.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/shared/campaign.ts` | Chapters, story text, radio lines, enemy archetypes, health tuning, lighting |
| `src/shared/game.ts` | Combat, enemy AI, chapter phases, stimpacks, enrage, retry |
| `src/shared/physics.ts` | Movement, collision, weapon spray, input validation |
| `src/shared/navigation.ts` | Ground navigation graph used by enemies |
| `src/shared/world.ts` | Arena geometry, cover, spawn points, ray tests |
| `src/shared/session.ts` | Session control and saved progress |
| `src/client/main.ts` | Campaign menus, briefings, HUD, field log, input |
| `src/client/scene.ts` | Procedural voxel art, weapons, per-chapter lighting, effects |
| `src/client/style.css` | Typography, menu, story cards, HUD |
| `electron/main.cjs` | Desktop shell (window, no menu bar, F11) |
| `src/worker/index.ts` | Static asset worker for the optional web build |
| `scripts/build-worker.ts` | Bundles the worker for Sites |

## Verify

```sh
bun run typecheck
bun test tests
bun run build
```

The 34 tests cover movement and collision, campaign phase transitions, permanent
enemy deaths, death and retry, health regeneration, stimpack charges, headshot
stagger, the boss enrage, accuracy counters, damage tuning, ammo and fire rate,
input flooding, chapter-transition and retry input, progress persistence, story
data and navigation between every spawn.

## Notes

- Local records live in the app's local storage and reset if that storage is
  cleared.
- The game targets mouse and keyboard; touch devices are told so instead of
  receiving a broken control scheme.
- There is no multiplayer, no backend and no analytics.
