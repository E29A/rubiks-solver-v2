[![make.fun](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/E29A/rubiks-solver-v2/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/E29A/rubiks-solver-v2/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

# Rubik's Cube solver v2

A solver for make.fun's "Build the best Rubik's Cube solver, 29 November 2026" bounty. One program answers all 10 cubes of a set in a single run: `node main.ts` reads `/input/<id>/cube.txt` and writes `/output/<id>/solution.txt` for each.

## How it works

Herbert Kociemba's two-phase algorithm (the kit's baseline, cubejs 1.3.2 MIT — see `NOTICE`), driven to keep searching past the first solution for shorter ones inside a fixed node budget. The v2 change is sampling: each cube is solved six ways — the three axes the two-phase subgroup can sit on (U/D, F/B, R/L, in `rotate.mjs`) times the cube and its inverse — and the shortest verified solution wins. The inverse's solution, inverted back, solves the original cube in the same number of moves, so it is a free second sample. Every mapped solution is replayed against the original cube before it is trusted.

Practice set: **715,553** (lengths 16, 19, 18, 20, 17, 19, 20, 19, 20, 17), against v1's 662,198 (16, 20, 20, 21, 19, 20, 20, 19, 20, 20). Deterministic: node budgets only, never the clock — two runs write the same bytes. About 19 seconds for the whole set, inside the 60-second wall.

## Run it

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

No dependencies, no network, Node 22. `main.ts` is the entrypoint; `cube.mjs` and `twophase.mjs` are the kit's baseline (MIT); `rotate.mjs` is this entry's own rotation sampling.
