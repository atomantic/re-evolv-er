// Stage 1: a warm pool by a volcanic vent, nearly four billion years ago.
// You are a protocell: a bag of chemistry with a hunger.
//   Tooth  (engulf): grow until nothing is bigger, then swallow the Great Gulper
//   Shadow (drift):  slip through the silt past the gulpers to the vent current
//   Spark  (guest):  the bloom's poison is oxygen; take in the one thing that breathes it

export default {
  id: 'pool',
  name: 'The Primordial Pool',
  era: '3.8 billion years ago',
  place: 'a warm pool by a volcanic vent',
  form: 'cell',
  medium: 'water',
  bounds: { r: 32 },
  start: [0, 25, 0],
  light: () => 1,
  intro: 'Warm water, a sour taste of iron, and light coming down from somewhere above. You are a membrane around a little chemistry, and you are hungry. Bright motes drift past: eat them and grow. The gulpers are bigger than you, so keep away until you aren’t.',
  routes: {
    engulf: { style: 'tooth', name: 'Engulf the Great Gulper', hint: 'Grow until nothing in the pool is bigger than you. Then swallow the biggest thing in it, in the hollow to the north-west.', blurb: 'You fold around the Great Gulper and keep everything it ever ate. Swollen past bursting, you split into two, then four, then a thousand. And the thousand of you stay together.' },
    drift: { style: 'shadow', name: 'Ride the vent current', hint: 'A warm current rises at the north rim and carries small things out into the open sea. Hide in the silt (hold C) as the gulpers pass.', blurb: 'The vent current lifts you out of the pool and into the wide sea. Nothing there knows you. You drift, divide, and drift again, and somewhere along the way your daughters stop drifting apart.' },
    guest: { style: 'spark', name: 'Take a guest', hint: 'The green bloom breathes out a poison. Something lives happily in it. What if it lived in you?', blurb: 'The little purple drifter never leaves. It burns the poison inside you and makes you strong. Every cell after you will carry its great-grandchildren, the mitochondria, and so will you, reading this.' },
  },
  obstacles: [
    // diatom shells: glassy, ribbed, too big to push
    { kind: 'diatom', x: -9, z: 13, r: 2.2 }, { kind: 'diatom', x: 9, z: 13, r: 1.8 },
    { kind: 'diatom', x: -17, z: 3, r: 2.4 }, { kind: 'diatom', x: 3, z: 3, r: 2.0 },
    { kind: 'diatom', x: -24, z: -5, r: 1.6 }, { kind: 'diatom', x: 12, z: -13, r: 2.0 },
    { kind: 'diatom', x: 7, z: -22, r: 1.6 }, { kind: 'diatom', x: -9, z: -23, r: 1.5 },
    { kind: 'diatom', x: 24, z: -15, r: 1.4 }, { kind: 'diatom', x: -21, z: 16, r: 1.5 },
    { kind: 'diatom', x: 17, z: 22, r: 1.3 }, { kind: 'diatom', x: -3, z: -5, r: 1.3 },
    { kind: 'bubble', x: 13, z: 5, r: 1.3 }, { kind: 'bubble', x: -13, z: -6, r: 1.0 }, { kind: 'bubble', x: 26, z: 8, r: 0.9 },
  ],
  zones: [
    // silt: crouch (C) in it and nothing can find you
    { kind: 'cover', look: 'silt', x: -2, z: 19, r: 3.4 },
    { kind: 'cover', look: 'silt', x: -6, z: 10, r: 3.2, say: 'Soft silt. Hold still in it (C) and the hungry things lose your taste.' },
    { kind: 'cover', look: 'silt', x: -9, z: 2, r: 3.0 },
    { kind: 'cover', look: 'silt', x: -8, z: -6, r: 3.0 },
    { kind: 'cover', look: 'silt', x: -3, z: -13, r: 3.0 },
    { kind: 'cover', look: 'silt', x: -2, z: -20, r: 3.2 },
    { kind: 'cover', look: 'silt', x: 18, z: 12, r: 3.0 },
    { kind: 'cover', look: 'silt', x: -20, z: 9, r: 3.0 },
    // the vent's warm updraft and a slow swirl in the middle
    { id: 'vent', kind: 'current', look: 'vent', x: 0, z: -25, r: 5, dir: [0, -1], push: 1.4, say: 'Warm water, rising. It wants to carry you north, out over the rim.' },
    { kind: 'current', look: 'swirl', x: 14, z: -4, w: 4, d: 14, dir: [0, 1], push: 1.0 },
    // the bloom: green threads breathing out oxygen, which is poison to you
    { id: 'bloom', kind: 'hazard', look: 'bloom', x: 21, z: 0, r: 7, dps: 30, unless: (g) => g.flags.guest, cause: 'the green poison', say: 'The green threads breathe out something bright and sharp. It burns. And yet the little purple ones swim in it, unharmed.', warn: 'The poison burns: get out!' },
  ],
  things: [
    { id: 'rim', kind: 'goal', look: 'rim', x: 0, z: -29.5, r: 2.6, route: 'drift' },
    { id: 'heart', kind: 'goal', look: 'bloomheart', x: 21, z: 0, r: 1.8, route: 'guest', when: (g) => g.flags.guest },
  ],
  critters: [
    { id: 'g1', type: 'gulper', x: -6, z: 4, patrol: [[-6, 4], [8, 7], [7, -7, 1.5], [-10, -3]] },
    { id: 'g2', type: 'gulper', x: -1, z: -14, patrol: [[-1, -14], [5, -18], [-4, -25, 1], [-12, -16]] },
    { id: 'great', type: 'greatgulper', x: -17, z: -15 },
    ...[[14, 17], [16, 20], [12, 21]].map(([x, z], i) => ({ id: `sul${i}`, type: 'sulphur', x, z, roam: 4 })),
    ...[[24, -8], [26, -5], [22, -10]].map(([x, z], i) => ({ id: `amb${i}`, type: 'amber', x, z, roam: 4 })),
    ...[[19, 3], [22, -2], [18, -1]].map(([x, z], i) => ({ id: `pur${i}`, type: 'purple', x, z, roam: 7 })),
  ],
  food: [
    { look: 'mote', count: 26, value: 0.09, drift: true, respawn: 12, where: (g, x, z) => Math.hypot(x - 21, z) > 8 },
  ],
  tough(g, c) {
    if (c.type === 'greatgulper' && g.growth < 1) return 'It is far bigger than you. Eat, and grow (watch the GROWTH bar).';
    if (c.type === 'gulper' && g.growth < 0.4) return 'Too big to swallow yet. Grow a little first.';
    return null;
  },
  onKill(g, c) {
    if (c.type === 'greatgulper') g.evolve('engulf');
  },
  onEmbrace(g, c) {
    c.alive = false; c.gone = true;
    if (c.type === 'purple') {
      g.setFlag('guest');
      g.say('INSTINCT', 'You take the purple drifter in and do not digest it. It settles. It begins to burn the poison, and the burning feeds you both.');
    } else {
      g.hurt(15);
      g.say('INSTINCT', `The ${c.def.name.toLowerCase()} sickens inside you and dies. Not that one.`);
    }
  },
  onGrown(g) { g.say('INSTINCT', 'You are as big as anything in the pool now. The Great Gulper waits in the hollow to the north-west.'); },
  bot: {
    engulf: [{ eat: 1 }, { kill: 'great' }],
    drift: [
      { go: [-3, 18], sneak: true }, { go: [-6, 10], sneak: true }, { go: [-9, 2], sneak: true },
      { waitClear: ['g1'], d: 7 }, { go: [-8, -6], sneak: true }, { go: [-3, -13], sneak: true },
      { waitClear: ['g2'], d: 7 }, { go: [-2, -20], sneak: true }, { go: [0, -30], run: true },
    ],
    guest: [{ go: [14, 6] }, { embrace: 'purple' }, { go: [21, 0], run: true }],
  },
};
