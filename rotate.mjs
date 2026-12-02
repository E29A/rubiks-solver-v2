// Whole-cube rotations for rubiks-cube-solver-01 v2, written for this entry.
//
// Why rotations: the two-phase solver's phase-1 subgroup is tied to one axis
// (U/D). The same physical cube, looked at from another side, is a different
// two-phase problem: the search finds different solutions of different lengths.
// Trying the three axes (U/D, F/B, R/L) and the inverse cube multiplies the
// independent samples the node budget buys, and the shortest verified solution
// wins. Nothing here depends on the practice set: the rotations are the cube's
// own 24 orientations, and the inverse is the cube's own inverse.
//
// A rotation is a permutation of the 54 facelets. A facelet is a (position,
// normal) pair on the cube's surface; a rotation moves both. Centres never move
// under face turns, so a rotation cannot be a Cube state of the kit's cubie
// model — instead the cube is relabelled: the facelet string is permuted and
// its letters remapped through the face map (the face whose centre moved where),
// then parsed back with Cube.fromFacelets. A move in the rotated frame maps
// back through the inverse face map, same power: a rotation preserves turn
// direction. Every mapped solution is replayed against the original cube
// before it is trusted (see main.ts).

import { Cube } from './cube.mjs';

export const FACES = 'URFDLB';

// The 54 facelets' 3D coordinates, faces in the order U, R, F, D, L, B, nine
// facelets each, row by row as the face is seen from outside (U up for R, F, L
// and B, F at the bottom of U's picture and at the top of D's). U is +y, R +x,
// F +z; D, L, B the negatives.
function faceletCoord(f, r, c) {
  switch (f) {
    case 0: return [c - 1, 1, r - 1]; // U
    case 1: return [1, 1 - r, 1 - c]; // R
    case 2: return [c - 1, 1 - r, 1]; // F
    case 3: return [c - 1, -1, 1 - r]; // D
    case 4: return [-1, 1 - r, c - 1]; // L
    case 5: return [1 - c, 1 - r, -1]; // B
    default: throw new Error('no face ' + f);
  }
}

const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

const FACELETS = [];
for (let f = 0; f < 6; f++) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) FACELETS.push([faceletCoord(f, r, c), NORMALS[f]]);
  }
}

const keyOf = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX_OF = new Map(FACELETS.map(([p, n], i) => [keyOf(p, n), i]));

/**
 * A rotation as a facelet permutation: the facelet now at index i is the one
 * that was at perm[i]. `fn` maps a 3D vector through the rotation.
 */
function rotationPerm(fn) {
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    const [p, n] = FACELETS[i];
    perm[i] = INDEX_OF.get(keyOf(fn(...p), fn(...n)));
  }
  return perm;
}

// Pitch forward (U -> F) and roll right (U -> R): with the identity these put
// each of the three axes up in turn, which is all the two-phase search cares
// about. (The other 21 orientations spin about the same three axes.)
export const ROT_IDENTITY = Array.from({ length: 54 }, (_, i) => i);
export const ROT_PITCH = rotationPerm((x, y, z) => [x, -z, y]); // U -> F
export const ROT_ROLL = rotationPerm((x, y, z) => [y, -x, z]); // U -> R
export const AXES = [ROT_IDENTITY, ROT_PITCH, ROT_ROLL];

/**
 * The face map of a rotation: fm[old face] = the face now holding that face's
 * centre. The centre facelet of face f sits at index 9f + 4.
 */
export function faceMapOf(perm) {
  const fm = new Array(6);
  for (let f = 0; f < 6; f++) fm[Math.floor(perm[9 * f + 4] / 9)] = f;
  return fm;
}

/** The inverse of a face map. */
export function invertFaceMap(fm) {
  const inv = new Array(6);
  for (let f = 0; f < 6; f++) inv[fm[f]] = f;
  return inv;
}

/**
 * The cube `facelets` looks like from a rotated viewpoint: facelets permuted,
 * letters remapped through the face map. The result parses as a cube (its
 * centres land on their own faces by construction).
 */
export function relabelCube(facelets, perm, fm) {
  let out = '';
  for (let i = 0; i < 54; i++) out += FACES[fm[FACES.indexOf(facelets[perm[i]])]];
  return out;
}

/** The inverse cube: the cubie permutation run backwards. */
export function inverseCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

/** The inverse of one move number: quarter turns swap direction, halves stay. */
export function invertMove(m) {
  const power = m % 3;
  return (m / 3 | 0) * 3 + (power === 0 ? 2 : power === 2 ? 0 : 1);
}

/**
 * Map a move from a rotated frame back to the cube's own frame: the move's
 * face goes through the inverse face map, its power is unchanged.
 */
export function unrotateMove(m, inverseFaceMap) {
  return inverseFaceMap[(m / 3) | 0] * 3 + (m % 3);
}
