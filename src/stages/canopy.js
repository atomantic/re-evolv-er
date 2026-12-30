// Stage 5: an African forest, thinning as the world dries. You are a forest
// ape, at home in the branches. The ground belongs to the Cat, and the wind
// carries your smell to it.
//   Tooth  (leader): fatten on fruit, then face down Big Brow on the great fig
//   Shadow (edge):   climb down and cross the ground to where the trees end, keeping downwind of the Cat
//   Spark  (hands):  put a hard nut on the anvil stone and crack it with another stone

import { dist, fwd } from '../geom.js';

const TREES = {
  troop: { x: 0, z: 20, r: 4 },
  west: { x: -14, z: 13, r: 3.4 },
  fig: { x: -20, z: -4, r: 5 },
  nut: { x: 16, z: 25, r: 3.2 },
  east: { x: 12, z: 8, r: 3.4 },
  far: { x: 24, z: -3, r: 3.2 },
  mid: { x: 3, z: -5, r: 3.4 },
};
const BRANCHES = [['troop', 'west'], ['west', 'fig'], ['troop', 'east'], ['east', 'far'], ['east', 'mid'], ['troop', 'nut'], ['mid', 'fig']];
const CANOPY_Y = 8;

// a climbing point at the foot of each trunk, and a way down from each crown
function climbs() {
  const out = [];
  for (const [id, t] of Object.entries(TREES)) {
    const ang = id === 'troop' ? 0.4 : 0.9;
    const fx = Math.sin(ang), fz = Math.cos(ang);
    const foot = { x: t.x + fx * 1.9, z: t.z + fz * 1.9 };
    const crown = { x: t.x + fx * 1.4, z: t.z + fz * 1.4 };
    out.push({ id: `up_${id}`, kind: 'use', look: 'climb', layer: 'ground', x: foot.x, z: foot.z, r: 0.4, prompt: 'Climb the tree', use(g) {
      const p = g.player;
      p.layer = 'canopy'; p.x = crown.x; p.z = crown.z; p.vx = p.vz = 0;
      g.emit('climb', { up: true });
    } });
    out.push({ id: `down_${id}`, kind: 'use', look: 'climbdown', layer: 'canopy', x: crown.x, z: crown.z, r: 0.4, prompt: 'Climb down', use(g) {
      const p = g.player;
      p.layer = 'ground'; p.x = foot.x + fx * 0.6; p.z = foot.z + fz * 0.6; p.vx = p.vz = 0;
      g.emit('climb', { up: false });
    } });
  }
  return out;
}

export default {
  id: 'canopy',
  name: 'The Thinning Forest',
  era: '7 million years ago',
  place: 'an African forest, drying at its edges',
  form: 'ape',
  medium: 'land',
  bounds: { x0: -40, x1: 40, z0: -40, z1: 40 },
  start: [1.5, 22.5, 0],
  startLayer: 'canopy',
  navCell: 0.5,
  canopyY: CANOPY_Y,
  trees: TREES,
  branches: BRANCHES,
  light: () => 1,
  intro: 'High in the troop tree, with fruit in reach and the whole forest below. The world is drying, and the trees end to the north in open grass. Down there the Cat walks, and it hunts by its nose: watch which way the wind blows (Q).',
  routes: {
    leader: { style: 'tooth', name: 'Face down Big Brow', hint: 'Big Brow rules the troop from the great fig in the west. Eat fruit until you are as big as he is, then challenge him.', blurb: 'Big Brow turns his face away and the troop is yours. You lead them out of the shrinking forest, the strongest first, and your kind learns that the group is a weapon too.' },
    edge: { style: 'shadow', name: 'Where the trees end', hint: 'Climb down and cross the ground northwards to the open grass. The Cat smells you from downwind: keep the wind blowing from it to you, and use the ferns (C).', blurb: 'You step out of the last shade into tall grass, alone, and stand up on your hind legs to see over it. Your kind will stand up from now on, walking out into a world without trees.' },
    hands: { style: 'spark', name: 'Crack the nut', hint: 'Nuts grow on the nut tree in the east; the stones are on the ground. Set a nut on the flat anvil stone below the troop tree, and strike it with a stone.', blurb: 'Stone on nut on stone: crack. The troop crowds round to watch, and the young ones copy you. Your kind learns to hold the world in its hands and change it.' },
  },
  obstacles: [
    ...Object.entries(TREES).map(([id, t]) => ({ kind: 'bigtree', id: `trunk_${id}`, x: t.x, z: t.z, r: id === 'fig' ? 1.6 : 1.2 })),
    ...[[-30, 20], [30, 18], [-28, -20], [30, -24], [-6, -24], [14, -18], [-34, 0], [34, 4], [-12, 32], [20, 36]].map(([x, z]) => ({ kind: 'grovetree', x, z, r: 1.1 })),
    { kind: 'boulder', x: 26, z: 12, r: 1.6 }, { kind: 'boulder', x: -6, z: 4, r: 1.4 }, { kind: 'boulder', x: 10, z: -26, r: 1.8 },
  ],
  platforms: [
    ...Object.values(TREES).map((t) => ({ x: t.x, z: t.z, r: t.r })),
    ...BRANCHES.map(([a, b]) => ({ a: [TREES[a].x, TREES[a].z], b: [TREES[b].x, TREES[b].z], w: 1.7 })),
  ],
  zones: [
    ...[[6, 14], [-6, 8], [-10, -2], [-4, -12], [4, -20], [-2, -30], [12, -6], [18, 4], [-20, 22], [22, 20], [-18, -18]].map(([x, z], i) => ({ id: `fern${i}`, kind: 'cover', look: 'fern', x, z, r: 3.6, say: i === 0 ? 'Ferns. Crouch in them (C) and the Cat can’t see you, although it may still smell you.' : undefined })),
    { id: 'edgezone', kind: 'zone', x: 0, z: -28, w: 80, d: 6, say: 'The trees thin out. Beyond them is grass, as far as you can see.' },
    { id: 'figzone', kind: 'zone', layer: 'canopy', x: -20, z: -4, r: 5, say: 'Big Brow’s fig. He does not share it.' },
  ],
  things: [
    ...climbs(),
    { id: 'nut', kind: 'item', item: 'nut', name: 'a hard nut', look: 'nut', layer: 'canopy', x: 14.2, z: 26.8 },
    { id: 'stone', kind: 'item', item: 'stone', name: 'a hammer stone', look: 'stone', layer: 'ground', x: 25, z: 9 },
    { id: 'anvil', kind: 'use', look: 'anvil', layer: 'ground', x: 5, z: 27, r: 1.0,
      prompt(g) {
        if (g.carrying('nut')) return 'Set the nut on the anvil stone';
        if (g.carrying('stone') && g.flags.nutSet) return 'Strike the nut with the stone';
        if (g.carrying('stone')) return 'Strike the anvil (nothing on it)';
        return null;
      },
      use(g) {
        if (g.carrying('nut')) { g.consume(); g.setFlag('nutSet'); g.say('INSTINCT', 'The nut sits in the dip of the flat stone. Now: something hard to hit it with.'); return; }
        if (g.carrying('stone') && g.flags.nutSet) { g.emit('crack'); g.evolve('hands'); return; }
        g.toast('Clack. Stone on stone, and nothing to show for it.');
      } },
    { id: 'edge', kind: 'goal', look: 'grassedge', layer: 'ground', x: 0, z: -36, w: 80, d: 6, route: 'edge' },
  ],
  critters: [
    { id: 'cat', type: 'cat', x: 0, z: -14, patrol: [[0, -14, 1], [-16, -20], [-26, -30, 1.5], [4, -30], [20, -20, 1], [10, -8], [-6, 4], [8, 14, 1], [20, 10]] },
    { id: 'brow', type: 'bigbrow', x: -20, z: -4 },
    { id: 'elder', type: 'troop', x: -1.5, z: 18.5, yaw: 0 },
  ],
  food: [{ look: 'fruit', count: 9, value: 0.12, respawn: 22, layer: 'canopy', where: (g, x, z) => dist(x, z, -20, -4) > 6 }],
  setup(g) { g.vars.wind = 0.6; },
  update(g, dt) { g.vars.wind = 0.6 + Math.sin(g.t * 0.025) * 1.6 + g.t * 0.006; },
  // the Cat smells you when it is downwind of you
  smell(g, c) {
    if (!c.def.smell || c.layer !== g.player.layer) return 0;
    const d = dist(c.x, c.z, g.player.x, g.player.z);
    if (d > c.def.smell) return 0;
    const w = fwd(g.vars.wind); // the way the wind blows
    const dx = (c.x - g.player.x) / d, dz = (c.z - g.player.z) / d;
    const along = dx * w.x + dz * w.z;
    return along > 0.6 ? 0.7 * (1 - d / c.def.smell) * (g.player.hidden ? 0.5 : 1) : 0;
  },
  talk: (g) => [
    'Hoo. Young one. The forest gets smaller every rain. Soon there won’t be enough trees for all of us.',
    'Big Brow sits in the great fig and eats first. Eat, grow, and you could make him look away.',
    'The Cat has a nose like nothing else. If the wind blows from you to it, it knows you’re there. Watch the wind (Q).',
    g.flags.nutSet ? 'A nut on the anvil? Now a stone. Hit it hard.' : 'The hard nuts on the east tree: no tooth can open them. But a stone can. The flat rock below us is a good anvil.',
  ],
  tough(g, c) {
    if (c.type === 'bigbrow' && g.growth < 1) return 'Big Brow just shoves you away. Eat fruit and grow first.';
    if (c.type === 'cat') return 'You can’t fight the Cat. Run, and climb.';
    return null;
  },
  onKill(g, c) {
    if (c.type === 'bigbrow') { c.alive = true; c.frozen = true; c.yielded = true; g.evolve('leader'); }
  },
  onGrown(g) { g.say('INSTINCT', 'You are big and heavy-shouldered now. Big Brow’s fig is to the west.'); },
  bot: {
    leader: [{ eat: 1 }, { kill: 'brow' }],
    edge: [
      { use: 'down_mid', via: [[12, 8], [3, -5]], until: (g) => g.player.layer === 'ground' },
      { waitClear: ['cat'], d: 16 }, { go: [-4, -12], sneak: true }, { go: [4, -20], sneak: false, run: true }, { go: [0, -36], run: true },
    ],
    hands: [
      { take: 'nut' }, { use: 'down_troop', until: (g) => g.player.layer === 'ground' }, { use: 'anvil', until: (g) => g.flags.nutSet },
      { waitClear: ['cat'], d: 12 }, { take: 'stone', run: true }, { go: [5, 25], run: true }, { use: 'anvil' },
    ],
  },
};
