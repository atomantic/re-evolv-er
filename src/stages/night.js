// Stage 4: the last night of the dinosaurs. You are a night-shrew, warm-blooded
// and small, and there is a new star in the sky that gets brighter every minute.
// Whatever you do, be underground when it lands.
//   Tooth  (burrow): fatten on beetles, then take Old Scar's deep burrow from him
//   Shadow (log):    cross the forest floor through the ferns to the hollow log by the lake
//   Spark  (dig):    sniff out the soft earth of the old riverbed (Q) and dig your own

export default {
  id: 'night',
  name: 'The Last Night',
  era: '66 million years ago',
  place: 'a fern forest, the night the sky fell',
  form: 'shrew',
  medium: 'land',
  bounds: { x0: -40, x1: 40, z0: -40, z1: 40 },
  start: [0, 34, 0],
  // dinosaurs see less in the dark, and less still under the trees
  light: () => 0.8,
  intro: 'Night, and the forest floor is loud with things bigger than you. You are small and warm-blooded and quick. A new star burns in the north and gets brighter every minute. Grey Whiskers says you must be deep underground before it lands.',
  routes: {
    burrow: { style: 'tooth', name: 'Take Old Scar’s burrow', hint: 'Old Scar holds the deepest burrow, in the north-east. Fatten up on beetles, then take it from him.', blurb: 'Old Scar flees, and you go down into his burrow as the sky turns white. The ground shakes for a day. When you come up, the giants are gone and the world is quiet and grey, and there is room in it for your kind.' },
    log: { style: 'shadow', name: 'The hollow log', hint: 'A hollow log lies by the lake in the far north-west. Cross the forest floor through the ferns (C), past the Snappers and the sleeping Stalker.', blurb: 'You squeeze into the hollow log as the light comes. The log is buried under ash, and you with it, alive. You come out into a quiet world with nothing big left in it, and your kind spreads into every corner of it.' },
    dig: { style: 'spark', name: 'Dig your own', hint: 'The earth is soft where the old river ran. Sniff it out (Q), then dig (hold E). Digging is noisy.', blurb: 'You dig down into the soft riverbed and pull the earth closed over you. Above, the sky falls. Your kind will never lose this: the burrow, the nest, a roof over your head, home.' },
  },
  obstacles: [
    // cycad and conifer trunks
    ...[[-14, 26], [16, 28], [-26, 12], [24, 14], [-8, 8], [10, 4], [-30, -4], [30, -2], [-18, -16], [4, -14], [18, -22], [-6, -30], [34, 22], [-34, 28]].map(([x, z]) => ({ kind: 'trunk', x, z, r: 1.0 })),
    // fallen logs
    { kind: 'log', x: -16, z: 4, w: 9, d: 1.4, rot: 0.5 }, { kind: 'log', x: 20, z: 6, w: 8, d: 1.4, rot: -0.7 },
    { kind: 'log', x: 6, z: -24, w: 10, d: 1.5, rot: 0.2 },
    // boulders
    { kind: 'boulder', x: 8, z: 18, r: 1.6 }, { kind: 'boulder', x: -22, z: -26, r: 1.8 }, { kind: 'boulder', x: 26, z: -12, r: 2.0 },
    { kind: 'boulder', x: -2, z: 22, r: 1.2 },
    // the lake, north-west
    { kind: 'lake', x: -30, z: -38, w: 24, d: 6, low: true },
  ],
  zones: [
    // ferns: a broken line across the floor, and patches everywhere
    ...[[-4, 28], [-10, 21], [-16, 14], [-22, 6], [-26, -2], [-28, -10], [-30, -18], [-32, -26], [-4, 14], [14, 20], [20, 26], [24, 4], [12, -6], [20, -14], [26, -20], [-8, -10], [0, 0], [32, 8], [14, 12]].map(([x, z], i) => ({
      id: `fern${i}`, kind: 'cover', look: 'fern', x, z, r: 3.5, say: i === 1 ? 'Ferns. Crouch in them (C) and you are just another shadow.' : undefined,
    })),
    { id: 'oldriver', kind: 'zone', x: 22, z: 12, r: 5, say: 'The ground here smells of old water. Sniff (Q).' },
    { id: 'scarzone', kind: 'zone', x: 28, z: -28, r: 8, say: 'Old Scar’s ground. The burrow is deep, and he will fight for it.' },
  ],
  things: [
    { id: 'hollowlog', kind: 'goal', look: 'hollowlog', x: -33, z: -32, r: 2.4, route: 'log' },
    { id: 'soft', kind: 'use', look: 'soft', x: 22, z: 11, r: 0.8, secret: true, hold: 4.5, noise: 6, foundSay: 'There: soft earth, and old river-smell. Hold E to dig.',
      prompt: 'Dig (hold E)', use: (g) => g.evolve('dig') },
    { id: 'scarhole', kind: 'goal', look: 'burrow', x: 30, z: -31, r: 1.6, route: 'burrow', when: (g) => !g.critter('scar').alive, deny: 'Old Scar is home, and he blocks the way down.' },
  ],
  critters: [
    { id: 'stalker', type: 'stalker', x: -6, z: -4, yaw: 0.6 },
    { id: 's1', type: 'snapper', x: -18, z: 20, patrol: [[-18, 20], [0, 17, 1.5], [18, 20], [0, 17, 1]] },
    { id: 's2', type: 'snapper', x: 20, z: -6, patrol: [[20, -6, 1], [10, -18], [24, -24, 1], [32, -8], [22, 8]] },
    { id: 's3', type: 'snapper', x: -26, z: -12, patrol: [[-22, -8, 1], [-16, -24], [-26, -32, 1.5], [-36, -16], [-24, -4]] },
    { id: 'scar', type: 'scar', x: 28, z: -28 },
    { id: 'whiskers', type: 'whiskers', x: 3, z: 32, yaw: 2.5 },
    ...[[-6, 30], [6, 26], [-12, 16], [12, 14], [-20, 0], [4, 8], [16, -2], [-12, -6], [30, 16], [-24, 24], [8, -8], [34, 30]].map(([x, z], i) => ({ id: `bt${i}`, type: 'beetle', x, z, roam: 3 })),
  ],
  food: [{ look: 'grub', count: 10, value: 0.08, respawn: 20 }],
  setup(g) { g.vars.star = 0; },
  update(g) { g.vars.star = Math.min(1, g.t / 300); },
  talk: (g) => [
    'Look at it, the new star. It grows. When it falls, the world burns. Get underground, little one, and get deep.',
    'Old Scar has the deepest burrow, north-east. He is bigger than you. Eat beetles till you are not.',
    'Or creep. There is a hollow log by the lake, far north-west. The Snappers walk their rounds, and the Stalker sleeps in the middle. Don’t wake it.',
    'Or dig. Where the old river ran, east of here, the earth is soft. Use your nose (Q). Digging is loud. Dig between the Snappers.',
  ],
  tough(g, c) {
    if (c.type === 'scar' && g.growth < 1) return 'Old Scar is half again your size. Fatten up on beetles first.';
    if (c.type === 'snapper' || c.type === 'stalker') return 'You might as well bite a tree.';
    return null;
  },
  onKill(g, c) {
    if (c.type === 'scar') g.say('INSTINCT', 'Old Scar breaks and runs into the dark. The burrow is yours: go down.');
  },
  onGrown(g) { g.say('INSTINCT', 'You are fat and strong now. Old Scar’s burrow lies north-east.'); },
  bot: {
    burrow: [{ eat: 1 }, { kill: 'scar' }, { go: [30, -31] }],
    log: [
      { go: [-4, 28], sneak: true }, { go: [-10, 21], sneak: true }, { waitClear: ['s1'], d: 9 }, { go: [-16, 14], sneak: true },
      { go: [-22, 6], sneak: true }, { go: [-26, -2], sneak: true }, { waitClear: ['s3'], d: 10 }, { go: [-28, -10], sneak: true },
      { go: [-30, -18], sneak: true }, { waitClear: ['s3'], d: 10 }, { go: [-32, -26], sneak: true }, { go: [-33, -32], run: true },
    ],
    dig: [{ go: [14, 20], sneak: true }, { go: [20, 14], sneak: true }, { sense: true }, { waitClear: ['s1', 's2'], d: 12 }, { hold: 'soft' }],
  },
};
