// Stage 7: the undercity, a hundred years from now. You are a cyborg: one steel
// arm so far, and parts lying about for anyone willing to bolt them on. Every
// so often the grid browns out, and in the dark the drones are half blind.
//   Tooth  (warden): bolt on salvage until you are fully upgraded, then take the Warden apart
//   Shadow (uplink): up the west lane through the steam to the uplink mast
//   Spark  (lace):   splice the buried line, fetch a neural lace, and sit down in Doc Solder's chair

const GRID_PERIOD = 36; // seconds from one brownout to the next
const DARK_FROM = 0.62; // how far through that the lights go
const LINE = { x: -38.5, z: 0 };

const block = (x, z, h) => ({ kind: 'tower', x, z, w: 10, d: 10, h });

export default {
  id: 'city',
  name: 'The Chrome City',
  era: 'a hundred years from now',
  place: 'the undercity, in the rain',
  form: 'cyborg',
  medium: 'land',
  bounds: { x0: -42, x1: 42, z0: -42, z1: 42 },
  start: [0, 37, 0],
  words: {
    voice: 'FIRMWARE', growth: 'UPGRADES', grown: 'FULLY UPGRADED', death: 'SHUT DOWN BY',
    again: 'Your line goes on: somebody else picks up the arm',
  },
  // machines see by the city's light, and in a brownout there isn't any
  light: (g) => 1 - 0.55 * (g.vars.dark || 0),
  intro: 'Rain and neon. One of your arms is steel, and you have never missed the old one. There are parts all over these streets for anyone willing to bolt them on, but the drones don’t like upgrades they didn’t approve. Watch for the brownouts: when the lights go, they are half blind. Doc Solder is waiting up the street.',
  routes: {
    warden: { style: 'tooth', name: 'Break the Warden', hint: 'The Warden stands over the foundry in the north-east. Pick up salvage and run down scrap crawlers until you are fully upgraded, then take it apart.', blurb: 'The Warden comes apart in your hands, and you keep the good pieces. By morning there is more machine in you than not, and you have never felt more like yourself. Your kind has stopped waiting to be changed. From now on it does that itself.' },
    uplink: { style: 'shadow', name: 'Up the uplink mast', hint: 'The uplink mast is in the far north-west. Go up the west lane through the steam (C), and move when the lights brown out.', blurb: 'You put your steel palm to the mast and go up it as a whisper, between one sweep of the drones and the next. Nobody sees you leave. Your body sits down in the rain, smiling a little. The rest of you is already somewhere else.' },
    lace: { style: 'spark', name: 'Wire yourself in', hint: 'Doc Solder’s chair is in the yard to the north, and it has no power. Find the buried line on the west side (Q) and splice it (hold E). Then bring a neural lace from the market in the east, and sit down.', blurb: 'The lace unrolls behind your eyes like frost on a window. You remember a smell from when you were four, and then the whole library. Your kind has always made tools. Now it is one, and it is holding itself.' },
  },
  obstacles: [
    // city blocks, with a wide avenue up the middle and lanes between
    block(-30, 24, 13), block(-14, 24, 10), block(14, 24, 12), block(30, 24, 9),
    block(-30, 8, 16), block(-14, 8, 12), block(14, 8, 15),
    block(-30, -8, 11), block(-14, -8, 14), block(14, -8, 10), block(30, -8, 13),
    block(-30, -24, 15),
    // the market, where a block came down
    { kind: 'stall', x: 27, z: 5, w: 4, d: 1.6 }, { kind: 'stall', x: 34, z: 5, w: 4, d: 1.6 }, { kind: 'stall', x: 27, z: 12, w: 4, d: 1.6 },
    // the foundry yard
    { kind: 'furnace', x: 37, z: -37, r: 2.0 }, { kind: 'furnace', x: 14, z: -37, r: 2.0 },
    { kind: 'crate', x: 14, z: -22, w: 2.4, d: 2.4, low: true }, { kind: 'crate', x: 36, z: -20, w: 2.4, d: 2.4, rot: 0.4, low: true },
    // Doc Solder's yard
    { kind: 'crate', x: -18, z: -29, w: 2.2, d: 2.2, rot: 0.3, low: true }, { kind: 'crate', x: -10, z: -21, w: 2.2, d: 2.2, rot: -0.2, low: true },
    // the mast
    { kind: 'mast', x: -35, z: -38, r: 1.2 },
  ],
  zones: [
    // steam from the grates: up the west lane to the mast, and patches elsewhere
    ...[[-7, 33], [-15, 33], [-22, 29], [-22, 22], [-22, 15], [-22, 7], [-22, 0], [-22, -7], [-22, -15], [-22, -23], [-22, -31], [-28, -36],
      [-37, 14], [-37, -6], [0, 15], [22, 15], [22, 0], [22, -15], [0, -16], [-6, -30]].map(([x, z], i) => ({
      id: `steam${i}`, kind: 'cover', look: 'steam', x, z, r: 3.2, say: i === 1 ? 'Steam from the grates. Crouch in it (C) and you read as weather.' : undefined,
    })),
    { id: 'linezone', kind: 'zone', x: -38.5, z: 2, w: 7, d: 12, say: 'Something is humming under the road here. Sense (Q).' },
    { id: 'market', kind: 'zone', x: 31, z: 8, r: 6, say: 'The night market. Eyes, ears, nerves by the metre. One of the stalls has a neural lace.' },
    { id: 'foundry', kind: 'zone', x: 26, z: -29, r: 10, say: 'The foundry. The Warden was built to keep people out of it, and nobody ever told it to stop.' },
    { id: 'yard', kind: 'zone', x: -14, z: -25, r: 5, say: 'Doc Solder’s yard, and the chair. It wants two things: power, and something to put in your head.' },
  ],
  things: [
    { id: 'mast', kind: 'goal', look: 'uplink', x: -32, z: -36.5, r: 2.2, route: 'uplink' },
    { id: 'lace', kind: 'item', item: 'lace', name: 'a neural lace', look: 'lace', x: 31, z: 9 },
    { id: 'junction', kind: 'use', look: 'junction', ...LINE, r: 0.7, secret: true, hold: 3.5, noise: 7, foundSay: 'There: a live line under the road. Hold E to splice it. It will spit and crackle, and the drones have ears.',
      prompt: (g) => (g.flags.power ? null : 'Splice the line (hold E)'), lit: (g) => g.flags.power,
      use(g) {
        g.setFlag('power');
        g.emit('splice');
        g.say(g.voice, 'The line bites, and holds. Across town a light comes on over Doc Solder’s chair.');
      } },
    { id: 'chair', kind: 'use', look: 'chair', x: -14, z: -26, r: 1.0, lit: (g) => g.flags.power,
      prompt(g) {
        if (g.carrying('lace')) return g.flags.power ? 'Sit down, and let the lace in' : 'The chair (it has no power)';
        return g.flags.power ? 'The chair (it needs a neural lace)' : 'The chair (dead: no power, no lace)';
      },
      use(g) {
        if (g.carrying('lace') && g.flags.power) { g.consume(); g.evolve('lace'); return; }
        if (!g.flags.power) g.toast('Nothing. The line that feeds it runs under the west side, and it’s cut.');
        else g.toast('It hums, and waits. The market in the east sells neural laces.');
      } },
  ],
  critters: [
    { id: 'warden', type: 'warden', x: 26, z: -29 },
    // the west loop, the east loop, the yard, the market
    { id: 'd1', type: 'drone', x: -22, z: -16, patrol: [[-22, -16, 1], [-1, -16], [-1, 16, 1], [-22, 16]] },
    { id: 'd2', type: 'drone', x: 22, z: 16, patrol: [[22, 16, 1], [2, 16], [2, -16, 1], [22, -16]] },
    { id: 'd3', type: 'drone', x: -5, z: -33, patrol: [[-5, -33, 1.5], [-22, -34, 1], [-22, -18], [-5, -18, 1]] },
    { id: 'd4', type: 'drone', x: 38, z: 4, patrol: [[38, 4, 1], [38, 16], [22, 16, 1], [22, 0]] },
    { id: 'doc', type: 'doc', x: 4, z: 32, yaw: 2.6 },
    ...[[-6, 28], [6, 22], [-20, 34], [20, 34], [4, 6], [-4, -6], [22, 6], [-22, 4], [34, 16], [6, -24]].map(([x, z], i) => ({ id: `crawl${i}`, type: 'crawler', x, z, roam: 4 })),
  ],
  food: [{ look: 'chip', count: 18, value: 0.09, respawn: 16 }],
  setup(g) { g.vars.dark = 0; g.vars.out = false; },
  update(g, dt) {
    const out = (g.t / GRID_PERIOD) % 1 > DARK_FROM;
    if (out !== g.vars.out) {
      g.vars.out = out;
      g.emit(out ? 'brownout' : 'lightsOn');
      if (out) g.toast('Brownout: the lights are going, and the drones with them');
    }
    g.vars.dark += ((out ? 1 : 0) - g.vars.dark) * (1 - Math.exp(-3 * dt));
  },
  talk: (g) => [
    'There you are. Still mostly meat, I see. No offence. We all start somewhere.',
    'Parts are lying all over the street. Pick up enough of them and you could take the Warden, up at the foundry. It has been turning people away since before I had wheels.',
    'If you’d rather leave quietly, the uplink mast is north-west. Take the west lane, keep to the steam, and go when the grid browns out. It always browns out.',
    g.flags.power ? 'You spliced it! The chair’s warm. Bring a lace from the market and sit down.' : 'Or do it properly. My chair’s in the yard, up north. Somebody cut the line that feeds it, over on the west side. Splice that, bring me a lace from the market, and we’ll see what you’re really made of.',
  ],
  tough(g, c) {
    if (c.type === 'warden' && g.growth < 1) return 'Your arm rings like a bell and the Warden doesn’t move. Bolt on more parts first.';
    return null;
  },
  onKill(g, c) { if (c.type === 'warden') g.evolve('warden'); },
  onGrown(g) { g.say(g.voice, 'All slots filled. You are stronger than anything on this street. The Warden is at the foundry, north-east.'); },
  bot: {
    warden: [{ eat: 1 }, { kill: 'warden' }],
    uplink: [
      { go: [-7, 33], sneak: true }, { go: [-15, 33], sneak: true }, { go: [-22, 29], sneak: true }, { go: [-22, 22], sneak: true },
      { waitClear: ['d1'], d: 13 }, { go: [-22, 15], sneak: true }, { go: [-22, 7], sneak: true }, { go: [-22, 0], sneak: true }, { go: [-22, -7], sneak: true },
      { waitClear: ['d1', 'd3'], d: 11 }, { go: [-22, -15], sneak: true }, { go: [-22, -23], sneak: true },
      { waitClear: ['d3'], d: 9 }, { go: [-22, -31], sneak: true }, { go: [-28, -36], sneak: true }, { go: [-32, -36.5], run: true },
    ],
    lace: [
      { go: [-22, 33] }, { go: [-38, 14] }, { go: [-38, 7] }, { sense: true }, { hold: 'junction', until: (g) => g.flags.power },
      { go: [-22, 33] }, { go: [22, 33] }, { waitClear: ['d4', 'd2'], d: 10 }, { take: 'lace', run: true },
      { go: [22, 33], run: true }, { go: [-22, 29] }, { waitClear: ['d1'], d: 13 }, { go: [-22, 0] }, { waitClear: ['d1', 'd3'], d: 11 }, { use: 'chair', run: true },
    ],
  },
};
