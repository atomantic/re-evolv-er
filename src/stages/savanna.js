// Stage 6: the savanna at dusk, three hundred thousand years ago. You are
// human, or nearly. Night is coming, and the lion with it.
//   Tooth  (spear): bind a flint point to a stick, and face the lion
//   Shadow (fire):  steal a burning branch from the lightning tree and carry it home through the grass
//   Spark  (mark):  red earth and charcoal on the cave wall, and your hand pressed between them

const EMBER_LIFE = 75;

export default {
  id: 'savanna',
  name: 'The First Fire',
  era: '300,000 years ago',
  place: 'the savanna, as night comes on',
  form: 'human',
  medium: 'land',
  bounds: { x0: -45, x1: 45, z0: -45, z1: 45 },
  start: [0, 33, 0],
  light: (g) => 1 - 0.3 * (g.vars.dusk || 0),
  intro: 'The sun is going down over the grass. The cave on the hill to the north is home, but it is cold and dark, and the lion walks between here and there. Lightning has set a tree burning to the east. Ama, the eldest, is waiting for you by the river.',
  routes: {
    spear: { style: 'tooth', name: 'Face the lion', hint: 'A straight stick lies under the acacia to the west; the flint outcrop is further north-west. Bind a point to the stick, then go and find the lion.', blurb: 'The lion comes out of the grass and meets the point of your spear. The clan eats well tonight, and the stories they tell round the fire are about you. Your kind is the hunter now.' },
    fire: { style: 'shadow', name: 'Bring home the fire', hint: 'Take a burning branch from the lightning tree in the east, then carry it back to the hearth in the cave before it goes out. The hyenas are around the tree; the tall grass hides you (C).', blurb: 'The ember catches in the hearth, and the cave is warm and gold and full of faces. Nothing comes near the fire. Your kind will never again be without it: cooked food, long nights, stories.' },
    mark: { style: 'spark', name: 'Leave your mark', hint: 'Red ochre is in the clay by the river; charcoal is on the burnt ground by the lightning tree. Take them to the cave wall, one at a time, and leave your mark.', blurb: 'You press your hand to the wall and blow red earth around it. When you take your hand away, it is still there. Someone will find it forty thousand years from now, and know that you were here.' },
  },
  obstacles: [
    // the hill and the cave in it
    { kind: 'cliff', x: -5.5, z: -39, w: 2, d: 12 }, { kind: 'cliff', x: 5.5, z: -39, w: 2, d: 12 }, { kind: 'cliff', x: 0, z: -44, w: 13, d: 2 },
    { kind: 'hill', x: -17, z: -40, r: 11 }, { kind: 'hill', x: 17, z: -40, r: 11 },
    // acacias, the lightning tree, rocks
    ...[[-22, 10], [14, 24], [-30, 26], [32, 22], [-12, -14], [22, -26], [-34, -6], [8, -4]].map(([x, z]) => ({ kind: 'acacia', x, z, r: 0.8 })),
    { kind: 'burning', id: 'burntree', x: 30, z: -8, r: 1.1 },
    { kind: 'outcrop', x: -31, z: -16, r: 2.6 },
    { kind: 'boulder', x: 2, z: 10, r: 1.6 }, { kind: 'boulder', x: -16, z: 2, r: 1.4 }, { kind: 'boulder', x: 20, z: 12, r: 1.4 },
    { kind: 'river', x: 0, z: 42, w: 90, d: 6, low: true },
  ],
  zones: [
    ...[[8, 24], [14, 15], [20, 6], [24, -2], [16, -12], [8, -20], [3, -28], [-10, 20], [-18, 4], [-24, -6], [-6, -4], [30, 8], [-28, 14]].map(([x, z], i) => ({
      id: `grass${i}`, kind: 'cover', look: 'grass', x, z, r: 5, say: i === 0 ? 'Tall grass, taller than you crouching. Hold C and nothing will see you in it.' : undefined,
    })),
    { id: 'cavezone', kind: 'zone', x: 0, z: -38, w: 9, d: 9, say: 'The cave: cold stone and old bones. A ring of hearthstones with nothing in it, and a long smooth wall at the back.' },
    { id: 'treezone', kind: 'zone', x: 30, z: -8, r: 7, say: 'The lightning tree is still burning, and the hyenas are circling, afraid of it and drawn to it.' },
  ],
  things: [
    { id: 'stick', kind: 'item', item: 'stick', name: 'a straight stick', look: 'stick', x: -21, z: 12.5 },
    { id: 'ochre', kind: 'item', item: 'ochre', name: 'red ochre', look: 'ochre', x: -16, z: 37 },
    { id: 'charcoal', kind: 'item', item: 'charcoal', name: 'charcoal', look: 'charcoal', x: 26, z: -3 },
    // the branch lives in the tree until you break one off; put it down and you can pick it up again
    { id: 'ember', kind: 'item', item: 'ember', name: 'a burning branch', look: 'ember', x: 31.8, z: -6.6, life: EMBER_LIFE, gone: true, returnGone: true,
      onTake: (g, th) => { if (th.lifeT === undefined) th.lifeT = EMBER_LIFE; },
      onExpire: (g, th) => {
        th.carried = false; th.gone = true; g.player.carrying = null; th.lifeT = undefined;
        g.emit('emberOut'); g.toast('The branch burns down to nothing. There are more on the tree.');
      } },
    { id: 'branch', kind: 'use', look: 'none', x: 30, z: -8, r: 1.1,
      prompt: (g) => (g.carrying('ember') ? null : 'Break off a burning branch'),
      use(g) {
        const e = g.thing('ember');
        if (g.player.carrying) g.drop();
        Object.assign(e, { gone: false, carried: true, lifeT: EMBER_LIFE });
        g.player.carrying = e;
        g.emit('take', { id: 'ember', item: 'ember' });
        g.toast('You snap off a burning branch. Hurry: it will burn down');
      } },
    { id: 'flint', kind: 'use', look: 'flint', x: -28.2, z: -14.4, r: 0.6,
      prompt: (g) => (g.carrying('stick') ? 'Knap a flint point and bind it to the stick' : g.flags.spear ? null : 'Flint (you need something to bind it to)'),
      use(g) {
        if (!g.carrying('stick')) { g.toast('Good sharp flint. You need a shaft to bind it to: a straight stick.'); return; }
        g.consume();
        const spear = g.addThing({ id: 'spear', kind: 'item', item: 'spear', name: 'the spear', look: 'spear', x: g.player.x, z: g.player.z, weapon: { reach: 2.4, dmg: 2.6 } });
        spear.carried = true; g.player.carrying = spear;
        g.setFlag('spear');
        g.emit('craft');
        g.say('INSTINCT', 'Knock, knock, flake: a point as sharp as a tooth, bound to the stick with sinew. You hold a spear. Now find the lion.');
      } },
    { id: 'hearth', kind: 'use', look: 'hearth', x: 0, z: -36, r: 1.0,
      prompt: (g) => (g.carrying('ember') ? 'Lay the burning branch in the hearth' : null),
      use(g) { g.consume(); g.emit('fire'); g.evolve('fire'); } },
    { id: 'wall', kind: 'use', look: 'wall', x: 0, z: -42.2, r: 0.8,
      prompt(g) {
        if (g.carrying('ochre')) return 'Grind the red ochre onto the wall';
        if (g.carrying('charcoal')) return 'Draw on the wall with the charcoal';
        if (g.flags.ochre && g.flags.charcoal) return 'Press your hand to the wall';
        return g.flags.ochre || g.flags.charcoal ? 'The wall (it needs both: red ochre and charcoal)' : null;
      },
      use(g) {
        if (g.carrying('ochre')) { g.consume(); g.setFlag('ochre'); g.say('INSTINCT', 'Red, like blood, like the sunset. The wall drinks it. Now something black.'); }
        else if (g.carrying('charcoal')) { g.consume(); g.setFlag('charcoal'); g.say('INSTINCT', 'Black lines: a lion, a hand, a sun. The wall begins to speak.'); }
        else if (g.flags.ochre && g.flags.charcoal) { g.emit('mark'); g.evolve('mark'); return; }
        else { g.toast('Bare stone. It wants colour: red ochre from the river clay, charcoal from the burnt ground.'); return; }
        if (g.flags.ochre && g.flags.charcoal) g.toast('Both colours are on the wall. Press your hand to it.');
      } },
  ],
  critters: [
    { id: 'lion', type: 'lion', x: 0, z: 0, patrol: [[0, 0, 1], [-20, -8], [-12, -24, 1], [12, -20], [22, 4, 1], [6, 16], [-14, 18, 1]] },
    { id: 'h1', type: 'hyena', x: 26, z: -10, roam: 6 },
    { id: 'h2', type: 'hyena', x: 33, z: -2, roam: 6 },
    { id: 'h3', type: 'hyena', x: 34, z: -14, roam: 6 },
    { id: 'ama', type: 'elder', x: 3, z: 35, yaw: 2.5 },
    ...[[-30, 30], [24, 30], [-36, 12], [36, 34]].map(([x, z], i) => ({ id: `hare${i}`, type: 'hare', x, z, roam: 5 })),
  ],
  setup(g) { g.vars.dusk = 0; },
  update(g) { g.vars.dusk = Math.min(1, g.t / 240); },
  talk: (g) => [
    'You’re back. Good. Night is coming and the cave is cold. And the lion is out there tonight.',
    g.flags.spear ? 'A spear! Now go and find the lion. Hold it out in front of you and keep the point between you.' : 'Your father’s father hunted the lion. He had a stick under the acacia to the west, and flint from the outcrop past it, and he made a spear.',
    'The lightning tree is burning, to the east. Bring fire home before it goes out, a burning branch, and nothing will come into the cave tonight. Keep to the tall grass. The hyenas are bold.',
    'And the wall at the back of the cave. My mother’s mother put her hand there. Red earth from the river clay, black from the burnt ground. Make your own.',
  ],
  tough(g, c) {
    if (c.type === 'lion' && !g.carrying('spear')) return 'Bare hands won’t stop a lion. Make a spear.';
    return null;
  },
  onKill(g, c) { if (c.type === 'lion') g.evolve('spear'); },
  bot: {
    spear: [{ take: 'stick' }, { use: 'flint', until: (g) => g.flags.spear }, { kill: 'lion' }],
    fire: [
      { go: [8, 24], sneak: true }, { go: [14, 15], sneak: true }, { go: [20, 6], sneak: true }, { go: [24, -2], sneak: true },
      { use: 'branch', until: (g) => g.carrying('ember') }, { go: [16, -12], run: true }, { go: [8, -20], run: true }, { go: [3, -28], run: true },
      { use: 'hearth' },
    ],
    mark: [
      { take: 'ochre' }, { go: [-10, 20] }, { go: [-6, -4] }, { use: 'wall', until: (g) => g.flags.ochre },
      { go: [3, -28] }, { go: [16, -12], sneak: true }, { take: 'charcoal', run: true }, { go: [8, -20], run: true }, { use: 'wall', until: (g) => g.flags.charcoal }, { use: 'wall' },
    ],
  },
};
