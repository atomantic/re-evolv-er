// What you are at each stage, and everything else that lives there.

// speed in units/s; r is the body radius at the start of the stage (you grow
// by up to `grow` as you feed); cam is how far back the camera sits, and how
// high on you it looks (`eye`). `glide` forms make no footsteps; `drift` forms
// have weight, as in water, wherever they are.
export const FORMS = {
  cell: { name: 'Protocell', hp: 100, speed: 4.4, r: 0.55, grow: 0.5, reach: 0.9, bite: 1, verb: 'Engulf', cam: { dist: 6.2, height: 3.2 }, swim: 1.2 },
  finling: { name: 'Finling', hp: 100, speed: 6.2, r: 0.55, grow: 0.35, reach: 1.0, bite: 1, verb: 'Bite', cam: { dist: 5.6, height: 2.6 }, swim: 1.6 },
  fishapod: { name: 'Fishapod', hp: 100, speed: 5.4, landSpeed: 3.4, r: 0.6, grow: 0.3, reach: 1.1, bite: 1, verb: 'Bite', cam: { dist: 6, height: 3 }, swim: 0 },
  shrew: { name: 'Night-shrew', hp: 100, speed: 5.4, r: 0.4, grow: 0.3, reach: 0.9, bite: 1, verb: 'Bite', cam: { dist: 4.6, height: 2.2 }, swim: 0 },
  ape: { name: 'Forest ape', hp: 100, speed: 5.2, r: 0.6, grow: 0.25, reach: 1.3, bite: 1, verb: 'Strike', cam: { dist: 6.4, height: 3.2, eye: 1.0 }, swim: 0 },
  human: { name: 'Early human', hp: 100, speed: 5.2, r: 0.5, grow: 0.15, reach: 1.3, bite: 1, verb: 'Strike', cam: { dist: 6.4, height: 3.0, eye: 1.0 }, swim: 0 },
  // after people
  cyborg: { name: 'Cyborg', hp: 100, speed: 5.6, r: 0.5, grow: 0.15, reach: 1.4, bite: 1, verb: 'Strike', cam: { dist: 6.4, height: 3.0, eye: 1.0 }, swim: 0 },
  mind: { name: 'Uploaded mind', hp: 100, speed: 6.0, r: 0.5, grow: 0.25, reach: 1.3, bite: 1, verb: 'Overwrite', cam: { dist: 6.6, height: 3.2, eye: 0.8 }, swim: 0, glide: true },
  swarmling: { name: 'Swarmling', hp: 100, speed: 6.2, r: 0.55, grow: 0.45, reach: 1.3, bite: 1, verb: 'Absorb', cam: { dist: 7.2, height: 3.4, eye: 0.6 }, swim: 0, glide: true, drift: true },
};

// The order you become them in.
export const FORM_ORDER = ['cell', 'finling', 'fishapod', 'shrew', 'ape', 'human', 'cyborg', 'mind', 'swarmling'];

// behaviour:
//   hunter  patrols or wanders, notices you by sight, sound (and smell), chases and attacks
//   rival   keeps to its ground and drives you off it
//   sleeper a hunter that sleeps until something wakes it
//   prey    wanders and runs from you; worth eating
//   drifter wanders slowly and stings whatever it touches
//   npc     stays put and talks
// sight/hear in units; fov in radians (the whole cone); food is growth when eaten;
// medium 'water' keeps it in the water.
export const CRITTERS = {
  // the pool
  gulper: { name: 'Gulper', behaviour: 'hunter', r: 1.1, speed: 2.3, run: 3.9, hp: 3, dmg: 24, reach: 0.5, sight: 8, fov: 6.3, hear: 5, windup: 0.5, cooldown: 1.3, food: 0.3 },
  greatgulper: { name: 'The Great Gulper', behaviour: 'rival', r: 2.0, speed: 2.0, run: 3.6, hp: 7, dmg: 30, reach: 0.6, sight: 9, fov: 6.3, hear: 6, windup: 0.6, cooldown: 1.4, territory: 9, leash: 14, boss: true },
  sulphur: { name: 'Sulphur-eater', behaviour: 'prey', r: 0.35, speed: 2.2, run: 3.0, hp: 1, food: 0.12, embrace: true },
  purple: { name: 'Purple drifter', behaviour: 'prey', r: 0.35, speed: 2.2, run: 3.0, hp: 1, food: 0.12, embrace: true },
  amber: { name: 'Amber rod', behaviour: 'prey', r: 0.35, speed: 2.2, run: 3.0, hp: 1, food: 0.12, embrace: true },
  // the reef
  raker: { name: 'The Raker', behaviour: 'hunter', r: 1.4, speed: 3.0, run: 5.4, hp: 6, dmg: 28, reach: 1.0, sight: 11, fov: 2.6, hear: 6, windup: 0.55, cooldown: 1.5, boss: true },
  trilobite: { name: 'Trilobite', behaviour: 'prey', r: 0.45, speed: 1.4, run: 2.2, hp: 1, food: 0.13 },
  jelly: { name: 'Comb jelly', behaviour: 'drifter', r: 0.8, speed: 0.8, hp: 99, sting: 14 },
  nautilus: { name: 'Old Coil', behaviour: 'npc', r: 0.9 },
  // the shore
  lurker: { name: 'The Lurker', behaviour: 'hunter', r: 1.5, speed: 2.8, run: 5.6, hp: 99, dmg: 40, reach: 1.1, sight: 10, fov: 2.4, hear: 5, windup: 0.5, cooldown: 1.6, medium: 'water', boss: true, leash: 22 },
  scorpion: { name: 'The Sea Scorpion', behaviour: 'rival', r: 1.3, speed: 2.4, run: 4.0, hp: 6, dmg: 26, reach: 1.1, sight: 8, fov: 3.2, hear: 5, windup: 0.6, cooldown: 1.4, territory: 8, leash: 12, boss: true },
  millipede: { name: 'Millipede', behaviour: 'prey', r: 0.4, speed: 1.2, run: 1.8, hp: 1, food: 0.16 },
  lungfish: { name: 'Grandmother Lungfish', behaviour: 'npc', r: 0.9 },
  // the night
  snapper: { name: 'Snapper', behaviour: 'hunter', r: 0.8, speed: 2.6, run: 6.2, hp: 99, dmg: 34, reach: 0.9, sight: 10, fov: 2.2, hear: 6, windup: 0.4, cooldown: 1.2 },
  stalker: { name: 'The Stalker', behaviour: 'sleeper', r: 2.2, speed: 2.4, run: 5.0, hp: 99, dmg: 100, reach: 1.6, sight: 12, fov: 2.0, hear: 7, windup: 0.6, cooldown: 1.8, boss: true, leash: 26 },
  beetle: { name: 'Beetle', behaviour: 'prey', r: 0.25, speed: 1.6, run: 2.6, hp: 1, food: 0.13 },
  scar: { name: 'Old Scar', behaviour: 'rival', r: 0.65, speed: 3.0, run: 5.0, hp: 6, dmg: 18, reach: 0.8, sight: 8, fov: 3.0, hear: 5, windup: 0.45, cooldown: 1.2, territory: 7, leash: 11, boss: true },
  whiskers: { name: 'Grey Whiskers', behaviour: 'npc', r: 0.45 },
  // the canopy
  cat: { name: 'The Cat', behaviour: 'hunter', r: 1.0, speed: 2.6, run: 6.4, hp: 99, dmg: 45, reach: 1.0, sight: 11, fov: 2.2, hear: 6, smell: 18, windup: 0.45, cooldown: 1.5, boss: true },
  bigbrow: { name: 'Big Brow', behaviour: 'rival', r: 0.95, speed: 2.6, run: 4.6, hp: 7, dmg: 20, reach: 1.0, sight: 9, fov: 3.4, hear: 6, windup: 0.55, cooldown: 1.3, territory: 6, leash: 9, boss: true, canopy: true },
  troop: { name: 'Troop elder', behaviour: 'npc', r: 0.6, canopy: true },
  // the savanna
  lion: { name: 'The Lion', behaviour: 'hunter', r: 1.1, speed: 2.4, run: 6.2, hp: 9, dmg: 40, reach: 1.1, sight: 12, fov: 2.4, hear: 6, windup: 0.5, cooldown: 1.5, boss: true },
  hyena: { name: 'Hyena', behaviour: 'hunter', r: 0.75, speed: 2.8, run: 5.8, hp: 2, dmg: 14, reach: 0.9, sight: 9, fov: 2.6, hear: 6, windup: 0.35, cooldown: 1.0, food: 0.1, leash: 16 },
  hare: { name: 'Hare', behaviour: 'prey', r: 0.35, speed: 2.4, run: 6.0, hp: 1, food: 0.15 },
  elder: { name: 'Ama, the eldest', behaviour: 'npc', r: 0.5 },
  // the city
  drone: { name: 'Patrol drone', behaviour: 'hunter', r: 0.6, speed: 2.8, run: 5.8, hp: 3, dmg: 18, reach: 0.9, sight: 10, fov: 2.2, hear: 6, windup: 0.4, cooldown: 1.1, food: 0.15 },
  warden: { name: 'The Warden', behaviour: 'rival', r: 1.3, speed: 2.4, run: 4.4, hp: 8, dmg: 28, reach: 1.2, sight: 9, fov: 3.2, hear: 6, windup: 0.6, cooldown: 1.4, territory: 9, leash: 13, boss: true },
  crawler: { name: 'Scrap crawler', behaviour: 'prey', r: 0.35, speed: 1.8, run: 3.8, hp: 1, food: 0.14 },
  doc: { name: 'Doc Solder', behaviour: 'npc', r: 0.5 },
  // the lattice
  sentinel: { name: 'Sentinel', behaviour: 'hunter', r: 0.8, speed: 2.8, run: 6.2, hp: 99, dmg: 34, reach: 0.9, sight: 9, fov: 2.2, hear: 6, windup: 0.4, cooldown: 1.2 },
  daemon: { name: 'The Old Daemon', behaviour: 'rival', r: 1.4, speed: 2.6, run: 4.8, hp: 8, dmg: 28, reach: 1.1, sight: 9, fov: 3.4, hear: 6, windup: 0.55, cooldown: 1.3, territory: 9, leash: 13, boss: true },
  glitch: { name: 'Glitch', behaviour: 'prey', r: 0.35, speed: 2.6, run: 4.6, hp: 1, food: 0.14 },
  librarian: { name: 'The Librarian', behaviour: 'npc', r: 0.7 },
  // the chorus
  hush: { name: 'Hush', behaviour: 'hunter', r: 0.9, speed: 2.6, run: 6.6, hp: 99, dmg: 36, reach: 0.9, sight: 11, fov: 2.2, hear: 6, windup: 0.45, cooldown: 1.3 },
  silence: { name: 'The Great Silence', behaviour: 'rival', r: 2.0, speed: 2.4, run: 4.6, hp: 9, dmg: 30, reach: 1.0, sight: 10, fov: 6.3, hear: 6, windup: 0.6, cooldown: 1.4, territory: 10, leash: 14, boss: true },
  voice: { name: 'Lost voice', behaviour: 'prey', r: 0.35, speed: 2.2, run: 4.2, hp: 1, food: 0.13 },
  firstvoice: { name: 'The First Voice', behaviour: 'npc', r: 0.9 },
};

export const STYLES = {
  tooth: { name: 'Tooth', glyph: '◆', blurb: 'take it by force' },
  shadow: { name: 'Shadow', glyph: '◐', blurb: 'slip past unseen' },
  spark: { name: 'Spark', glyph: '✦', blurb: 'work out what the world wants' },
};
