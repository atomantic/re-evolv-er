// Progress: the stage you have reached in your current line, so the title
// screen can offer Continue. A stage always starts fresh; what carries over
// is the line (see lineage.js).

const KEY = 're-evolver-progress-v1';

export class Progress {
  constructor(storage = null) { this.storage = storage; }
  get() {
    try { const d = JSON.parse(this.storage?.getItem(KEY) || 'null'); return d && Number.isInteger(d.stage) ? d : null; } catch { return null; }
  }
  set(stage) { try { this.storage?.setItem(KEY, JSON.stringify({ stage, at: Date.now() })); } catch { /* ignore */ } }
  clear() { try { this.storage?.setItem(KEY, 'null'); } catch { /* ignore */ } }
}
