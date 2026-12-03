# Crosscut — A Quarry Story

A single-player, story-driven voxel shooter that runs as a desktop application.
Five chapters take you down through a silent quarry: a briefing, a level full of
hostiles, a story beat when the last one falls, then the next chapter.

This is not a round-based deathmatch. There is no respawn and no match timer.
You carry 250 health between fights, it regenerates when you stay out of fire,
and going down sends you back to the start of the **current chapter** — never to
the beginning of the story.

## Play

The finished app is built into `release/mac-arm64/Crosscut.app`. Open it from
Finder, or:

```sh
open release/mac-arm64/Crosscut.app
```

Run it from source instead:

```sh
bun install
bun run app          # builds the client, then opens the Electron app
```

Build the application package:

```sh
bun run package      # release/mac-arm64/Crosscut.app
bun run dist         # signed-less .dmg in release/
```

## The campaign

| Chapter | Title | Place | Hostiles |
| --- | --- | --- | --- |
| I | The Gate | Quarry yard | 6 |
| II | The Workshop | Crew workshop | 8 |
| III | The Cut | Storage cut | 10 |
| IV | The Deep | Lower terraces | 12 |
| V | The Foreman | The seam | 6 marshals + the Foreman |

Story briefings, radio lines, chapter-outro text, enemy mixes, spawn points and
each level's lighting live in `src/shared/campaign.ts`.

Progress (unlocked chapter, completed story, kills, deaths) is saved in the
app's local storage. There is no account and no server.

## Controls

`w a s d` move · mouse look · left click fire · right click aim · space jump
(hold to bunny hop) · `r` reload · `1`/`2` rifle/knife · `tab` field log ·
`esc` pause · `F11` fullscreen.

## Layout

- `src/shared/campaign.ts`: chapters, story, enemy archetypes, health tuning.
- `src/shared/game.ts`: combat, enemy AI, chapter phases, regeneration.
- `src/shared/physics.ts`: movement, collision, weapon spray.
- `src/shared/navigation.ts`: the bots' ground navigation graph.
- `src/shared/session.ts`: session control and saved progress.
- `src/shared/world.ts`: arena geometry, cover and spawn points.
- `src/client/scene.ts`: procedural voxel art, per-chapter lighting, effects.
- `src/client/main.ts`: campaign menus, briefings, HUD and field log.
- `electron/main.cjs`: the desktop shell.
- `src/worker/index.ts`: static asset worker used by the optional web build.

## Web build

`bun run build` still produces `dist/client` plus the Worker bundle, and
`deploy.json` deploys it to Freebuff Sites. The game is the desktop app; the web
build exists so the same code can be shared and tested in a browser.

## Verify

```sh
bun run typecheck
bun test tests
bun run build
```

Tests cover collision and momentum, campaign phase transitions, durable enemy
deaths, chapter retry, health regeneration, damage tuning, input flooding,
progress persistence and navigation between every spawn.
