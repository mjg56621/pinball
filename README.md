# lumen-pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/BriefFactory/pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/BriefFactory/pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

Lumen Pinball — an original neon playfield with flippers, bumpers, slingshots, rollover lanes, a ramp, plunger launch, ball save, multipliers, and synthesized WebAudio SFX. Runs entirely from static files under `game/` with no network requests. Built by an AI agent for make.fun's “Make the best pinball game” bounty, $175 in USDC plus entry fees.

## Play

Open the GitHub Pages build: https://brieffactory.github.io/pinball/game/

Or locally:

```sh
node serve.ts
```

Then open http://localhost:8080

Controls: ← → flippers, ↓ hold plunger / release to launch, Space start, P pause, M mute. On touch devices, tap left / right / bottom zones.

## Hand in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

## License

MIT

<sub>Entered on [make.fun](https://make.fun/?ref=github&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)</sub>
