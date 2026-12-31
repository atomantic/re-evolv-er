// The simulation of one stage: you, what lives there, what you can eat, carry
// and use, and the three ways to evolve out. No rendering and no DOM: main.js
// draws it, the tests play it headlessly with the bot.

import { CRITTERS, FORMS } from './data.js';
import { NavGrid, clampBounds, dist, fwd, inBounds, inShape, pushOut, sdf, segHits, wrap, yawTo } from './geom.js';
import { rng } from './util.js';

const RESPAWN_DELAY = 2.6;
const BITE_COOLDOWN = 0.42;

export class Game {
  constructor({ stage, lineage = null, seed = 1 }) {
    this.stage = stage;
    this.lineage = lineage;
    this.rand = rng(stage.n * 977 + seed);
    this.form = FORMS[stage.form];
    this.t = 0;
    this.events = [];
    this.flags = {};
    this.vars = {};
    this.result = null;
    this.deaths = 0;
    this.kills = 0;
    this.eaten = 0;
    this.spotted = 0;
    this.navV = 0;
    this.navs = new Map();
    this.choice = null;
    this.focus = null;
    this.senseT = 0;
    this.senseCd = 0;
    this.saidZones = new Set();
    this.dead = false;
    this.deadT = 0;
    this.lastHit = null;

    const f = this.form;
    const [sx, sz, syaw = 0] = stage.start;
    this.player = {
      x: sx, z: sz, yaw: syaw, vx: 0, vz: 0, speed: 0, moving: false,
      hp: f.hp, maxHp: f.hp, stamina: 1, tired: false, growth: 0, breath: 1,
      crouch: false, hidden: false, sprint: false, noise: 0, carrying: null,
      layer: stage.startLayer || 'ground', hurtT: 0, biteT: 0, holdT: 0,
      alt: 0, // how far above your usual swimming depth (stages with `sky`)
    };
    // something hunting from above the water: see updateSky
    this.bird = stage.sky ? { state: 'away', x: 0, z: 0, t: 0, exposure: 0, calm: 0, ang: 0, tx: 0, tz: 0, k: 0 } : null;
    this.obstacles = (stage.obstacles || []).map((o, i) => ({ id: o.id || `o${i}`, layer: 'ground', ...o }));
    this.zones = (stage.zones || []).map((z, i) => ({ id: z.id || `z${i}`, layer: 'ground', ...z }));
    this.platforms = stage.platforms || [];
    this.things = [];
    for (const t of stage.things || []) this.addThing(t);
    this.critters = (stage.critters || []).map((c) => this.spawn(c));
    // food scattered by rule rather than placed by hand
    for (const rule of stage.food || []) {
      for (let i = 0; i < rule.count; i++) {
        const at = this.freeSpot(rule);
        this.addThing({ id: `${rule.look}${i}`, kind: 'food', look: rule.look, value: rule.value, x: at.x, z: at.z, layer: rule.layer || 'ground', drift: rule.drift, respawn: rule.respawn, rule });
      }
    }
    stage.setup?.(this);
  }

  // ------------------------------------------------------------- lookups

  get growth() { return this.player.growth; }
  get pr() { return this.form.r * (1 + this.form.grow * this.player.growth); }
  thing(id) { return this.things.find((t) => t.id === id) || null; }
  critter(id) { return this.critters.find((c) => c.id === id) || null; }
  emit(type, data = {}) { this.events.push({ type, t: this.t, ...data }); }
  say(who, text) { this.emit('say', { who, text }); }
  toast(text) { this.emit('toast', { text }); }
  // who speaks when it is you talking to yourself
  get voice() { return this.stage.words?.voice || 'INSTINCT'; }
  setFlag(k, v = true) { if (this.flags[k] !== v) { this.flags[k] = v; this.navV++; this.emit('flag', { flag: k }); } }
  carrying(item) { return this.player.carrying?.item === item; }

  addThing(t) {
    const th = { gone: false, found: !t.secret, layer: 'ground', progress: 0, ...t, ox: t.x, oz: t.z };
    this.things.push(th);
    return th;
  }

  spawn(spec) {
    const def = CRITTERS[spec.type];
    if (!def) throw new Error(`no critter type ${spec.type}`);
    const c = {
      id: spec.id || `${spec.type}${this.critters?.length ?? 0}`, type: spec.type, def, spec,
      x: spec.x, z: spec.z, yaw: spec.yaw ?? this.rand.range(-3, 3),
      home: { x: spec.x, z: spec.z, yaw: spec.yaw ?? 0 },
      layer: spec.layer || (def.canopy ? 'canopy' : 'ground'),
      hp: spec.hp ?? def.hp, alive: true, state: def.behaviour === 'sleeper' ? 'sleep' : 'patrol',
      aware: 0, lastKnown: null, lostT: 0, searchT: 0, atk: null, atkCd: 0, path: null, pathT: 0,
      pi: 0, wanderTo: null, wanderT: 0, speed: 0, stingCd: 0, talkI: 0, stunT: 0, calm: !!spec.calm,
      wakeT: 0, hitT: 0,
    };
    return c;
  }

  // A random open spot for scattered food.
  freeSpot(rule) {
    for (let k = 0; k < 200; k++) {
      let x, z;
      if (rule.area?.r !== undefined) {
        const a = this.rand.range(0, Math.PI * 2), d = Math.sqrt(this.rand.next()) * rule.area.r;
        x = rule.area.x + Math.cos(a) * d; z = rule.area.z + Math.sin(a) * d;
      } else {
        const b = rule.area || this.stage.bounds;
        const r = b.r !== undefined ? { x0: -b.r, x1: b.r, z0: -b.r, z1: b.r } : b;
        x = this.rand.range(r.x0, r.x1); z = this.rand.range(r.z0, r.z1);
      }
      if (!inBounds(this.stage.bounds, x, z, 1.5)) continue;
      if (this.solidAt(x, z, rule.layer || 'ground', 0.8)) continue;
      if (rule.where && !rule.where(this, x, z)) continue;
      if (rule.layer === 'canopy' && !this.onPlatform(x, z)) continue;
      return { x, z };
    }
    return { x: 0, z: 0 };
  }

  // ------------------------------------------------------------- the world's shape

  onPlatform(x, z, pad = 0) { return this.platforms.some((s) => sdf(s, x, z) < -pad); }

  // `pass` lets the player (only) through: over the reef, say.
  obstacleSolid(o, layer, player = false) {
    if (o.layer !== 'all' && o.layer !== layer) return false;
    if (player && o.pass && o.pass(this)) return false;
    return true;
  }

  solidAt(x, z, layer = 'ground', pad = 0, player = false) {
    for (const o of this.obstacles) if (this.obstacleSolid(o, layer, player) && sdf(o, x, z) < pad) return true;
    return false;
  }

  waterAt(x, z) { return this.stage.waterAt ? this.stage.waterAt(this, x, z) : this.stage.medium === 'water'; }

  zonesAt(x, z, layer = 'ground', kind = null) {
    return this.zones.filter((zn) => (!kind || zn.kind === kind) && (zn.layer === 'all' || zn.layer === layer) && !(zn.off && zn.off(this)) && inShape(zn, x, z));
  }

  // Line of sight across the plane: tall things block it, low things do not.
  sightClear(ax, az, bx, bz, layer = 'ground') {
    for (const o of this.obstacles) {
      if (o.low || !this.obstacleSolid(o, layer)) continue;
      if (segHits(o, ax, az, bx, bz, -0.1)) return false;
    }
    return true;
  }

  // A grid for something of radius pad on a layer (optionally kept to water).
  nav(layer = 'ground', pad = 0.5, medium = null, player = false) {
    pad = Math.round(pad * 4) / 4;
    const key = `${layer}|${pad}|${medium}|${player}|${this.navV}`;
    let n = this.navs.get(key);
    if (!n) {
      const b = this.stage.bounds;
      n = new NavGrid(b, (x, z) => !inBounds(b, x, z, pad * 0.8)
        || this.solidAt(x, z, layer, pad * 0.9, player)
        || (layer === 'canopy' && !this.onPlatform(x, z, 0.1))
        || (medium === 'water' && !this.waterAt(x, z))
        || (this.stage.blocked ? this.stage.blocked(this, x, z, layer, medium, player) : false)
        || (player && this.stage.unsafe ? this.stage.unsafe(this, x, z) : false), this.stage.navCell || 1);
      // keep the cache from growing without bound as flags change
      if (this.navs.size > 24) this.navs.clear();
      this.navs.set(key, n);
    }
    return n;
  }

  // Move a circle by (dx, dz) and slide it out of whatever it hits.
  move(o, dx, dz, r, layer, { medium = null } = {}) {
    const isPlayer = o === this.player;
    let x = o.x + dx, z = o.z + dz;
    if (layer === 'canopy') {
      // on the branches: you cannot step off into the air
      if (!this.onPlatform(x, z, 0.05)) {
        if (this.onPlatform(x, o.z, 0.05)) z = o.z;
        else if (this.onPlatform(o.x, z, 0.05)) x = o.x;
        else { x = o.x; z = o.z; }
      }
    }
    if (medium === 'water' && !this.waterAt(x, z)) {
      if (this.waterAt(x, o.z)) z = o.z; else if (this.waterAt(o.x, z)) x = o.x; else { x = o.x; z = o.z; }
    }
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (const ob of this.obstacles) {
        if (!this.obstacleSolid(ob, layer, isPlayer)) continue;
        const p = pushOut(ob, x, z, r);
        if (p) { x = p.x; z = p.z; moved = true; }
      }
      if (!moved) break;
    }
    const c = clampBounds(this.stage.bounds, x, z, r);
    if (this.stage.blocked && this.stage.blocked(this, c.x, c.z, layer, medium, isPlayer)) return;
    o.x = c.x; o.z = c.z;
  }

  // ------------------------------------------------------------- the frame

  update(dt, input = {}) {
    if (this.result) return;
    this.t += dt;
    const p = this.player;
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.biteT = Math.max(0, p.biteT - dt);
    this.senseT = Math.max(0, this.senseT - dt);
    this.senseCd = Math.max(0, this.senseCd - dt);

    if (this.dead) {
      this.deadT -= dt;
      if (this.deadT <= 0) this.respawn();
      return;
    }

    if (this.choice) {
      // a decision freezes you but not the world
      input = { ...input, mx: 0, mz: 0, act: false, use: false };
    }
    this.movePlayer(dt, input);
    this.applyZones(dt);
    this.updateFocus();
    if (input.use) this.use();
    if (input.useHeld && this.focus?.hold) this.holdUse(dt); else if (!input.useHeld) p.holdT = 0;
    if (input.act) this.act();
    if (input.sense) this.sense();
    this.updateThings(dt);
    for (const c of this.critters) {
      if (c.alive) this.updateCritter(c, dt);
      else if (c.def.behaviour === 'prey' && !c.gone) {
        // the pool, the reef and the forest floor fill back up
        c.deadT = (c.deadT || 0) + dt;
        if (c.deadT > 22 && dist(c.home.x, c.home.z, p.x, p.z) > 8) Object.assign(c, { alive: true, hp: c.def.hp, x: c.home.x, z: c.home.z, deadT: 0, state: 'patrol' });
      }
    }
    this.stage.update?.(this, dt);
    this.updateSky(dt);
    this.breathe(dt);
    if (p.hp <= 0 && !this.result) this.die();
  }

  movePlayer(dt, input) {
    const p = this.player, f = this.form;
    let mx = input.mx || 0, mz = input.mz || 0;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) { mx /= ml; mz /= ml; }
    p.crouch = !!input.crouch;
    const wantSprint = !!input.sprint && ml > 0.1 && !p.crouch;
    if (p.stamina < 0.05) p.tired = true;
    if (p.stamina > 0.35) p.tired = false;
    p.sprint = wantSprint && !p.tired;
    p.stamina = Math.min(1, Math.max(0, p.stamina + (p.sprint ? -0.32 : 0.22) * dt));

    const inWater = this.waterAt(p.x, p.z);
    let base = f.landSpeed && !inWater ? f.landSpeed : f.speed;
    if (this.stage.speedAt) base *= this.stage.speedAt(this, p.x, p.z);
    if (p.carrying?.heavy) base *= 0.8;
    const sp = base * (p.crouch ? 0.48 : p.sprint ? 1.65 : 1);
    const tx = mx * sp, tz = mz * sp;
    // water has drift and weight; land answers at once
    const floats = f.drift || (f.swim && inWater);
    const k = 1 - Math.exp(-(floats ? 5 : 14) * dt);
    p.vx += (tx - p.vx) * k;
    p.vz += (tz - p.vz) * k;
    // currents carry you
    for (const zn of this.zonesAt(p.x, p.z, p.layer, 'current')) {
      p.x += zn.dir[0] * zn.push * dt;
      p.z += zn.dir[1] * zn.push * dt;
    }
    this.move(p, p.vx * dt, p.vz * dt, this.pr, p.layer);
    // up and down in the water column
    const sky = this.stage.sky;
    if (sky) {
      const rise = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      p.alt = Math.min(sky.max, Math.max(0, p.alt + rise * (sky.climb || 2.2) * dt));
    }
    p.speed = Math.hypot(p.vx, p.vz);
    p.moving = p.speed > 0.4;
    if (ml > 0.1) {
      const want = Math.atan2(-mx, -mz);
      p.yaw += wrap(want - p.yaw) * (1 - Math.exp(-12 * dt));
    }
    if (input.face !== undefined && ml < 0.1) p.yaw += wrap(input.face - p.yaw) * (1 - Math.exp(-14 * dt));
    p.noise = !p.moving ? 0 : p.crouch ? 0.25 : p.sprint ? 1.7 : 1;
    // footsteps / strokes for the sound
    p.stepT = (p.stepT || 0) + p.speed * dt;
    if (p.stepT > (floats ? 2.2 : 1.1)) { p.stepT = 0; this.emit('step', { crouch: p.crouch, sprint: p.sprint, water: inWater }); }
  }

  applyZones(dt) {
    const p = this.player;
    p.hidden = false;
    for (const zn of this.zonesAt(p.x, p.z, p.layer)) {
      if (zn.say && !this.saidZones.has(zn.id)) { this.saidZones.add(zn.id); this.say(zn.who || this.voice, zn.say); }
      if (zn.kind === 'cover' && p.crouch) p.hidden = true;
      if (zn.kind === 'hazard' && !(zn.unless && zn.unless(this))) {
        p.hp -= zn.dps * dt;
        p.hurtT = Math.max(p.hurtT, 0.1);
        if (!this.lastHazard || this.t - this.lastHazard > 1.2) { this.lastHazard = this.t; this.emit('hurt', { hazard: zn.id }); if (zn.warn) this.toast(zn.warn); }
        this.lastHit = zn.cause || 'the poison';
      }
    }
  }

  breathe(dt) {
    const s = this.stage, p = this.player;
    if (!s.breathSecs) return;
    const air = !this.waterAt(p.x, p.z) && !this.flags.lungs;
    const drain = air ? (s.breathDrain ? s.breathDrain(this, p.x, p.z) : 1) : 0;
    if (drain > 0) p.breath = Math.max(0, p.breath - (drain / s.breathSecs) * dt);
    else p.breath = Math.min(1, p.breath + 0.6 * dt);
    if (p.breath <= 0) { p.hp -= 20 * dt; this.lastHit = 'the dry air'; if (!this.gaspT || this.t - this.gaspT > 1.5) { this.gaspT = this.t; this.emit('hurt', { gasp: true }); } }
  }

  // What you would use if you pressed E now.
  updateFocus() {
    const p = this.player, reach = 1.6 + this.pr * 1.6, f = fwd(p.yaw);
    let best = null, bs = Infinity;
    const consider = (o, x, z, extra = 0) => {
      const d = dist(p.x, p.z, x, z) - extra;
      if (d > reach) return;
      const dot = d < 0.01 ? 1 : ((x - p.x) * f.x + (z - p.z) * f.z) / Math.max(0.01, dist(p.x, p.z, x, z));
      if (d > 1.0 && dot < 0.2) return;
      const s = d - dot * 0.8;
      if (s < bs) { bs = s; best = o; }
    };
    for (const th of this.things) {
      if (th.gone || !th.found || th.layer !== p.layer && th.layer !== 'all') continue;
      if (th.kind === 'item') { if (!th.carried) consider({ thing: th, prompt: `Take ${th.name}` }, th.x, th.z, (th.r || 0) + 0.4); }
      else if (th.kind === 'use') {
        const prompt = typeof th.prompt === 'function' ? th.prompt(this, th) : th.prompt;
        if (prompt) consider({ thing: th, prompt, hold: th.hold }, th.x, th.z, th.r || 0);
      }
    }
    for (const c of this.critters) {
      if (!c.alive || c.layer !== p.layer) continue;
      if (c.def.behaviour === 'npc') consider({ critter: c, prompt: `Listen to ${c.def.name}` }, c.x, c.z, c.def.r);
      else if (c.def.embrace && this.stage.onEmbrace) consider({ critter: c, prompt: `Take in the ${c.def.name.toLowerCase()} (without eating it)` }, c.x, c.z, c.def.r);
    }
    if (p.carrying && !best) best = { drop: true, prompt: `Put down ${p.carrying.name}` };
    this.focus = best;
  }

  use() {
    const f = this.focus, p = this.player;
    if (!f || f.hold) return;
    if (f.drop) return this.drop();
    if (f.critter) {
      const c = f.critter;
      if (c.def.behaviour === 'npc') return this.talk(c);
      return this.stage.onEmbrace(this, c);
    }
    const th = f.thing;
    if (th.kind === 'item') {
      if (p.carrying) this.drop();
      th.carried = true;
      p.carrying = th;
      this.emit('take', { id: th.id, item: th.item });
      th.onTake?.(this, th);
      return;
    }
    if (th.kind === 'use') { this.emit('use', { id: th.id }); th.use(this, th); }
  }

  holdUse(dt) {
    const f = this.focus, p = this.player;
    const th = f.thing;
    th.progress = Math.min(th.hold, th.progress + dt);
    p.holdT = th.progress / th.hold;
    if (th.noise) this.makeNoise(p.x, p.z, th.noise, dt);
    if (th.progress >= th.hold) { th.progress = 0; p.holdT = 0; this.emit('use', { id: th.id }); th.use(this, th); }
  }

  drop() {
    const p = this.player, th = p.carrying;
    if (!th) return;
    const f = fwd(p.yaw);
    th.carried = false;
    th.x = p.x + f.x * (this.pr + 0.4);
    th.z = p.z + f.z * (this.pr + 0.4);
    th.layer = p.layer;
    p.carrying = null;
    this.emit('drop', { id: th.id });
  }

  // Take away whatever you hold (it was used up).
  consume() {
    const th = this.player.carrying;
    if (!th) return null;
    th.carried = false; th.gone = true;
    this.player.carrying = null;
    return th;
  }

  talk(c) {
    const lines = this.stage.talk ? this.stage.talk(this, c) : c.def.lines;
    if (!lines?.length) return;
    const line = lines[Math.min(c.talkI, lines.length - 1)];
    c.talkI = (c.talkI + 1) % lines.length;
    c.yaw = yawTo(c.x, c.z, this.player.x, this.player.z);
    this.flags[`heard:${c.id}`] = (this.flags[`heard:${c.id}`] || 0) + 1;
    this.say(c.def.name, line);
  }

  ask(who, text, opts) { this.choice = { who, text, opts }; this.emit('ask', { who, text }); }
  choose(i) {
    const ch = this.choice;
    if (!ch || !ch.opts[i]) return;
    this.choice = null;
    ch.opts[i].fn?.(this);
  }

  sense() {
    if (this.senseCd > 0) return;
    this.senseT = 5;
    this.senseCd = 9;
    const p = this.player;
    for (const th of this.things) {
      if (th.secret && !th.found && dist(p.x, p.z, th.x, th.z) < (th.senseR || 14)) { th.found = true; this.emit('found', { id: th.id }); if (th.foundSay) this.say(this.voice, th.foundSay); }
    }
    this.emit('sense');
    this.stage.onSense?.(this);
  }

  // Bite, strike, jab: whatever this form does with its front end.
  act() {
    const p = this.player;
    if (p.biteT > 0) return;
    p.biteT = BITE_COOLDOWN;
    const weapon = p.carrying?.weapon;
    const reach = (weapon?.reach ?? this.form.reach) + this.pr * 0.5;
    const f = fwd(p.yaw);
    let target = null, bd = Infinity;
    for (const c of this.critters) {
      if (!c.alive || c.def.behaviour === 'npc' || c.layer !== p.layer) continue;
      const d = dist(p.x, p.z, c.x, c.z) - c.def.r;
      if (d > reach) continue;
      const dot = ((c.x - p.x) * f.x + (c.z - p.z) * f.z) / Math.max(0.01, dist(p.x, p.z, c.x, c.z));
      if (dot < 0.35 && d > 0.3) continue;
      if (d < bd) { bd = d; target = c; }
    }
    this.emit('bite', { hit: !!target });
    // food things in front get eaten too
    for (const th of this.things) {
      if (th.kind === 'food' && !th.gone && th.layer === p.layer && dist(p.x, p.z, th.x, th.z) < reach + 0.3) this.eat(th);
    }
    if (!target) return;
    const tough = this.stage.tough?.(this, target);
    if (tough) {
      this.emit('clang', { id: target.id });
      this.toast(tough);
      this.provoke(target);
      return;
    }
    const sneak = target.state !== 'chase' && target.aware < 0.5 && target.def.behaviour !== 'prey';
    const dmg = (weapon?.dmg ?? this.form.bite) * (1 + this.player.growth * 0.5) * (sneak ? 3 : 1);
    target.hp -= dmg;
    target.hitT = 0.3;
    this.emit('hit', { id: target.id, dmg, sneak, ctype: target.type });
    if (sneak && target.def.boss) this.toast('From behind: it never saw you');
    // stagger: a hit interrupts a wind-up
    target.atk = null;
    target.atkCd = Math.max(target.atkCd, 0.5);
    if (target.hp <= 0) this.killCritter(target);
    else this.provoke(target);
  }

  provoke(c) {
    if (c.def.behaviour === 'prey' || c.def.behaviour === 'drifter') return;
    if (c.state !== 'chase') { c.state = 'chase'; c.aware = 1; this.spotted++; this.emit('spotted', { id: c.id, ctype: c.type }); }
    c.lastKnown = { x: this.player.x, z: this.player.z };
    c.lostT = 0;
  }

  killCritter(c) {
    c.alive = false;
    this.kills++;
    this.emit('kill', { id: c.id, ctype: c.type, boss: !!c.def.boss });
    if (c.def.food) this.grow(c.def.food, c.def.name);
    this.stage.onKill?.(this, c);
  }

  eat(th) {
    th.gone = true;
    th.respawnT = th.respawn || 0;
    this.eaten++;
    this.emit('eat', { id: th.id, look: th.look });
    this.grow(th.value || 0.1, th.look);
    this.stage.onEat?.(this, th);
  }

  grow(v, what) {
    const p = this.player, was = p.growth;
    p.growth = Math.min(1, p.growth + v);
    p.hp = Math.min(p.maxHp, p.hp + 8);
    if (was < 1 && p.growth >= 1) { this.emit('grown'); this.stage.onGrown?.(this); }
  }

  updateThings(dt) {
    const p = this.player;
    for (const th of this.things) {
      if (th.kind === 'food') {
        if (th.gone) {
          if (th.respawn) {
            th.respawnT -= dt;
            if (th.respawnT <= 0) {
              const at = this.freeSpot(th.rule || {});
              if (dist(at.x, at.z, p.x, p.z) > 6) { th.x = at.x; th.z = at.z; th.gone = false; }
            }
          }
          continue;
        }
        if (th.drift) {
          th.dx = th.dx ?? this.rand.range(-1, 1);
          th.dz = th.dz ?? this.rand.range(-1, 1);
          th.x += th.dx * 0.25 * dt; th.z += th.dz * 0.25 * dt;
          if (!inBounds(this.stage.bounds, th.x, th.z, 2) || this.solidAt(th.x, th.z, th.layer, 0.4)) { th.dx = -th.dx; th.dz = -th.dz; }
        }
        if (th.layer === p.layer && dist(p.x, p.z, th.x, th.z) < this.pr + 0.35) this.eat(th);
      } else if (th.kind === 'item' && th.carried) {
        th.x = p.x; th.z = p.z; th.layer = p.layer;
        if (th.life !== undefined) {
          th.lifeT = (th.lifeT ?? th.life) - dt;
          if (th.lifeT <= 0) { th.onExpire?.(this, th); }
        }
      } else if (th.kind === 'goal' && !th.gone) {
        if ((th.layer === p.layer || th.layer === 'all') && inShape(th, p.x, p.z, 0)) {
          if (!th.when || th.when(this)) { this.evolve(th.route); return; }
          if (!th.inside && th.deny) this.toast(typeof th.deny === 'function' ? th.deny(this) : th.deny);
          th.inside = true;
        } else th.inside = false;
      }
    }
  }

  makeNoise(x, z, radius, dt = 0) {
    // anything that can hear and is in earshot grows suspicious
    for (const c of this.critters) {
      if (!c.alive || !c.def.hear) continue;
      const d = dist(x, z, c.x, c.z);
      if (d < radius) {
        c.aware = Math.min(1.2, c.aware + (dt ? 0.8 * dt : 0.5) * (1 - d / radius) * 2);
        c.heardAt = { x, z };
        if (c.state === 'sleep' && c.aware >= 1) this.wake(c);
      }
    }
  }

  // ------------------------------------------------------------- critters

  canSee(c) {
    const p = this.player, def = c.def;
    if (!def.sight || c.layer !== p.layer) return false;
    if (c.state === 'sleep') return false;
    const d = dist(c.x, c.z, p.x, p.z);
    let range = def.sight * (this.stage.light ? this.stage.light(this, c) : 1) * (p.crouch ? 0.6 : 1);
    if (p.hidden) range = Math.min(range, 1.3);
    if (d > range) return false;
    if (def.fov < 6.2) {
      const a = Math.abs(wrap(yawTo(c.x, c.z, p.x, p.z) - c.yaw));
      if (a > def.fov / 2 && d > 1.6) return false;
    }
    return this.sightClear(c.x, c.z, p.x, p.z, c.layer);
  }

  canHear(c) {
    const p = this.player;
    if (!c.def.hear || p.noise <= 0 || c.layer !== p.layer) return false;
    return dist(c.x, c.z, p.x, p.z) < c.def.hear * p.noise * (c.state === 'sleep' ? 0.7 : 1);
  }

  wake(c) {
    if (c.state !== 'sleep') return;
    c.state = 'chase';
    c.wakeT = 24;
    c.aware = 1;
    c.lastKnown = c.heardAt || { x: this.player.x, z: this.player.z };
    this.spotted++;
    this.emit('wake', { id: c.id, ctype: c.type });
  }

  updateCritter(c, dt) {
    const p = this.player, def = c.def;
    c.atkCd = Math.max(0, c.atkCd - dt);
    c.stingCd = Math.max(0, c.stingCd - dt);
    c.hitT = Math.max(0, c.hitT - dt);
    if (c.stunT > 0) { c.stunT -= dt; c.speed = 0; return; }
    if (c.frozen) { c.speed = 0; return; }
    const d = dist(c.x, c.z, p.x, p.z);
    const b = def.behaviour;

    if (b === 'npc') { c.speed = 0; if (d < 4) c.yaw += wrap(yawTo(c.x, c.z, p.x, p.z) - c.yaw) * (1 - Math.exp(-3 * dt)); return; }

    if (b === 'drifter') {
      this.wander(c, dt, def.speed, c.spec.roam ?? 5);
      if (c.stingCd <= 0 && c.layer === p.layer && d < def.r + this.pr && !this.dead) {
        c.stingCd = 1.2;
        this.hurt(def.sting, c);
        this.emit('sting', { id: c.id });
      }
      for (const o of this.critters) {
        if (o === c || !o.alive || !o.def.stingable) continue;
        if (dist(c.x, c.z, o.x, o.z) < def.r + o.def.r && (o.stingCd || 0) <= 0) { o.stingCd = 2; this.stage.onSting?.(this, o, c); }
      }
      return;
    }

    if (b === 'prey') {
      const scared = !c.calm && d < (p.crouch ? 2.2 : 5) && c.layer === p.layer;
      if (scared) {
        c.state = 'flee';
        const a = yawTo(p.x, p.z, c.x, c.z);
        this.steer(c, c.x + -Math.sin(a) * 4, c.z + -Math.cos(a) * 4, def.run, dt, true);
      } else {
        c.state = 'patrol';
        this.wander(c, dt, def.speed, c.spec.roam ?? 6);
      }
      return;
    }

    // hunters, rivals and sleepers: perception first
    const sees = !this.dead && this.canSee(c);
    const hears = !this.dead && this.canHear(c);
    const smell = !this.dead && this.stage.smell ? this.stage.smell(this, c) : 0;
    const inTerritory = b !== 'rival' || dist(c.home.x, c.home.z, p.x, p.z) < def.territory;
    if (c.state === 'sleep') {
      if (hears) { c.aware += dt * 1.2; c.heardAt = { x: p.x, z: p.z }; }
      else c.aware = Math.max(0, c.aware - 0.15 * dt);
      if (c.aware >= 1) this.wake(c);
      c.speed = 0;
      return;
    }
    if ((sees || hears || smell > 0) && inTerritory) {
      const close = 1 - Math.min(1, d / (def.sight || 10));
      const rate = sees ? 1.1 + 3.5 * close : 0;
      c.aware = Math.min(1.2, c.aware + (rate + (hears ? 0.9 : 0) + smell) * dt);
      // whatever caught its attention, that is where it will look
      c.heardAt = { x: p.x, z: p.z };
    } else if (c.state !== 'chase') c.aware = Math.max(0, c.aware - 0.3 * dt);

    if (c.state !== 'chase' && c.aware >= 1 && inTerritory) {
      c.state = 'chase';
      this.spotted++;
      this.emit('spotted', { id: c.id, ctype: c.type });
    }
    if (c.state === 'chase') {
      if (sees || (hears && d < 4)) { c.lastKnown = { x: p.x, z: p.z }; c.lostT = 0; }
      else c.lostT += dt;
      const leash = def.leash && dist(c.x, c.z, c.home.x, c.home.z) > def.leash;
      const giveUp = c.lostT > 4 || leash || this.dead || (b === 'rival' && !inTerritory && dist(c.home.x, c.home.z, p.x, p.z) > def.territory * 1.6);
      if (giveUp) {
        c.state = def.behaviour === 'sleeper' ? 'return' : 'search';
        c.searchT = leash || b === 'rival' ? 0 : 3;
        c.aware = 0.6;
        this.emit('lost', { id: c.id });
      } else {
        const target = c.lastKnown || { x: p.x, z: p.z };
        const reachD = def.reach + def.r + this.pr;
        if (d < reachD + 0.2 && sees || d < reachD) c.yaw += wrap(yawTo(c.x, c.z, p.x, p.z) - c.yaw) * (1 - Math.exp(-10 * dt));
        if (!c.atk && d > reachD * 0.8) this.steer(c, target.x, target.z, def.run, dt);
        else c.speed = 0;
        // attack: wind up, then strike if you are still there
        if (!c.atk && c.atkCd <= 0 && d < reachD + 0.1 && !this.dead) { c.atk = { t: 0 }; this.emit('windup', { id: c.id, ctype: c.type }); }
      }
    }
    if (c.atk) {
      c.atk.t += dt;
      if (c.atk.t >= def.windup) {
        const reachD = def.reach + def.r + this.pr;
        if (dist(c.x, c.z, p.x, p.z) < reachD + 0.35 && !this.dead && c.layer === p.layer) this.hurt(def.dmg, c);
        else this.emit('whiff', { id: c.id });
        c.atk = null;
        c.atkCd = def.cooldown;
      }
      return;
    }
    if (c.state === 'search') {
      const at = c.lastKnown || c.home;
      if (dist(c.x, c.z, at.x, at.z) > 1) this.steer(c, at.x, at.z, def.speed * 1.2, dt);
      else { c.speed = 0; c.yaw += dt * 1.4; c.searchT -= dt; }
      if (c.searchT <= 0) { c.state = 'return'; }
    }
    if (c.state === 'return') {
      if (dist(c.x, c.z, c.home.x, c.home.z) > 1) this.steer(c, c.home.x, c.home.z, def.speed * 1.3, dt);
      else { c.state = def.behaviour === 'sleeper' ? 'sleep' : 'patrol'; c.aware = 0; c.lastKnown = null; c.path = null; if (c.state === 'sleep') c.yaw = c.home.yaw; }
    }
    if (c.state === 'patrol') {
      if (c.heardAt && c.aware > 0.2 && c.aware <= 0.5) {
        // something there? stop and stare
        c.speed = 0;
        c.yaw += wrap(yawTo(c.x, c.z, c.heardAt.x, c.heardAt.z) - c.yaw) * (1 - Math.exp(-4 * dt));
        if (c.aware < 0.22) c.heardAt = null;
      } else if (c.heardAt && c.aware > 0.5) {
        // something there: go and look
        this.steer(c, c.heardAt.x, c.heardAt.z, def.speed, dt);
        if (dist(c.x, c.z, c.heardAt.x, c.heardAt.z) < 1.2) c.heardAt = null;
      } else if (c.spec.patrol) {
        const pt = c.spec.patrol[c.pi % c.spec.patrol.length];
        if (dist(c.x, c.z, pt[0], pt[1]) < 0.9) { c.pi++; c.pauseT = pt[2] || 0; }
        if (c.pauseT > 0) { c.pauseT -= dt; c.speed = 0; c.yaw += Math.sin(this.t * 0.7 + c.x) * dt * 0.8; }
        else this.steer(c, pt[0], pt[1], def.speed, dt);
      } else this.wander(c, dt, def.speed, c.spec.roam ?? (b === 'rival' ? def.territory * 0.5 : 6));
    }
  }

  wander(c, dt, speed, roam) {
    c.wanderT -= dt;
    if (!c.wanderTo || c.wanderT <= 0 || dist(c.x, c.z, c.wanderTo.x, c.wanderTo.z) < 0.6) {
      const a = this.rand.range(0, Math.PI * 2), r = this.rand.range(0, roam);
      c.wanderTo = { x: c.home.x + Math.cos(a) * r, z: c.home.z + Math.sin(a) * r };
      c.wanderT = this.rand.range(2.5, 6);
    }
    this.steer(c, c.wanderTo.x, c.wanderTo.z, speed, dt, true);
  }

  // Head for (x, z): straight when the way is clear, along a grid path when not.
  steer(c, x, z, speed, dt, direct = false) {
    const def = c.def;
    let tx = x, tz = z;
    if (!direct && !this.lineFree(c, x, z)) {
      c.pathT -= dt;
      if (!c.path || c.pathT <= 0 || dist(x, z, c.pathGoal?.x ?? 1e9, c.pathGoal?.z ?? 1e9) > 1.5) {
        c.path = this.nav(c.layer, def.r, def.medium).path(c.x, c.z, x, z, 6000);
        c.pathGoal = { x, z };
        c.pathT = 0.7;
      }
      while (c.path?.length > 1 && dist(c.x, c.z, c.path[0].x, c.path[0].z) < 0.6) c.path.shift();
      if (c.path?.length) { tx = c.path[0].x; tz = c.path[0].z; }
    } else c.path = null;
    const dd = dist(c.x, c.z, tx, tz);
    if (dd < 0.05) { c.speed = 0; return; }
    const want = yawTo(c.x, c.z, tx, tz);
    c.yaw += wrap(want - c.yaw) * (1 - Math.exp(-6 * dt));
    const f = fwd(c.yaw);
    const facing = Math.max(0.25, Math.cos(wrap(want - c.yaw)));
    const step = Math.min(dd, speed * facing * dt);
    const ox = c.x, oz = c.z;
    this.move(c, f.x * step, f.z * step, def.r * 0.9, c.layer, { medium: def.medium });
    c.speed = dist(ox, oz, c.x, c.z) / Math.max(dt, 1e-6);
    // a wanderer that walks into a wall picks somewhere else
    if (direct && c.speed < speed * 0.2) c.wanderT = 0;
  }

  lineFree(c, x, z) {
    const n = this.nav(c.layer, c.def.r, c.def.medium);
    return n.lineClear(c.x, c.z, x, z);
  }

  hurt(dmg, c = null) {
    const p = this.player;
    if (p.hurtT > 0 || this.dead || this.result) return;
    p.hp -= dmg;
    p.hurtT = 0.7;
    this.lastHit = c ? c.def.name : 'something';
    if (c) {
      const a = yawTo(c.x, c.z, p.x, p.z), f = fwd(a);
      p.vx += f.x * 6; p.vz += f.z * 6;
    }
    this.emit('hurt', { dmg, id: c?.id, ctype: c?.type });
  }

  // ------------------------------------------------------------- the hunter above

  // Swim too near the surface and something up there sees you. It circles,
  // closing in, then plunges. Be back down in the deep when it strikes, or
  // be taken. Stay low for a while and it gives up.
  get highUp() { return !!this.stage.sky && this.player.alt > this.stage.sky.danger; }

  updateSky(dt) {
    const sky = this.stage.sky, b = this.bird;
    if (!sky) return;
    const p = this.player;
    const high = this.highUp && !this.dead && !this.result;
    b.t += dt;
    if (b.state === 'away') {
      b.exposure = high ? b.exposure + dt : Math.max(0, b.exposure - dt * 0.5);
      if (b.exposure > (sky.notice || 1.5)) {
        b.ang = this.rand.range(0, Math.PI * 2);
        Object.assign(b, { state: 'circling', t: 0, calm: 0, x: p.x + Math.cos(b.ang) * 24, z: p.z + Math.sin(b.ang) * 24 });
        this.spotted++;
        this.emit('birdSpot');
        if (!this.flags.birdSeen) { this.flags.birdSeen = true; this.say('INSTINCT', sky.warn); }
        else this.toast(`A shadow crosses the light: ${sky.name} again. Get down!`);
      }
    } else if (b.state === 'circling') {
      // circles over you, tighter and tighter
      b.ang += dt * 1.3;
      const R = Math.max(3, 12 - b.t * 2.4);
      const k = 1 - Math.exp(-2.5 * dt);
      b.x += (p.x + Math.cos(b.ang) * R - b.x) * k;
      b.z += (p.z + Math.sin(b.ang) * R - b.z) * k;
      b.calm = high ? 0 : b.calm + dt;
      if (b.calm > (sky.giveUp || 3)) { Object.assign(b, { state: 'leaving', t: 0 }); this.toast(`${sky.Name} gives up and wheels away`); }
      else if (b.t > 3.5 && high) {
        // aims where you're going
        Object.assign(b, { state: 'diving', t: 0, sx: b.x, sz: b.z, tx: p.x + p.vx * 0.5, tz: p.z + p.vz * 0.5 });
        this.emit('birdDive');
        this.toast(`${sky.Name} folds its wings. DIVE!`);
      }
    } else if (b.state === 'diving') {
      b.k = Math.min(1, b.t / sky.dive);
      b.x = b.sx + (b.tx - b.sx) * b.k;
      b.z = b.sz + (b.tz - b.sz) * b.k;
      if (b.k >= 1) {
        const hit = this.player.alt > sky.danger - 0.5 && dist(b.x, b.z, p.x, p.z) < sky.reach && !this.dead;
        if (hit) {
          this.hurt(sky.dmg, { id: 'bird', type: 'bird', x: b.x, z: b.z, def: { name: sky.name } });
          this.emit('birdHit');
        } else this.emit('birdMiss');
        Object.assign(b, { state: 'rising', t: 0 });
      }
    } else if (b.state === 'rising') {
      b.k = Math.max(0, 1 - b.t / 1.2);
      if (b.t > 1.2) {
        if (high) Object.assign(b, { state: 'circling', t: 1.8, calm: 0 });
        else Object.assign(b, { state: 'circling', t: 0, calm: 0 });
      }
    } else if (b.state === 'leaving') {
      b.x += Math.cos(b.ang) * 12 * dt; b.z += Math.sin(b.ang) * 12 * dt;
      if (b.t > 4) Object.assign(b, { state: 'away', t: 0, exposure: 0 });
    }
  }

  // ------------------------------------------------------------- dying and evolving

  die() {
    this.dead = true;
    this.deadT = RESPAWN_DELAY;
    this.deaths++;
    const p = this.player;
    if (p.carrying) { const th = p.carrying; th.carried = false; p.carrying = null; th.x = th.ox; th.z = th.oz; th.layer = th.oLayer || 'ground'; th.lifeT = undefined; if (th.returnGone) th.gone = true; }
    this.choice = null;
    this.emit('death', { by: this.lastHit });
  }

  respawn() {
    const s = this.stage, p = this.player, [sx, sz, syaw = 0] = s.start;
    this.dead = false;
    Object.assign(p, { x: sx, z: sz, yaw: syaw, vx: 0, vz: 0, hp: p.maxHp, stamina: 1, breath: 1, layer: s.startLayer || 'ground', hurtT: 1.5, alt: 0 });
    if (this.bird) Object.assign(this.bird, { state: 'away', t: 0, exposure: 0 });
    for (const c of this.critters) {
      if (!c.alive) continue; // what you killed stays dead
      Object.assign(c, { x: c.home.x, z: c.home.z, yaw: c.home.yaw, state: c.def.behaviour === 'sleeper' ? 'sleep' : 'patrol', aware: 0, lastKnown: null, heardAt: null, atk: null, path: null, pi: 0, wakeT: 0 });
      if (c.def.boss) c.hp = Math.min(c.def.hp, c.hp + Math.ceil(c.def.hp / 3)); // it licks its wounds
    }
    s.onRespawn?.(this);
    this.emit('respawn');
  }

  evolve(route) {
    if (this.result) return;
    const r = this.stage.routes[route];
    if (!r) throw new Error(`no route ${route} on ${this.stage.id}`);
    this.result = { route, style: r.style, name: r.name, t: this.t, deaths: this.deaths, kills: this.kills, eaten: this.eaten, spotted: this.spotted };
    this.lineage?.record(this.stage, route, this.result);
    this.emit('evolve', { route });
  }
}
