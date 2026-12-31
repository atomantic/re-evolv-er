// A scripted player. It plays a stage through the same input the keyboard
// produces, with real movement, collisions, hunters and hunger. The tests use
// it to prove every way to evolve can be taken; `?autoplay=<route>` lets you
// watch it. Each stage keeps its scripts in `stage.bot[route]`.
//
// Steps:
//   { go: [x, z] | 'thingId', sneak, run, stop }   travel there
//   { eat: growth }                                 hunt food until that much grown
//   { kill: 'critterId' }                           fight it until it drops
//   { take: 'itemId' }                              pick it up
//   { use: 'thingId', until? }                      press E on it (until until(g))
//   { hold: 'thingId', until? }                     hold E on it until it's done
//   { ride: 'zoneId' | (g) => zoneId, until }       creep along inside a drifting patch of cover
//   { talk: 'critterId' }   { embrace: 'type' }     E on a creature
//   { waitClear: ['id', ...], d }                   keep still until they're d away and calm
//   { until: (g) => bool }                          keep still until it's true
//   { sense: true }   { refill: true }              sniff (Q); get back in the water
// After a death the script starts again from the top; steps that are already
// satisfied pass straight through.

import { dist, wrap, yawTo } from './geom.js';

const DT = 1 / 30;

export class Bot {
  constructor(game, route) {
    this.game = game;
    this.route = route;
    this.steps = game.stage.bot?.[route];
    if (!this.steps) throw new Error(`no bot script for ${route} on ${game.stage.id}`);
    this.i = 0;
    this.t = 0;
    this.path = null;
    this.log = [];
    this.pressT = 0;
    this.stuckT = 0;
    this.riding = null;
    this.wasDead = false;
  }

  get done() { return this.i >= this.steps.length; }

  next(why = '') {
    this.log.push(`step ${this.i} ${Object.keys(this.steps[this.i] || {})[0] || ''} done ${why}`);
    this.i++;
    this.t = 0;
    this.path = null;
    this.riding = null;
  }

  // Where an id is: a thing, a critter or a point.
  locate(id) {
    const g = this.game;
    if (Array.isArray(id)) return { x: id[0], z: id[1] };
    const th = g.thing(id);
    if (th) return { x: th.x, z: th.z, thing: th, layer: th.layer };
    const c = g.critter(id);
    if (c) return { x: c.x, z: c.z, critter: c, layer: c.layer };
    return null;
  }

  threats(r = 9) {
    const g = this.game, p = g.player;
    return g.critters.filter((c) => c.alive && c.state === 'chase' && c.layer === p.layer && dist(c.x, c.z, p.x, p.z) < r);
  }

  // Steer towards (x, z) along a planned path. True on arrival.
  travel(inp, x, z, { stop = 0.5, sneak = false, run = false } = {}) {
    const g = this.game, p = g.player;
    const d = dist(p.x, p.z, x, z);
    if (d < stop) return true;
    this.repath = (this.repath ?? 0) - DT;
    if (!this.path || this.repath <= 0 || dist(x, z, this.goal?.x ?? 1e9, this.goal?.z ?? 1e9) > 0.8) {
      this.goal = { x, z };
      this.path = g.nav(p.layer, g.pr, null, true).path(p.x, p.z, x, z, 60000) || [{ x, z }];
      this.repath = 1.0;
    }
    while (this.path.length > 1 && dist(p.x, p.z, this.path[0].x, this.path[0].z) < 0.45) this.path.shift();
    const wp = this.path[0] || { x, z };
    const wd = dist(p.x, p.z, wp.x, wp.z) || 1;
    inp.mx = (wp.x - p.x) / wd;
    inp.mz = (wp.z - p.z) / wd;
    // being chased: forget creeping and run for it
    const chased = this.threats().length > 0;
    inp.crouch = sneak && !chased;
    inp.sprint = (run || chased) && !inp.crouch;
    // stuck against something: wiggle and plan again
    if (this.last && dist(p.x, p.z, this.last.x, this.last.z) < 0.004) this.stuckT += DT; else this.stuckT = 0;
    this.last = { x: p.x, z: p.z };
    if (this.stuckT > 0.8) {
      const s = Math.sin(this.t * 4) > 0 ? 1 : -1, ox = inp.mx, oz = inp.mz;
      inp.mx = -oz * s; inp.mz = ox * s;
      this.repath = 0;
      if (this.stuckT > 2.5) this.stuckT = 0;
    }
    return false;
  }

  face(inp, x, z) {
    const p = this.game.player;
    inp.face = yawTo(p.x, p.z, x, z);
    // nudge round to face it: movement turns you, standing still uses face
    if (Math.abs(wrap(inp.face - p.yaw)) > 0.5 && !inp.mx && !inp.mz) {
      const d = dist(p.x, p.z, x, z) || 1;
      inp.mx = ((x - p.x) / d) * 0.05; inp.mz = ((z - p.z) / d) * 0.05;
    }
  }

  press(inp) {
    if (this.pressT > 0) return false;
    inp.use = true;
    this.pressT = 0.35;
    return true;
  }

  input(dt = DT) {
    const g = this.game, p = g.player;
    this.t += dt;
    this.pressT -= dt;
    const inp = { mx: 0, mz: 0 };
    if (g.dead) { this.wasDead = true; return inp; }
    if (this.wasDead) { this.wasDead = false; this.log.push(`died (${g.lastHit}); starting the script again`); this.i = 0; this.t = 0; this.path = null; this.riding = null; }
    if (g.result || this.done) return inp;
    if (g.choice) { g.choose(0); return inp; }
    const step = this.steps[this.i];

    // out of breath on land: get back in the water first
    const s = g.stage;
    if (s.breathSecs && !g.flags.lungs && (p.breath < 0.32 || (this.refilling && p.breath < 0.95)) && !g.waterAt(p.x, p.z) && !step.until) {
      this.refilling = true;
      const w = s.nearestWater(g, p.x, p.z);
      this.travel(inp, w.x, w.z, { stop: 0.3, run: p.breath < 0.2 });
      return inp;
    }
    if (g.waterAt(p.x, p.z) && p.breath >= 0.95) this.refilling = false;
    if (this.refilling && g.waterAt(p.x, p.z)) return inp;

    if (step.go) {
      const at = this.locate(step.go);
      if (this.travel(inp, at.x, at.z, { stop: step.stop ?? 0.7, sneak: step.sneak, run: step.run })) this.next();
    } else if (step.eat !== undefined) {
      if (p.growth >= step.eat) return this.next(`growth ${p.growth.toFixed(2)}`), inp;
      this.hunt(inp);
    } else if (step.kill) {
      const c = g.critter(step.kill);
      if (!c || !c.alive || c.frozen) return this.next('it’s down'), inp;
      this.fight(inp, c);
    } else if (step.take) {
      if (g.carrying(g.thing(step.take)?.item)) return this.next(), inp;
      this.useOn(inp, step.take, step);
    } else if (step.use) {
      if (step.until && step.until(g)) return this.next(), inp;
      if (this.useOn(inp, step.use, step) && !step.until) this.next();
    } else if (step.ride) {
      if (step.until(g)) return this.next(), inp;
      this.riding ||= typeof step.ride === 'function' ? step.ride(g) : step.ride;
      const zn = g.zones.find((z) => z.id === this.riding);
      this.travel(inp, zn.x, zn.z, { stop: 0.6, sneak: true });
      if (dist(p.x, p.z, zn.x, zn.z) < zn.r) { inp.crouch = true; inp.sprint = false; }
    } else if (step.hold) {
      if (step.until && step.until(g)) return this.next(), inp;
      const th = g.thing(step.hold);
      const at = this.locate(step.hold);
      if (g.focus?.thing === th) { inp.useHeld = true; this.face(inp, at.x, at.z); }
      else this.travel(inp, at.x, at.z, { stop: 1.0 + (th.r || 0), sneak: true });
    } else if (step.talk) {
      if (this.useOn(inp, step.talk, step)) this.next();
    } else if (step.embrace) {
      const c = g.critters.filter((k) => k.alive && k.type === step.embrace).sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z))[0];
      if (!c) return inp;
      if (g.focus?.critter === c) { if (this.press(inp)) this.next(); return inp; }
      this.travel(inp, c.x, c.z, { stop: 0.6 + c.def.r, sneak: dist(c.x, c.z, p.x, p.z) < 6 });
      if (dist(c.x, c.z, p.x, p.z) < 3) this.face(inp, c.x, c.z);
    } else if (step.waitClear) {
      const clear = step.waitClear.every((id) => { const c = g.critter(id); return !c || !c.alive || (dist(c.x, c.z, p.x, p.z) > step.d && c.state !== 'chase'); });
      if (clear || this.t > 45) return this.next(clear ? 'clear' : 'gave up waiting'), inp;
      inp.crouch = true;
    } else if (step.until) {
      if (step.until(g) || this.t > 150) return this.next(), inp;
      inp.crouch = true;
    } else if (step.sense) {
      inp.sense = true;
      this.next();
    } else if (step.refill) {
      if (g.waterAt(p.x, p.z) && p.breath > 0.97) return this.next(), inp;
      const w = s.nearestWater(g, p.x, p.z);
      this.travel(inp, w.x, w.z, { stop: 0.2 });
      if (g.waterAt(p.x, p.z)) { inp.mx = 0; inp.mz = 0; }
    } else this.next('(unknown step)');
    return inp;
  }

  // Walk to a thing or creature and press E once it is what you'd use.
  useOn(inp, id, step) {
    const g = this.game, at = this.locate(id);
    if (!at) return false;
    const target = at.thing || at.critter;
    if (g.focus && (g.focus.thing === target || g.focus.critter === target)) {
      this.face(inp, at.x, at.z);
      return this.press(inp);
    }
    const near = dist(g.player.x, g.player.z, at.x, at.z) < 1.2 + (at.thing?.r || at.critter?.def.r || 0);
    if (near) this.face(inp, at.x, at.z);
    else this.travel(inp, at.x, at.z, { stop: 0.9 + (at.thing?.r || at.critter?.def.r || 0), sneak: step.sneak, run: step.run });
    return false;
  }

  dangerous(x, z) {
    const g = this.game;
    for (const c of g.critters) {
      if (!c.alive || c.frozen) continue;
      const b = c.def.behaviour;
      if (b === 'hunter' && c.def.dmg >= 20 && dist(c.x, c.z, x, z) < 8) return true;
      if (b === 'sleeper' && dist(c.x, c.z, x, z) < 10) return true;
      if (b === 'rival' && dist(c.home.x, c.home.z, x, z) < c.def.territory + 2) return true;
      if (b === 'drifter' && dist(c.x, c.z, x, z) < 2.5) return true;
    }
    if (g.zonesAt(x, z, g.player.layer, 'hazard').some((zn) => !(zn.unless && zn.unless(g)))) return true;
    return false;
  }

  // Find the nearest safe food and get it: snap up what lies still, run down what runs.
  hunt(inp) {
    const g = this.game, p = g.player;
    if (this.threats(7).length) {
      // something is after us: bite it if it's small, otherwise get away
      const t = this.threats(7)[0];
      if (!g.stage.tough?.(g, t) && t.def.hp <= 3) return this.fight(inp, t);
      const a = yawTo(t.x, t.z, p.x, p.z);
      return this.travel(inp, p.x - Math.sin(a) * 6, p.z - Math.cos(a) * 6, { run: true });
    }
    let best = null, bd = Infinity;
    for (const th of g.things) {
      if (th.kind !== 'food' || th.gone || th.layer !== p.layer || this.dangerous(th.x, th.z)) continue;
      const d = dist(p.x, p.z, th.x, th.z);
      if (d < bd) { bd = d; best = { x: th.x, z: th.z }; }
    }
    for (const c of g.critters) {
      if (!c.alive || c.def.behaviour !== 'prey' || c.layer !== p.layer || c.gone || this.dangerous(c.x, c.z)) continue;
      const d = dist(p.x, p.z, c.x, c.z) * 1.2;
      if (d < bd) { bd = d; best = { x: c.x, z: c.z, c }; }
    }
    if (!best) { this.travel(inp, g.stage.start[0], g.stage.start[1]); return; }
    if (best.c) {
      const d = dist(p.x, p.z, best.c.x, best.c.z) - best.c.def.r;
      if (d < g.form.reach + g.pr * 0.4) { this.face(inp, best.c.x, best.c.z); inp.act = true; }
      this.travel(inp, best.c.x, best.c.z, { stop: 0.2, run: d < 6 });
    } else this.travel(inp, best.x, best.z, { stop: 0.1 });
  }

  fight(inp, c) {
    const g = this.game, p = g.player;
    const reach = (p.carrying?.weapon?.reach ?? g.form.reach) + g.pr * 0.5;
    const d = dist(p.x, p.z, c.x, c.z) - c.def.r;
    const theirs = c.def.reach + c.def.r + g.pr + 0.45;
    // dodge a wind-up by stepping back out of reach
    if (c.atk && dist(p.x, p.z, c.x, c.z) < theirs + 0.5) {
      const a = yawTo(c.x, c.z, p.x, p.z);
      inp.mx = -Math.sin(a); inp.mz = -Math.cos(a);
      inp.sprint = true;
      return;
    }
    if (d > reach * 0.85) {
      this.travel(inp, c.x, c.z, { stop: reach * 0.6 + c.def.r, run: d > 3 });
      if (d < reach + 1) this.face(inp, c.x, c.z);
      return;
    }
    this.face(inp, c.x, c.z);
    inp.mx = 0; inp.mz = 0;
    inp.act = Math.abs(wrap(yawTo(p.x, p.z, c.x, c.z) - p.yaw)) < 0.8;
  }
}
