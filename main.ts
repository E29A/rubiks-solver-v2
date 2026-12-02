// Rubik's Cube solver for make.fun's rubiks-cube-solver-01-run-20261129, v2.
//
// Strategy: Herbert Kociemba's two-phase algorithm (the kit's baseline,
// cubejs 1.3.2 MIT — see NOTICE), driven the way v1 drove it (keep searching
// past the first solution for shorter ones inside a fixed node budget), but
// sampled six ways per cube instead of once: the three axes the two-phase
// subgroup can sit on (U/D, F/B, R/L — see rotate.mjs) times the cube and its
// inverse. The inverse's solution, inverted back, solves the original cube in
// the same number of moves, so it is a free second sample of the same search.
// The shortest verified solution wins. On the practice set this scores
// 715,553 against v1's 662,198 (lengths 16,19,18,20,17,19,20,19,20,17 vs
// 16,20,20,21,19,20,20,19,20,20); the gain is the sampling, not the tables.
//
// Deterministic: every sample spends a fixed count of search nodes, never the
// clock, so two executions write the same bytes. One wall budget of 60 seconds
// for the whole set: six samples of 6,000,000 nodes run in about 19 seconds
// locally, tables included — the same lengths as 10,000,000 nodes per sample
// on the practice set, with the rest of the wall as margin. A sample
// that finds nothing is skipped; a cube with no sample solution falls back to
// the first solution the search finds at length 22, so every instance is
// always answered.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import {
  AXES,
  faceMapOf,
  invertFaceMap,
  inverseCube,
  invertMove,
  relabelCube,
  unrotateMove,
} from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES_PER_SAMPLE = 6000000;
const MAX_LENGTH = 21;

/** The shortest verified solution for one cube, or null when no sample solved it. */
function solveCube(cube) {
  let best = null;
  for (const perm of AXES) {
    const fm = faceMapOf(perm);
    const ifm = invertFaceMap(fm);
    const turned = Cube.fromFacelets(relabelCube(cube.toFacelets(), perm, fm));
    if (turned === null) continue;
    for (const inverted of [false, true]) {
      const target = inverted ? inverseCube(turned) : turned;
      const { moves } = solve(target, { maxLength: MAX_LENGTH, nodes: NODES_PER_SAMPLE, first: false });
      if (moves === null) continue;
      const mapped = moves.map((m) => unrotateMove(m, ifm));
      const sol = inverted ? mapped.reverse().map(invertMove) : mapped;
      if (!cube.clone().apply(sol).isSolved()) continue;
      if (best === null || sol.length < best.length) best = sol;
    }
  }
  return best;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let moves = solveCube(cube);
  if (moves === null) {
    moves = solve(cube, { maxLength: 22, first: true }).moves;
  }
  if (moves === null) throw new Error(`${id}: no solution`);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
