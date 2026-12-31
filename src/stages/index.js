// The stages, in the order you live them: six on the way to being human, and
// three on the way to whatever comes after.
import pool from './pool.js';
import reef from './reef.js';
import shore from './shore.js';
import night from './night.js';
import canopy from './canopy.js';
import savanna from './savanna.js';
import city from './city.js';
import lattice from './lattice.js';
import chorus from './chorus.js';

export const STAGE_LIST = [pool, reef, shore, night, canopy, savanna, city, lattice, chorus];
STAGE_LIST.forEach((s, i) => { s.n = i + 1; });
export const STAGES = Object.fromEntries(STAGE_LIST.map((s) => [s.n, s]));
export const FINAL_STAGE = STAGE_LIST.length;
