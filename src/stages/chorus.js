// Stage 9: a shell of mirrors round a quiet star, after anyone was counting.
// Everyone who ever uploaded, forked or wandered off is here, thinking one
// enormous thought together: a hive mind, and there is a gap in it your size.
// The cover here moves. Clouds of dust orbit the heart in three rings, and what
// drifts along inside one is not noticed.
//   Tooth  (silence):  gather voices until you are loud enough, then sing the Great Silence down
//   Shadow (dissolve): ride the dust inwards, ring by ring, and let go of yourself at the heart (you have to drift in: walk, and you go straight through)
//   Spark  (chord):    touch the three spires in the order the Chorus sings: deepest first

import { dist } from '../geom.js';

const TAU = Math.PI * 2;
const at = (R, a) => [Math.cos(a) * R, Math.sin(a) * R];
const ringOf = (R, n, dir = 1, from = 0) => Array.from({ length: n }, (_, i) => at(R, from + dir * (i / n) * TAU));

// the dust: R from the heart, w radians a second (neighbouring rings go opposite ways)
const RINGS = { outer: { R: 29, w: 0.05, n: 3, from: 1.2 }, mid: { R: 19.5, w: -0.07, n: 3, from: 0.4 }, inner: { R: 9.5, w: 0.1, n: 2, from: 2.2 } };
const DUST = Object.entries(RINGS).flatMap(([ring, { R, w, n, from }]) => Array.from({ length: n }, (_, i) => {
  const a = from + (i / n) * TAU, [x, z] = at(R, a);
  return { id: `${ring}${i}`, kind: 'cover', look: 'dust', x, z, r: 4.2, orbit: { ring, R, a, w } };
}));
DUST[0].say = 'Star-dust, going slowly round. Creep along inside it (C) and you are only more dust. It won’t wait for you.';

// biggest is deepest, and the deepest goes first
const ORDER = ['deep', 'middle', 'high'];
const spire = (id, name, x, z, size) => ({
  id, kind: 'use', look: 'spire', x, z, r: 1.2 + size * 0.2, size, lit: false,
  prompt: (g, th) => (th.lit ? null : `Touch ${name}`),
  use(g, th) {
    const n = ORDER.filter((o) => g.thing(o).lit).length;
    g.emit('note', { note: ORDER.indexOf(id) });
    if (ORDER[n] !== id) {
      // out of order: the chord falls apart, loudly
      for (const o of ORDER) g.thing(o).lit = false;
      g.makeNoise(th.x, th.z, 14);
      g.toast('The note sours, and all the spires go quiet. The Chorus builds its chord from the deepest voice up.');
      return;
    }
    th.lit = true;
    if (n + 1 === ORDER.length) g.evolve('chord');
    else g.toast(n ? 'Two voices, leaning on each other. One more, above them.' : 'A note so deep you feel it in all your parts at once. It wants another above it.');
  },
});
const SPIRES = [spire('deep', 'the great spire', 28, -15, 3), spire('middle', 'the middle spire', -31, 5, 2), spire('high', 'the little spire', 7, -32, 1)];

// for the bot: the cloud in a ring nearest to you, and whether it is a good moment to change to another ring
const cloud = (g, ring, x, z) => g.zones.filter((z2) => z2.orbit?.ring === ring).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z))[0];
const nearest = (ring) => (g) => cloud(g, ring, g.player.x, g.player.z).id;
const clear = (g, d) => g.critters.every((c) => c.type !== 'hush' || dist(c.x, c.z, g.player.x, g.player.z) > d);
const passing = (ring, d) => (g) => { const c = cloud(g, ring, g.player.x, g.player.z); return g.player.hidden && dist(c.x, c.z, g.player.x, g.player.z) < d && clear(g, 10); };

export default {
  id: 'chorus',
  name: 'The Chorus',
  era: 'after anyone was counting',
  place: 'a shell of mirrors round a quiet star',
  form: 'swarmling',
  becomes: 'Hive mind',
  medium: 'land',
  bounds: { r: 40 },
  start: [0, 36, 0],
  words: {
    voice: 'ALL OF YOU', growth: 'VOICES', grown: 'IN FULL VOICE', death: 'SILENCED BY',
    again: 'Your line goes on: another voice takes up your part',
  },
  light: () => 1,
  intro: 'Everyone is here. Everyone who ever uploaded, forked or wandered off is singing one enormous thought round a quiet star, and there is a gap in it just your size. But there are holes in the song too: the Hush, that eat voices. The dust goes round in slow rings, and nothing notices what drifts along with it.',
  routes: {
    silence: { style: 'tooth', name: 'Sing the Silence down', hint: 'The Great Silence sits in the north-west, full of stolen voices. Gather stray notes and lost voices until you are loud enough, then take it on.', blurb: 'The Great Silence breaks, and nine thousand stolen voices come out of it singing. They won’t hear of you leaving. You go into the Chorus at the head of all of them, and the song has a drum in it now. That part is you. It goes back to something that once folded itself round something bigger, in a warm pool.' },
    dissolve: { style: 'shadow', name: 'Let go', hint: 'The heart of the Chorus is at the very centre. Step into the drifting dust and creep along inside it (C). When a cloud from the next ring passes close, change over, and drift into the heart still creeping.', blurb: 'Nobody sees you arrive, because by then there isn’t a you to see. There’s a little warmth, and then a great many people making room. You have spent four billion years not being noticed. Now everyone knows you completely, and it turns out to be all right.' },
    chord: { style: 'spark', name: 'Find the chord', hint: 'Three spires stand round the shell, and ring when touched. The Chorus builds its chord from the ground up: the deepest voice first, and the biggest spire is the deepest. Sense (Q) to hear how it goes.', blurb: 'Three notes, and the silence between them turns out to be the shape of you. The Chorus has been singing round that gap since before your kind had hands. You fill it. The thought you have been part of all along finishes itself, and it is a question, and everyone laughs, and you begin.' },
  },
  obstacles: [
    // the inner mirrors, with six gaps between them
    ...ringOf(14.2, 6).map(([x, z]) => ({ kind: 'mirrorwall', x, z, w: 8, d: 1, rot: Math.atan2(-x, -z) })),
    // broken monoliths round the edge
    ...[0.5, 1.05, 2.1, 2.65, 3.5, 4.2, 5.2, 5.9].map((a) => { const [x, z] = at(36.5, a); return { kind: 'monolith', x, z, r: 1.3 }; }),
    ...SPIRES.map((s) => ({ kind: 'spire', x: s.x, z: s.z, r: 0.7 + s.size * 0.2, size: s.size })),
  ],
  zones: [
    ...DUST,
    { id: 'heartzone', kind: 'zone', x: 0, z: 0, r: 13, say: 'You can hear them all from here. Every one of them is leaving you room.' },
    { id: 'silencezone', kind: 'zone', x: -23, z: -21, r: 10, say: 'The song stops here, as if somebody had put a hand over it. The Great Silence is close.' },
  ],
  things: [
    { id: 'heart', kind: 'goal', look: 'heart', x: 0, z: 0, r: 2.6, route: 'dissolve', when: (g) => g.player.crouch,
      deny: 'You go straight through, still being yourself. Drift in quietly (C), and let go.' },
    ...SPIRES,
  ],
  critters: [
    { id: 'silence', type: 'silence', x: -23, z: -21 },
    // one between each pair of rings, going round against the dust
    { id: 'h1', type: 'hush', x: 24.5, z: 0, patrol: ringOf(24.5, 10, -1) },
    { id: 'h2', type: 'hush', x: -24.5, z: 0, patrol: ringOf(24.5, 10, -1, Math.PI) },
    { id: 'h3', type: 'hush', x: 0, z: -7, patrol: ringOf(7, 6, -1, -Math.PI / 2) },
    { id: 'first', type: 'firstvoice', x: 5, z: 33, yaw: 0.8 },
    ...[[-8, 33], [12, 31], [22, 22], [-22, 20], [30, 4], [-32, -6], [18, -24], [-4, -26], [0, 20], [16, 8]].map(([x, z], i) => ({ id: `voice${i}`, type: 'voice', x, z, roam: 4 })),
  ],
  food: [{ look: 'note', count: 22, value: 0.08, drift: true, respawn: 14, where: (g, x, z) => Math.hypot(x, z) > 16 }],
  update(g) {
    for (const zn of g.zones) {
      if (!zn.orbit) continue;
      [zn.x, zn.z] = at(zn.orbit.R, zn.orbit.a + zn.orbit.w * g.t);
    }
  },
  onSense(g) {
    g.emit('chord');
    g.toast('The Chorus hums it for you: deep, then middle, then high');
  },
  talk: (g) => [
    'Oh, it’s you! We hoped it would be. I was the first one here, you know. It was very quiet.',
    'There is a thing in the north-west that eats us. It’s made of everyone it ever hushed. Get loud enough, and sing it down.',
    'Or come as you are. Get into the dust and let it carry you round, and in, and round, and in. At the middle, let go. It doesn’t hurt. It’s like being remembered.',
    ORDER.some((o) => g.thing(o).lit) ? 'We heard that! Now the next one up. Smaller spire, higher voice.' : 'Or find our chord. Three spires. The deepest starts and the others lean on it. Sense (Q), and we’ll hum it for you.',
  ],
  tough(g, c) {
    if (c.type === 'silence' && g.growth < 1) return 'Your voice goes into it and doesn’t come out. You need more voices.';
    if (c.type === 'hush') return 'There is nothing there to hit. That’s what is wrong with it.';
    return null;
  },
  onKill(g, c) { if (c.type === 'silence') g.evolve('silence'); },
  onGrown(g) { g.say(g.voice, 'We are loud. We could fill anything. The Great Silence is in the north-west.'); },
  bot: {
    silence: [{ eat: 1 }, { kill: 'silence' }],
    dissolve: [
      { ride: nearest('outer'), until: passing('mid', 10.5) }, { ride: nearest('mid'), until: passing('inner', 11) },
      { ride: nearest('inner'), until: (g) => g.player.hidden && clear(g, 13) },
      { go: [0, 0], sneak: true },
    ],
    chord: [
      { sense: true }, { use: 'deep', until: (g) => g.thing('deep').lit }, { waitClear: ['h1', 'h2'], d: 7 },
      { use: 'middle', until: (g) => g.thing('middle').lit }, { waitClear: ['h1', 'h2'], d: 7 }, { use: 'high' },
    ],
  },
};
