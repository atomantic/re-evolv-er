// The Lineage: what you have become, across every life. Which way you evolved
// out of each stage (this run and ever), best times, and the temperament your
// choices add up to. Kept in localStorage, or any { getItem, setItem } store.

import { STAGE_LIST } from './stages/index.js';

const KEY = 're-evolver-lineage-v1';

export const ALL_ROUTES = STAGE_LIST.flatMap((s) => Object.entries(s.routes).map(([id, r]) => ({ stage: s.n, stageId: s.id, id, ...r })));
export const TOTAL_ROUTES = ALL_ROUTES.length;

// What a path of styles adds up to. The last word goes to whichever style you
// chose most; ties read as balance.
export function temperament(path) {
  const n = { tooth: 0, shadow: 0, spark: 0 };
  for (const step of path) if (n[step.style] !== undefined) n[step.style]++;
  const total = path.length;
  const order = Object.entries(n).sort((a, b) => b[1] - a[1]);
  const [top, topN] = order[0];
  const second = order[1];
  let title, line;
  if (!total) { title = 'Unwritten'; line = 'Nothing has happened to you yet.'; }
  else if (topN === second[1] && topN === order[2][1]) { title = 'The Balanced'; line = 'Strong when you had to be, quiet when it paid, clever when it counted. You can be anything.'; }
  else if (topN === second[1]) {
    const pair = [top, second[0]].sort().join('+');
    ({ title, line } = {
      'shadow+tooth': { title: 'The Ambusher', line: 'You wait unseen, and then you strike. Patient and dangerous.' },
      'spark+tooth': { title: 'The Engineer', line: 'You solve what you can and break what you can’t.' },
      'shadow+spark': { title: 'The Trickster', line: 'Never where they expect you, and always a step ahead.' },
    }[pair]);
  } else {
    ({ title, line } = {
      tooth: { title: 'The Hunter', line: 'Every stage of your line was won with teeth, then fists, then a spear, then steel. The world learned to step aside for you.' },
      shadow: { title: 'The Survivor', line: 'Your line lived by not being there when the teeth closed. Everything that hunted you is gone, and you are still here.' },
      spark: { title: 'The Thinker', line: 'Your line looked at the world and asked what it wanted. Guests, bubbles, tides and tools: you changed what you could not outrun.' },
    }[top]);
  }
  return { counts: n, title, line };
}

export class Lineage {
  constructor(storage = null) {
    this.storage = storage;
    this.data = this.load();
  }

  blank() { return { routes: {}, path: [], runs: 0, lives: 0, deaths: 0, firstAt: Date.now(), finished: [] }; }

  load() {
    try {
      const raw = this.storage?.getItem(KEY);
      const d = raw ? JSON.parse(raw) : null;
      if (d && typeof d === 'object' && d.routes) return { ...this.blank(), ...d };
    } catch { /* fall through */ }
    return this.blank();
  }

  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.data)); } catch { /* storage full or blocked */ } }

  // Called by the game when you evolve out of a stage.
  record(stage, route, result) {
    const d = this.data, r = stage.routes[route];
    const prev = d.routes[route] || { n: 0, best: null };
    d.routes[route] = { n: prev.n + 1, best: prev.best == null ? result.t : Math.min(prev.best, result.t), stage: stage.n, style: r.style };
    d.deaths += result.deaths;
    // the current run: replace anything from this stage on (you went back and chose again)
    d.path = d.path.filter((p) => p.stage < stage.n);
    d.path.push({ stage: stage.n, route, style: r.style, name: r.name, t: Math.round(result.t) });
    if (stage.n === STAGE_LIST.length && d.path.length === STAGE_LIST.length) {
      d.runs++;
      d.finished.push({ at: Date.now(), path: d.path.map((p) => p.route), title: temperament(d.path).title });
      if (d.finished.length > 20) d.finished.shift();
    }
    this.save();
  }

  // Starting stage 1 afresh begins a new line.
  beginRun() { this.data.path = []; this.data.lives++; this.save(); }

  taken(route) { return this.data.routes[route] || null; }
  get found() { return Object.keys(this.data.routes).length; }
  get temperament() { return temperament(this.data.path); }

  wipe() { this.data = this.blank(); this.save(); }
}
