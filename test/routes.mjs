#!/usr/bin/env node
// Plays every stage headlessly with the scripted bot: every way to evolve must
// be takeable with real movement, collisions, hunters and hunger.
// Usage: node test/routes.mjs [route|stageId ...] [-v]
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { Bot } from '../src/bot.js';
import { Lineage } from '../src/lineage.js';
import { STAGE_LIST } from '../src/stages/index.js';

const DT = 1 / 30;
const MAX_STEPS = 30 * 60 * 8; // eight minutes of play
const verbose = process.argv.includes('-v');
const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const QUIET = new Set(['step', 'bite', 'windup', 'whiff', 'eat', 'flag']);

export function play(stage, route, { log = verbose } = {}) {
  const store = new Map();
  const lineage = new Lineage({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  const game = new Game({ stage, lineage });
  const bot = new Bot(game, route);
  let steps = 0, logged = 0;
  while (!game.result && steps < MAX_STEPS) {
    game.update(DT, bot.input(DT));
    for (const e of game.events) {
      if (log && !QUIET.has(e.type)) console.log(`  t=${game.t.toFixed(1)} ${e.type}${e.text ? ': ' + e.text.slice(0, 80) : ''}${e.id ? ' ' + e.id : ''}${e.by ? ' by ' + e.by : ''}`);
    }
    game.events.length = 0;
    if (log) while (logged < bot.log.length) console.log(`  t=${game.t.toFixed(1)} [bot] ${bot.log[logged++]}`);
    steps++;
  }
  return { game, bot, lineage };
}

let failed = 0;
for (const stage of STAGE_LIST) {
  for (const route of Object.keys(stage.routes)) {
    if (only.length && !only.includes(route) && !only.includes(stage.id)) continue;
    try {
      const t0 = Date.now();
      const { game, bot, lineage } = play(stage, route);
      const p = game.player;
      assert.ok(game.result, `never evolved (bot at step ${bot.i}/${bot.steps.length}, t=${game.t.toFixed(0)}, deaths ${game.deaths}, growth ${p.growth.toFixed(2)}, at ${p.x.toFixed(1)},${p.z.toFixed(1)} ${p.layer})\n     ${bot.log.slice(-5).join('\n     ')}`);
      assert.equal(game.result.route, route, `evolved the wrong way: ${game.result.route}`);
      assert.ok(lineage.taken(route));
      console.log(`ok   ${stage.n} ${stage.id}: ${route} (${game.t.toFixed(0)}s, ${game.deaths} deaths, spotted ${game.spotted}, ${game.kills} kills; ${Date.now() - t0}ms)`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${stage.n} ${stage.id}: ${route}\n     ${e.message}`);
    }
  }
}
process.exit(failed ? 1 : 0);
