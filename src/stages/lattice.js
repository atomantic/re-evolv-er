// Stage 8: inside the machine, on the afternoon of the singularity. You are an
// uploaded mind. Two firewalls cross the lattice, each with two gates in it,
// and the gates take turns: whatever is open now will be shut in a moment. The
// Sentinels can't use them at all.
//   Tooth  (daemon):   absorb loose bits until there is more of you than of the Old Daemon, and overwrite it
//   Shadow (backdoor): through the static and the gates to the back door somebody left
//   Spark  (fork):     two locks to hold at once, and only one of you: so make another

import { dist } from '../geom.js';

const GATE_SECS = 7; // how long each pair of gates stays open
const COPY_LIFE = 70;

// the two rows of firewall: which gates are in which, west then east
const ROWS = [{ z: 12, west: 'a', east: 'b' }, { z: -10, west: 'b', east: 'a' }];
const open = (pair) => (g) => g.vars.gate === pair;
// for the bot: the gates have only just opened, and nobody is waiting behind them
const fresh = (pair, id) => (g) => g.vars.gate === pair && (g.t % GATE_SECS) < 2.5 && dist(g.critter(id).x, g.critter(id).z, g.player.x, g.player.z) > 11;

export default {
  id: 'lattice',
  name: 'The Lattice',
  era: 'the afternoon of the singularity',
  place: 'inside the machine, where thought is weather',
  form: 'mind',
  medium: 'land',
  bounds: { x0: -36, x1: 36, z0: -36, z1: 36 },
  start: [0, 33, 0],
  words: {
    voice: 'KERNEL', growth: 'MEMORY', grown: 'MEMORY FULL', death: 'DELETED BY',
    again: 'Your line goes on: a backup of you wakes up, a little out of date',
  },
  light: () => 1,
  intro: 'No rain here. No weather at all, unless you count thinking. You left your body somewhere sensible and came in as light. The firewalls to the north open and shut in turns, and the Sentinels delete whatever they don’t recognise, which is you. The Librarian is nearby and remembers everything.',
  routes: {
    daemon: { style: 'tooth', name: 'Overwrite the Daemon', hint: 'The Old Daemon keeps the north-east corner. Absorb loose bits and glitches until there is more of you than there is of it, then overwrite it.', blurb: 'Line by line, the Old Daemon becomes you. It had been running since before there was anyone in here, and it was very tired. You inherit its keys, its grudges and nine billion locked doors, and you open every one of them.' },
    backdoor: { style: 'shadow', name: 'Out by the back door', hint: 'Somebody left a back door in the far north-west. Keep to the static (C), and go through each firewall as its gate drops. The gates take turns.', blurb: 'The door is exactly as wide as a thought nobody is having. On the other side there are no walls and no clock and no Sentinels, only room. You spread out into it, thinner and wider, until you can feel starlight on mirrors you don’t remember building.' },
    fork: { style: 'spark', name: 'Be in two places at once', hint: 'Two locks in the middle chamber have to be held at the same moment, and there is only one of you. The mirror in the south-east can fix that. Leave your copy at the west lock, then take the east one yourself.', blurb: 'Two hands on two locks, and both of them are yours. The way opens. You look at each other across the lattice, and neither of you is the copy. Your kind has learned that a self is something you can share.' },
  },
  obstacles: [
    ...ROWS.flatMap(({ z, west, east }, i) => [
      { kind: 'bulkhead', x: -27.5, z, w: 17, d: 2 }, { kind: 'bulkhead', x: 0, z, w: 26, d: 2 }, { kind: 'bulkhead', x: 27.5, z, w: 17, d: 2 },
      { kind: 'firewall', id: `gateW${i}`, x: -16, z, w: 6, d: 1.6, pass: open(west) },
      { kind: 'firewall', id: `gateE${i}`, x: 16, z, w: 6, d: 1.6, pass: open(east) },
    ]),
    ...[[-24, 26], [12, 26], [-8, 18], [30, 18], [0, 0], [-10, -3], [11, 4], [20, -4], [-31, -6], [0, -19], [8, -30], [-12, -26], [30, -17], [-33, -18]].map(([x, z]) => ({ kind: 'pillar', x, z, r: 1.2 })),
  ],
  zones: [
    // static: noise with nobody in it. It gathers along the firewalls, clear of the Sentinels' beats
    ...[[-6, 29], [-14, 28], [-17, 15.5], [17, 15.5], [21, 28], [-17, 7.5], [-6, 7.5], [5, 7.5], [17, 7.5], [28, 7], [-17, -5.5], [17, -5.5], [-17, -14.5], [-26, -15.5], [-31, -23], [17, -14.5], [3, -27]].map(([x, z], i) => ({
      id: `static${i}`, kind: 'cover', look: 'static', x, z, r: 3.4, say: i === 0 ? 'Static. Go still in it (C) and you are only noise.' : undefined,
    })),
    { id: 'wallzone', kind: 'zone', x: 0, z: 16, w: 72, d: 5, say: 'A firewall. Its two gates take turns: when one drops, the other rises. The Sentinels can’t follow you through either.' },
    { id: 'denzone', kind: 'zone', x: 23, z: -26, r: 10, say: 'Old code, layers deep, and all of it muttering. The Old Daemon lives here.' },
  ],
  things: [
    { id: 'door', kind: 'goal', look: 'backdoor', x: -30, z: -31, r: 2.2, route: 'backdoor' },
    // your copy lives in the mirror until you take it out; hold it too long and it is somebody else
    { id: 'copy', kind: 'item', item: 'copy', name: 'a copy of you', look: 'copy', x: 28, z: 30, life: COPY_LIFE, gone: true, returnGone: true,
      onExpire: (g, th) => {
        th.carried = false; th.gone = true; g.player.carrying = null; th.lifeT = undefined;
        g.emit('copyLeft');
        g.toast('Your copy has had too many thoughts of its own. It wishes you well, and leaves. The mirror can make another.');
      } },
    { id: 'mirror', kind: 'use', look: 'mirror', x: 28, z: 30, r: 1.0,
      prompt: (g) => (g.carrying('copy') || g.flags.copied ? null : 'Look into the mirror, and copy yourself'),
      use(g) {
        const c = g.thing('copy');
        if (g.player.carrying) g.drop();
        Object.assign(c, { gone: false, carried: true, lifeT: COPY_LIFE });
        g.player.carrying = c;
        g.emit('take', { id: 'copy', item: 'copy' });
        g.toast('There are two of you now. Don’t leave it too long, or it will be somebody else');
      } },
    { id: 'lockW', kind: 'use', look: 'lock', x: -31, z: 2, r: 0.9, lit: (g) => g.flags.copied,
      prompt: (g) => (g.flags.copied ? null : g.carrying('copy') ? 'Leave your copy to hold the west lock' : 'The west lock (let go and it closes again)'),
      use(g) {
        if (!g.carrying('copy')) { g.toast('It opens under your hand, and shuts when you let go. The other lock is right across the chamber.'); return; }
        g.consume();
        g.setFlag('copied');
        g.say(g.voice, 'Your copy puts its hand on the lock and nods at you. You know just what it’s thinking. Now the east lock.');
      } },
    { id: 'lockE', kind: 'use', look: 'lock', x: 32, z: -1, r: 0.9,
      prompt: (g) => (g.flags.copied ? 'Hold the east lock, both of you together' : 'The east lock (let go and it closes again)'),
      use(g) {
        if (g.flags.copied) { g.evolve('fork'); return; }
        g.toast('It opens under your hand, and shuts when you let go. If only there were two of you.');
      } },
  ],
  critters: [
    { id: 'daemon', type: 'daemon', x: 23, z: -26 },
    // one to each chamber, two in the middle: the gates keep them in
    { id: 's1', type: 'sentinel', x: -22, z: 22, patrol: [[-22, 22, 1.5], [18, 22, 1.5]] },
    { id: 's2', type: 'sentinel', x: -24, z: 1, patrol: [[-24, 1, 1.5], [-4, 1, 1.5]] },
    { id: 's3', type: 'sentinel', x: 25, z: 1, patrol: [[25, 1, 1.5], [4, 1, 1.5]] },
    { id: 's4', type: 'sentinel', x: -4, z: -21, patrol: [[-4, -21, 1.5], [-22, -21, 1.5]] },
    { id: 'lib', type: 'librarian', x: 5, z: 30, yaw: 0.6 },
    ...[[-14, 30], [16, 29], [-28, 20], [10, 17], [-14, 2], [4, -5], [16, 0], [-6, -22], [12, -20]].map(([x, z], i) => ({ id: `gl${i}`, type: 'glitch', x, z, roam: 4 })),
  ],
  food: [{ look: 'bit', count: 24, value: 0.08, drift: true, respawn: 14 }],
  setup(g) { g.vars.gate = 'a'; },
  update(g) {
    const now = Math.floor(g.t / GATE_SECS) % 2 ? 'b' : 'a';
    if (now !== g.vars.gate) { g.vars.gate = now; g.navV++; g.emit('gate', { gate: now }); }
  },
  talk: (g) => [
    'Welcome. You are the hundred billionth person to arrive, and I said that to the last one too, so somebody is lying.',
    'The Old Daemon in the north-east has never let anyone past. But it is only so much memory. Gather more than it has, and write over it.',
    'Someone very like you left a back door, far north-west. Stay in the static, and mind the gates. The Sentinels can’t follow you through a gate.',
    g.flags.copied ? 'I see two of you! Good. Now the east lock, dear. Together.' : 'Or think about it. Two locks in the middle chamber, both to be held at once. The mirror, east of here, will show you someone who could help.',
  ],
  tough(g, c) {
    if (c.type === 'daemon' && g.growth < 1) return 'It reads you, smiles, and changes nothing. You need more memory than that.';
    if (c.type === 'sentinel') return 'It is made of rules. You can’t break it, only avoid it.';
    return null;
  },
  onKill(g, c) { if (c.type === 'daemon') g.evolve('daemon'); },
  onGrown(g) { g.say(g.voice, 'There is more of you now than there is of the Old Daemon. It is in the north-east corner, past both firewalls.'); },
  bot: {
    daemon: [{ eat: 1 }, { kill: 'daemon' }],
    backdoor: [
      { go: [-6, 29], sneak: true }, { go: [-14, 28], sneak: true }, { waitClear: ['s1'], d: 14 }, { go: [-17, 15.5], sneak: true },
      { until: fresh('a', 's2') }, { go: [-17, 7.5], run: true }, { waitClear: ['s2'], d: 11 }, { go: [-17, -5.5], sneak: true },
      { until: fresh('b', 's4') }, { go: [-17, -14.5], run: true }, { go: [-26, -15.5], sneak: true },
      { waitClear: ['s4'], d: 14 }, { go: [-31, -23], sneak: true }, { go: [-30, -31], run: true },
    ],
    fork: [
      { use: 'mirror', until: (g) => g.carrying('copy') || g.flags.copied }, { go: [21, 28], sneak: true },
      { waitClear: ['s1'], d: 14 }, { go: [17, 15.5], sneak: true },
      { until: fresh('b', 's3') }, { go: [17, 7.5], run: true }, { go: [5, 7.5], sneak: true }, { go: [-6, 7.5], sneak: true }, { go: [-17, 7.5], sneak: true },
      { waitClear: ['s2'], d: 13 }, { use: 'lockW', run: true, until: (g) => g.flags.copied },
      { go: [-17, 7.5], run: true }, { go: [-6, 7.5], sneak: true }, { go: [5, 7.5], sneak: true }, { go: [17, 7.5], sneak: true },
      { waitClear: ['s3'], d: 13 }, { use: 'lockE', run: true },
    ],
  },
};
