// Stage 3: the edge of the land. You are a fishapod: fins with bones in them,
// a gulp of air in a gut that is learning to be a lung. Out of the water your
// breath runs down; back in the water it comes back.
//   Tooth  (claim): fatten up on the millipedes ashore, then take the beach from the Sea Scorpion
//   Shadow (river): through the weed beds past the Lurker and up the river mouth
//   Spark  (tide):  wait for high tide to flood the channel and swim up it to the spring

const TIDE_PERIOD = 48;
const LAGOON_EDGE = 6; // z greater than this is the sea
const inChannel = (x, z) => x > 1 && x < 8 && z > -26 && z < LAGOON_EDGE;
const inSpring = (x, z) => Math.hypot(x - 4.5, z + 29) < 4.2;
const inRiver = (x, z) => x < -31 && z < 12;
const cliff = (x, z, w, d) => ({ kind: 'cliff', x, z, w, d });

export default {
  id: 'shore',
  name: 'The Devonian Shore',
  era: '375 million years ago',
  place: 'a lagoon at the edge of the bare land',
  form: 'fishapod',
  medium: 'mixed',
  bounds: { x0: -40, x1: 40, z0: -36, z1: 36 },
  start: [6, 28, 0],
  breathSecs: 18,
  light: () => 1,
  intro: 'The water is warm, low and full of hunters, and the land beyond it is empty and green at the edges. You can push yourself up on your fins and gulp air, but not for long: watch your BREATH out of the water. Grandmother Lungfish lies in the shallows ahead.',
  routes: {
    claim: { style: 'tooth', name: 'Take the beach', hint: 'Millipedes crawl on the bare land. Eat them (mind your breath) until you are big, then drive the Sea Scorpion off its beach to the east.', blurb: 'The Sea Scorpion goes down in the shallows and the beach is yours. Your kind hauls out onto the land and stays there, first for minutes, then hours, then for good. Every four-legged thing that comes after walks on your bones.' },
    river: { style: 'shadow', name: 'Up the river', hint: 'The river mouth is in the far west, past the rock spit, in the Lurker’s water. Keep to the weed beds (C).', blurb: 'You slip past the Lurker into the river and up into fresh water where nothing big will follow. In the reed-choked shallows, with its legs, your kind learns to walk on the bottom first, then on the bank.' },
    tide: { style: 'spark', name: 'Ride the high tide', hint: 'The channel north of the shallows floods at high tide and drains to sticky mud at low tide. Wait for the water, then swim it to the spring.', blurb: 'The tide carries you up the channel and leaves you in a spring pool, high above the sea, with the whole green land around it. Your kind learns to read the moon in the water, and to be where the water will be.' },
  },
  waterAt(g, x, z) {
    return z > LAGOON_EDGE || inSpring(x, z) || inRiver(x, z) || (inChannel(x, z) && g.vars.tide > 0.7);
  },
  // sticky mud in the drained channel; the beach is slow going for fins
  speedAt(g, x, z) { return inChannel(x, z) && !g.waterAt(x, z) ? 0.35 : 1; },
  breathDrain(g, x, z) { return inChannel(x, z) ? 2.6 : 1; },
  obstacles: [
    // the channel's rock walls and the cliffs around the spring
    cliff(0, -13, 2, 30), cliff(9, -13, 2, 30),
    cliff(-1.5, -33.5, 3, 5), cliff(10.5, -33.5, 3, 5),
    // the river's cliff and the rock spit that walls the river mouth off from the beach
    cliff(-30, -14, 2, 44), cliff(-30, 11, 2, 9),
    // rocks on the beach and in the shallows
    { kind: 'rock', x: 18, z: 4, r: 1.4 }, { kind: 'rock', x: -14, z: 2, r: 1.6 }, { kind: 'rock', x: 30, z: -18, r: 2.2 },
    { kind: 'rock', x: -20, z: -14, r: 2.4 }, { kind: 'rock', x: 20, z: -26, r: 2.0 }, { kind: 'rock', x: -10, z: 18, r: 1.4, low: true },
    { kind: 'rock', x: 24, z: 16, r: 1.6, low: true }, { kind: 'rock', x: -18, z: 30, r: 1.4, low: true },
    // early trees: Archaeopteris trunks inland
    { kind: 'protree', x: -14, z: -22, r: 0.9 }, { kind: 'protree', x: 18, z: -16, r: 0.9 }, { kind: 'protree', x: 32, z: -30, r: 0.9 },
    { kind: 'protree', x: -22, z: -30, r: 0.9 }, { kind: 'protree', x: 26, z: -2, r: 0.8 },
  ],
  zones: [
    // weed beds through the west of the lagoon
    ...[[0, 22], [-6, 18], [-12, 22], [-18, 19], [-24, 22], [-28, 17], [-34, 14], [-35, 8]].map(([x, z], i) => ({ id: `weed${i}`, kind: 'cover', look: 'weed', x, z, r: 3.4, say: i === 1 ? 'Weed beds. Keep still in them (C) and the Lurker can’t see you.' : undefined })),
    { id: 'beach', kind: 'zone', x: 0, w: 80, z: 0, d: 10, say: 'Air! It burns and it is wonderful. Your BREATH runs down out of the water: get back before it runs out.' },
    { id: 'chan', kind: 'zone', x: 4.5, z: -2, w: 7, d: 8, say: 'The channel. Mud now, and it sucks at you. When the tide comes in it fills with water.' },
  ],
  things: [
    { id: 'spring', kind: 'goal', look: 'spring', x: 4.5, z: -29, r: 3, route: 'tide' },
    { id: 'rivergoal', kind: 'goal', look: 'river', x: -35, z: -22, r: 3.5, route: 'river' },
  ],
  critters: [
    { id: 'lurker', type: 'lurker', x: -24, z: 16, patrol: [[-24, 16, 1], [-14, 12], [-26, 26], [-34, 9, 1.5], [-20, 14]] },
    { id: 'scorp', type: 'scorpion', x: 24, z: -8 },
    { id: 'gran', type: 'lungfish', x: 10, z: 13, yaw: 2.6 },
    ...[[14, 0], [20, 1], [-8, -2], [-16, -6], [-22, 0], [12, -8], [30, 2], [-4, -10]].map(([x, z], i) => ({ id: `mil${i}`, type: 'millipede', x, z, roam: 3 })),
  ],
  setup(g) { g.vars.tide = 0; },
  update(g) {
    const was = g.vars.tide > 0.7;
    g.vars.tide = 0.5 - 0.5 * Math.cos((g.t / TIDE_PERIOD) * Math.PI * 2);
    const now = g.vars.tide > 0.7;
    if (now !== was) {
      g.navV++;
      g.emit(now ? 'tideIn' : 'tideOut');
      if (now) g.toast('The tide is in: the channel is flooding');
      else g.toast('The tide is going out');
    }
  },
  talk: (g) => [
    'Out of the water already? Mind your breath, little one. The air gives, and then it takes.',
    'The moon pulls the sea in and lets it go. When the tide is high the channel there fills to the spring, and a swimmer can go all the way up. At low tide it is mud, and the mud kills.',
    'The Lurker hunts the west of the lagoon. If you must go that way, to the river, go through the weed and go still.',
    'Ashore there are millipedes, fat ones. Eat enough and you could see off the Sea Scorpion that sits on the east beach like it owns the world.',
  ],
  tough(g, c) {
    if (c.type === 'scorpion' && g.growth < 1) return 'Its plates turn your bite. Eat millipedes ashore until you are bigger.';
    if (c.type === 'lurker') return 'The Lurker is twice your length. Don’t.';
    return null;
  },
  onKill(g, c) { if (c.type === 'scorpion') g.evolve('claim'); },
  onGrown(g) { g.say('INSTINCT', 'You are heavy and strong now, and your fins are legs in all but name. The Sea Scorpion’s beach is to the east.'); },
  nearestWater(g, x, z) { return inChannel(x, z) || z < -24 && x > -1 && x < 10 ? { x: 4.5, z: -29 } : x < -31 ? { x: -35, z: z } : { x: Math.max(-28, Math.min(36, x)), z: LAGOON_EDGE + 2.5 }; },
  bot: {
    claim: [{ eat: 1 }, { refill: true }, { kill: 'scorp' }],
    river: [
      { go: [0, 22] }, { go: [-6, 18], sneak: true }, { go: [-12, 22], sneak: true }, { go: [-18, 19], sneak: true },
      { waitClear: ['lurker'], d: 10 }, { go: [-24, 22], sneak: true }, { go: [-28, 17], sneak: true },
      { waitClear: ['lurker'], d: 9 }, { go: [-34, 13], run: true }, { go: [-35, 6], run: true }, { go: [-35, -22], run: true },
    ],
    tide: [{ talk: 'gran' }, { go: [4.5, 8] }, { until: (g) => g.vars.tide > 0.72 && Math.sin((g.t / TIDE_PERIOD) * Math.PI * 2) > -0.2 }, { go: [4.5, -29], run: true }],
  },
};
