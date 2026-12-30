#!/usr/bin/env node
// Unit tests for the simulation: geometry, every stage's layout, perception,
// fighting, growing, dying, and the Lineage.
import assert from 'node:assert/strict';
import { NavGrid, dist, inShape, pushOut, sdf, yawTo, fwd } from '../src/geom.js';
import { Game } from '../src/game.js';
import { Lineage, temperament, TOTAL_ROUTES } from '../src/lineage.js';
import { Progress } from '../src/saves.js';
import { STAGE_LIST, STAGES } from '../src/stages/index.js';
import { CRITTERS, FORMS } from '../src/data.js';

let failed = 0;
const test = (name, fn) => {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.stack.split('\n').slice(0, 3).join('\n     ')}`); }
};
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const run = (g, secs, inp = {}) => { for (let i = 0; i < secs * 30; i++) { g.update(1 / 30, typeof inp === 'function' ? inp(g) : inp); g.events.length = 0; } };

test('geom: yaw and forward agree', () => {
  for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 1]]) {
    const f = fwd(yawTo(0, 0, dx, dz)), l = Math.hypot(dx, dz);
    assert.ok(Math.abs(f.x - dx / l) < 1e-9 && Math.abs(f.z - dz / l) < 1e-9);
  }
});

test('geom: shapes, pushing out and signed distance', () => {
  assert.ok(sdf({ x: 0, z: 0, r: 2 }, 0, 0) < 0);
  assert.ok(Math.abs(sdf({ x: 0, z: 0, w: 4, d: 2 }, 3, 0) - 1) < 1e-9);
  assert.ok(inShape({ a: [0, 0], b: [10, 0], w: 2 }, 5, 0.9));
  assert.ok(!inShape({ a: [0, 0], b: [10, 0], w: 2 }, 5, 1.1));
  const p = pushOut({ x: 0, z: 0, r: 1 }, 1.2, 0, 0.5);
  assert.ok(p && Math.abs(p.x - 1.5) < 0.01);
  assert.equal(pushOut({ x: 0, z: 0, r: 1 }, 3, 0, 0.5), null);
});

test('geom: A* goes round a wall', () => {
  const wall = { x: 0, z: 0, w: 2, d: 16 };
  const n = new NavGrid({ x0: -10, x1: 10, z0: -10, z1: 10 }, (x, z) => sdf(wall, x, z) < 0.5);
  const path = n.path(-6, 0, 6, 0);
  assert.ok(path && path.length >= 2);
  assert.ok(path.some((pt) => Math.abs(pt.z) > 7), 'it must go round the end of the wall');
});

test('data: forms and critters are complete', () => {
  for (const s of STAGE_LIST) assert.ok(FORMS[s.form], s.form);
  for (const [k, c] of Object.entries(CRITTERS)) {
    assert.ok(c.name && c.behaviour && c.r > 0, k);
    if (['hunter', 'rival', 'sleeper'].includes(c.behaviour)) assert.ok(c.dmg && c.sight && c.windup && c.cooldown, k);
  }
});

for (const S of STAGE_LIST) {
  test(`stage ${S.n} (${S.id}): routes, styles, things and critters`, () => {
    const g = new Game({ stage: S });
    assert.equal(Object.keys(S.routes).length, 3);
    assert.deepEqual(Object.values(S.routes).map((r) => r.style).sort(), ['shadow', 'spark', 'tooth']);
    for (const [id, r] of Object.entries(S.routes)) {
      assert.ok(r.name && r.hint && r.blurb, id);
      assert.ok(S.bot?.[id], `bot script for ${id}`);
    }
    for (const th of g.things) if (th.kind === 'goal') assert.ok(S.routes[th.route], th.route);
    const ids = new Set();
    for (const c of g.critters) { assert.ok(!ids.has(c.id), `duplicate ${c.id}`); ids.add(c.id); }
    assert.ok(g.critters.length > 0 && g.things.length > 0);
    // you don't start inside anything
    assert.ok(!g.solidAt(g.player.x, g.player.z, g.player.layer, g.pr * 0.5, true), 'start is clear');
    if (g.player.layer === 'canopy') assert.ok(g.onPlatform(g.player.x, g.player.z));
  });

  test(`stage ${S.n} (${S.id}): everything you need can be reached`, () => {
    const g = new Game({ stage: S });
    // let every passable thing be passable, then flood from the start on each layer
    g.flags.bladder = true; g.vars.tide = 1; g.navV++;
    for (const th of g.things) {
      if (th.kind === 'food') continue;
      const layer = th.layer === 'all' ? 'ground' : th.layer;
      const n = g.nav(layer, g.pr, null, true);
      const from = layer === g.player.layer ? g.player : (g.things.find((t) => t.layer === layer && t.kind === 'use') || th);
      const c = n.cellOf(th.x, th.z), near = n.nearestOpen(c.i, c.j, 4);
      assert.ok(near, `${th.id} is buried in something`);
      const path = n.path(from.x, from.z, th.x, th.z, 80000);
      assert.ok(path, `${th.id} (${th.kind}) at ${th.x},${th.z} cannot be reached on the ${layer}`);
    }
  });
}

test('perception: crouching in cover hides you; standing in the open does not', () => {
  const S = STAGES[2];
  const g = new Game({ stage: S });
  const raker = g.critter('raker');
  const kelp = g.zones.find((z) => z.look === 'kelp');
  Object.assign(g.player, { x: kelp.x, z: kelp.z });
  Object.assign(raker, { x: kelp.x, z: kelp.z + 5, yaw: yawTo(kelp.x, kelp.z + 5, kelp.x, kelp.z), state: 'patrol', frozen: false });
  g.update(1 / 30, { crouch: true });
  assert.ok(g.player.hidden);
  assert.equal(g.canSee(raker), false);
  g.update(1 / 30, { crouch: false });
  assert.equal(g.player.hidden, false);
  assert.equal(g.canSee(raker), true);
});

test('hunters notice, chase and bite; you die and come back', () => {
  const g = new Game({ stage: STAGES[4] });
  const s1 = g.critter('s1');
  Object.assign(g.player, { x: s1.x, z: s1.z - 3 });
  s1.yaw = yawTo(s1.x, s1.z, g.player.x, g.player.z);
  let died = false;
  for (let i = 0; i < 30 * 20 && !died; i++) { g.update(1 / 30, {}); died ||= g.events.some((e) => e.type === 'death'); g.events.length = 0; }
  assert.ok(died, 'the snapper should kill a shrew that stands still in front of it');
  run(g, 3);
  assert.equal(g.dead, false);
  assert.equal(g.player.x, STAGES[4].start[0]);
  assert.equal(g.deaths, 1);
});

test('eating grows you, and a grown body can take what a small one cannot', () => {
  const g = new Game({ stage: STAGES[1] });
  const great = g.critter('great');
  assert.ok(g.stage.tough(g, great));
  for (const th of g.things.filter((t) => t.kind === 'food').slice(0, 12)) g.eat(th);
  assert.equal(g.growth, 1);
  assert.equal(g.stage.tough(g, great), null);
  assert.ok(g.pr > FORMS.cell.r);
});

test('a sneak bite does triple damage', () => {
  const g = new Game({ stage: STAGES[2] });
  g.setFlag('jaws');
  const r = g.critter('raker');
  Object.assign(g.player, { x: r.x, z: r.z + r.def.r + 0.5, yaw: yawTo(r.x, r.z + r.def.r + 0.5, r.x, r.z) });
  r.yaw = 0; r.frozen = true;
  const hp = r.hp;
  g.act();
  assert.ok(hp - r.hp >= 3 - 1e-9, `took ${hp - r.hp}`);
});

test('the shore: the channel is mud at low tide and water at high tide', () => {
  const g = new Game({ stage: STAGES[3] });
  g.update(1 / 30, {});
  assert.equal(g.waterAt(4.5, -10), false);
  run(g, 24);
  assert.ok(g.vars.tide > 0.9);
  assert.equal(g.waterAt(4.5, -10), true);
});

test('the shore: walking up the dry channel suffocates you', () => {
  const g = new Game({ stage: STAGES[3] });
  Object.assign(g.player, { x: 4.5, z: 4 });
  let died = false;
  for (let i = 0; i < 30 * 30 && !died && !g.result; i++) { g.update(1 / 30, { mx: 0, mz: -1 }); died = g.dead; g.events.length = 0; }
  assert.ok(died && !g.result);
});

test('the pool: the bloom burns unless you carry a guest', () => {
  const g = new Game({ stage: STAGES[1] });
  Object.assign(g.player, { x: 21, z: 4 });
  g.update(1 / 30, {});
  assert.ok(g.player.hp < 100);
  g.setFlag('guest');
  const hp = g.player.hp;
  run(g, 1);
  assert.ok(g.player.hp >= hp);
});

test('the canopy: you cannot step off a branch, and the cat smells you downwind', () => {
  const S = STAGES[5];
  const g = new Game({ stage: S });
  const p = g.player;
  run(g, 3, { mx: 1, mz: 0 });
  assert.ok(g.onPlatform(p.x, p.z), 'still on the branches');
  const cat = g.critter('cat');
  g.vars.wind = 0; // blowing north (-z)
  Object.assign(p, { layer: 'ground', x: 0, z: 0 });
  Object.assign(cat, { x: 0, z: -10 });
  assert.ok(S.smell(g, cat) > 0, 'downwind: smelled');
  Object.assign(cat, { x: 0, z: 10 });
  assert.equal(S.smell(g, cat), 0, 'upwind: not smelled');
});

test('the savanna: a burning branch comes off the tree from any side, and burns down', () => {
  for (const [dx, dz] of [[0, 2.2], [2.2, 0], [0, -2.2], [-2.2, 0]]) {
    const g = new Game({ stage: STAGES[6] });
    const tree = g.thing('branch');
    Object.assign(g.player, { x: tree.x + dx, z: tree.z + dz, yaw: yawTo(tree.x + dx, tree.z + dz, tree.x, tree.z) });
    g.updateFocus();
    assert.equal(g.focus?.thing, tree, `from ${dx},${dz}`);
    g.use();
    assert.ok(g.carrying('ember'), `from ${dx},${dz}`);
  }
  // even with a stick in your hand: the stick goes down, the branch comes up
  const g = new Game({ stage: STAGES[6] });
  const stick = g.thing('stick'), tree = g.thing('branch');
  Object.assign(g.player, { x: tree.x - 2.2, z: tree.z, yaw: yawTo(tree.x - 2.2, tree.z, tree.x, tree.z) });
  stick.carried = true; g.player.carrying = stick;
  g.updateFocus(); g.use();
  assert.ok(g.carrying('ember') && !stick.carried);
  run(g, 80);
  assert.ok(!g.carrying('ember'));
  assert.ok(g.thing('ember').gone, 'burnt out');
});

test('lineage: records routes, keeps one path, and reads a temperament', () => {
  const lin = new Lineage(memory());
  for (const S of STAGE_LIST) {
    const route = Object.keys(S.routes)[0];
    lin.record(S, route, { t: 60, deaths: 1 });
  }
  assert.equal(lin.data.path.length, 6);
  assert.equal(lin.data.runs, 1);
  assert.equal(lin.temperament.title, 'The Hunter');
  // going back and choosing again rewrites the path from there
  lin.record(STAGES[3], 'tide', { t: 30, deaths: 0 });
  assert.equal(lin.data.path.length, 3);
  assert.equal(lin.data.path[2].route, 'tide');
  const again = new Lineage(lin.storage);
  assert.equal(again.found, 7);
  assert.equal(TOTAL_ROUTES, 18);
  assert.equal(temperament([{ style: 'tooth' }, { style: 'shadow' }]).title, 'The Ambusher');
  assert.equal(temperament([{ style: 'tooth' }, { style: 'shadow' }, { style: 'spark' }]).title, 'The Balanced');
});

test('progress: remembers the stage you reached', () => {
  const pr = new Progress(memory());
  assert.equal(pr.get(), null);
  pr.set(4);
  assert.equal(pr.get().stage, 4);
  pr.clear();
  assert.equal(pr.get(), null);
});

process.exit(failed ? 1 : 0);

test('the reef: swim near the surface and the Skimmer dives on you; get down and it misses, stay down and it leaves', () => {
  const evs = (g, secs, inp) => { const seen = []; for (let i = 0; i < secs * 30; i++) { g.update(1 / 30, inp); seen.push(...g.events.map((e) => e.type)); g.events.length = 0; } return seen; };
  // stay high: seen, circled, struck
  let g = new Game({ stage: STAGES[2] });
  let seen = evs(g, 2, { up: true });
  assert.ok(g.player.alt <= STAGES[2].sky.max + 1e-9 && g.highUp, 'swims up, but only so far');
  seen.push(...evs(g, 8, {}));
  assert.ok(seen.includes('birdSpot'), 'seen from above');
  assert.ok(seen.includes('birdDive') && seen.includes('birdHit'), `struck: ${seen.filter((e) => e.startsWith('bird'))}`);
  assert.ok(g.player.hp < g.player.maxHp);
  // dive away when it folds its wings: it misses
  g = new Game({ stage: STAGES[2] });
  seen = evs(g, 2, { up: true });
  for (let i = 0; i < 300 && g.bird.state !== 'diving'; i++) { g.update(1 / 30, {}); seen.push(...g.events.map((e) => e.type)); g.events.length = 0; }
  assert.equal(g.bird.state, 'diving');
  seen.push(...evs(g, 1.5, { down: true }));
  assert.ok(seen.includes('birdMiss') && !seen.includes('birdHit'), `missed: ${seen.filter((e) => e.startsWith('bird'))}`);
  assert.equal(g.player.hp, g.player.maxHp);
  seen = evs(g, 10, { down: true });
  assert.equal(g.bird.state, 'away', 'gives up and goes');
  // swimming at the usual depth never draws it
  g = new Game({ stage: STAGES[2] });
  seen = evs(g, 20, {});
  assert.ok(!seen.includes('birdSpot'));
});
