// Stage 2: a shallow Cambrian sea. You are a finling, a little jawless fish
// with a stiff rod down your back. The Raker owns the reef.
//   Tooth  (jaws):    crunch trilobites until your gill arches harden into jaws; kill the Raker
//   Shadow (kelp):    through the kelp to the gap in the reef wall and out to the open sea
//   Spark  (bladder): gulp the vent's bubbles, become buoyant, and rise over the reef

const reefWall = { kind: 'reef', pass: (g) => g.flags.bladder };

export default {
  id: 'reef',
  name: 'The Cambrian Reef',
  era: '520 million years ago',
  place: 'a shallow, sunlit sea',
  form: 'finling',
  medium: 'water',
  bounds: { x0: -36, x1: 36, z0: -36, z1: 36 },
  start: [0, 30, 0],
  light: () => 1,
  // R and F swim up and down. Near the surface, something above the water sees you.
  sky: {
    max: 2.4, danger: 1.5, climb: 2.2, notice: 1.5, giveUp: 3, dive: 1.0, reach: 2.6, dmg: 45,
    name: 'the Skimmer', Name: 'The Skimmer',
    warn: 'A shadow crosses the bright water overhead, and turns, and comes back. Something up there hunts whatever swims near the surface. Get down (F) and it will lose interest.',
  },
  intro: 'Sunlight on sand, and the whole sea full of things with too many legs. You have a backbone, or the start of one, and no jaws at all. The reef wall to the north has one gap, and the Raker patrols it. Old Coil, the nautiloid, is drifting nearby and talks to anyone who will listen. (R and F swim up and down.)',
  routes: {
    jaws: { style: 'tooth', name: 'Grow jaws, take the Raker', hint: 'Crunch enough trilobites and your gill arches harden into jaws. Then the Raker’s shell is only a shell.', blurb: 'Your jaws close on the Raker’s armour and it cracks. From now on your kind is something that bites back. Every jaw that ever closed, from shark to lion to you chewing your lunch, began like this.' },
    kelp: { style: 'shadow', name: 'Through the kelp to the open sea', hint: 'The kelp forest runs up the west side and along the reef wall to the gap. Hold C in the kelp and the Raker can’t see you.', blurb: 'Past the Raker, through the gap and into deep blue water with no walls in it. Your kind stays small and quick, and learns to be somewhere else when the teeth arrive.' },
    bladder: { style: 'spark', name: 'Rise over the reef', hint: 'The vent in the east breathes silver bubbles. Swallow enough and you float, and the reef wall stops being a wall. The lagoon past it is walled off from everyone else.', blurb: 'Full of swallowed air, you rise over the reef wall that has kept every finling in. In the lagoon behind it nothing hunts you. The air in your gut will become a swim bladder, and one day a lung.' },
  },
  obstacles: [
    // the reef wall, with one gap; and the spur that walls the lagoon off from the open sea
    { ...reefWall, id: 'reefW', x: -12.5, z: -18, w: 47, d: 3 },
    { ...reefWall, id: 'reefE', x: 26.5, z: -18, w: 19, d: 3 },
    { ...reefWall, id: 'spur', x: 0, z: -27, w: 3, d: 18 },
    // coral heads
    { kind: 'coral', x: 8, z: 21, r: 1.6 }, { kind: 'coral', x: -12, z: 14, r: 1.8 },
    { kind: 'coral', x: 18, z: 5, r: 2.0 }, { kind: 'coral', x: -2, z: 4, r: 2.2 },
    { kind: 'coral', x: 10, z: -5, r: 1.5 }, { kind: 'coral', x: 26, z: 26, r: 1.8 },
    { kind: 'coral', x: -30, z: 28, r: 1.6 }, { kind: 'coral', x: 30, z: -6, r: 1.5 },
    { kind: 'coral', x: -14, z: -28, r: 1.6 }, { kind: 'coral', x: 24, z: -28, r: 1.8 },
    { kind: 'rock', x: 4, z: 12, r: 1.2, low: true }, { kind: 'rock', x: -18, z: 26, r: 1.0, low: true },
    { kind: 'rock', x: 14, z: 30, r: 1.3, low: true },
  ],
  zones: [
    // the kelp forest: west side, then along the reef wall to the gap
    ...[[-20, 24], [-24, 17], [-25, 10], [-24, 3], [-20, -3], [-14, -9], [-8, -13], [-2, -14], [4, -14], [10, -14]].map(([x, z], i) => ({
      id: `kelp${i}`, kind: 'cover', look: 'kelp', x, z, r: 3.9,
      say: i === 1 ? 'Kelp, tall and swaying. Hold C to keep still in it and nothing will see you.' : undefined,
    })),
    { kind: 'cover', look: 'kelp', x: 22, z: 28, r: 3 },
    { id: 'gapZone', kind: 'zone', x: 14, z: -18, r: 3, say: 'The gap in the reef. Beyond it the water turns deep and blue.' },
  ],
  things: [
    { id: 'vent', kind: 'use', look: 'vent', x: 26, z: 15, r: 0.8, prompt: (g) => (g.flags.bladder ? null : 'Gulp the silver bubbles'), use(g) {
      g.vars.gulps = (g.vars.gulps || 0) + 1;
      if (g.vars.gulps >= 3) {
        g.setFlag('bladder');
        g.say('INSTINCT', 'Your gut is full of air and you are lighter than the water around you. The reef wall is nothing now: swim over it. The walled lagoon lies north-west.');
      } else g.toast(`You swallow a mouthful of bubbles. You feel lighter (${g.vars.gulps}/3)`);
    } },
    { id: 'sea', kind: 'goal', look: 'opensea', x: 20, z: -31, r: 4, route: 'kelp' },
    { id: 'lagoon', kind: 'goal', look: 'lagoon', x: -20, z: -28, r: 3.5, route: 'bladder' },
  ],
  critters: [
    { id: 'raker', type: 'raker', x: 14, z: -11, patrol: [[14, -11, 1.5], [4, -7], [-7, -5, 1], [4, -7], [14, -11], [14, -24, 1.5], [14, -11], [24, -6, 1]] },
    { id: 'coil', type: 'nautilus', x: -6, z: 25, yaw: 2 },
    ...[[6, 14], [-4, 9], [12, 3], [-8, 19], [16, 16], [2, 22], [-14, 6], [20, 22], [-6, 1], [10, 26]].map(([x, z], i) => ({ id: `tri${i}`, type: 'trilobite', x, z, roam: 4 })),
    ...[[22, 11], [28, 18], [24, 20], [30, 11], [20, 17]].map(([x, z], i) => ({ id: `jel${i}`, type: 'jelly', x, z, roam: 3.5 })),
  ],
  talk: (g) => [
    'Ah, a little rod-back. Soft mouth, no jaws. The Raker eats your sort like sand.',
    'Crunch the trilobites. The more shell goes through your gills, the harder they grow. Grow enough and you will have jaws, and then you can bite the Raker back.',
    'Or don’t fight. The kelp runs up the west side and along the reef wall to the gap. Keep still in it and the Raker sees only weed.',
    'And mind the bright water up top. Swim too near the surface and the Skimmer sees you from the air. When it folds its wings, dive.',
    g.flags.bladder ? 'You are floating like me now! Over the wall, child, into the lagoon.' : 'Or be clever, like me. The vent east of here breathes silver. Swallow it, three times, and you float. Then the reef wall is no wall at all.',
  ],
  tough(g, c) {
    if (c.type === 'raker' && !g.flags.jaws) return 'Your soft mouth slides off its shell. Eat trilobites until your jaws harden.';
    return null;
  },
  onGrown(g) {
    g.setFlag('jaws');
    g.say('INSTINCT', 'Your gill arches stiffen, hinge and close with a snap: jaws. The Raker’s shell will crack now.');
  },
  onKill(g, c) { if (c.type === 'raker') g.evolve('jaws'); },
  // over the reef: you rise above it
  liftAt: (g, x, z) => (g.flags.bladder && g.obstacles.some((o) => o.kind === 'reef' && Math.abs(x - o.x) < o.w / 2 + 1 && Math.abs(z - o.z) < o.d / 2 + 1) ? 3.2 : 0),
  bot: {
    jaws: [{ eat: 1 }, { kill: 'raker' }],
    kelp: [
      { go: [-18, 25] }, { go: [-24, 17], sneak: true }, { go: [-25, 10], sneak: true }, { go: [-24, 3], sneak: true },
      { go: [-20, -3], sneak: true }, { go: [-14, -9], sneak: true }, { waitClear: ['raker'], d: 9 },
      { go: [-8, -13], sneak: true }, { go: [-2, -14], sneak: true }, { go: [4, -14], sneak: true },
      { waitClear: ['raker'], d: 10 }, { go: [10, -14], sneak: true }, { go: [14, -21], run: true }, { go: [20, -31], run: true },
    ],
    bladder: [{ talk: 'coil' }, { go: [20, 24] }, { use: 'vent', until: (g) => g.flags.bladder }, { go: [-16, -4] }, { go: [-20, -28] }],
  },
};
