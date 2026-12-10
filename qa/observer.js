// Laboratory clock and seed. The game's own requestAnimationFrame callback,
// input handlers, fixed-step loop, audio, HUD and canvas run in Chromium.
function installClock(seed) {
  let random = seed >>> 0, callbacks = [], frame = 0;
  Math.random = () => {
    random = (1664525 * random + 1013904223) >>> 0;
    return random / 4294967296;
  };
  window.requestAnimationFrame = fn => { callbacks.push(fn); return callbacks.length; };
  window.advanceFrames = count => {
    for (let i = 0; i < count; i++) {
      const current = callbacks;
      callbacks = [];
      const now = ++frame * 1000 / 60;
      for (const fn of current) fn(now);
    }
  };
}

window.installObserver = function installObserver() {
  const events = [];
  const record = (g, type, fields) => events.push({
    stage: g.stage + 1, wave: g.wave + 1, t: +g.time.toFixed(3), type, ...fields,
  });
  const track = (method, observer) => {
    const original = Belt.prototype[method];
    if (!original) return;
    Belt.prototype[method] = function(...args) {
      return observer(this, () => original.apply(this, args), ...args);
    };
  };
  track('updateEnemy', (g, run, e) => {
    const before = e.wind || 0;
    const result = run();
    if (before<=0 && e.wind>0) record(g, 'windup', {foe:e.type, duration:e.wind});
    if (before>0 && e.wind<=0 && e.swing>0) record(g, 'swing', {foe:e.type});
    return result;
  });
  track('sound', (g, run, name) => { if (name==='clear') record(g, name, {score:g.score, techniques:[...(g.techniques || [])], wounds:g.wounds ?? null});
    if (name==='slip') record(g, name, {}); return run(); });
  track('message', (g, run, text) => { if (text==='Seam counter') record(g, 'counter', {}); return run(); });
  track('attack', (g, run, action) => {
    record(g, 'action', {action, x: Math.round(g.p.x), y: Math.round(g.p.y)});
    return run();
  });
  track('toss', (g, run) => { record(g, 'throw', {}); return run(); });
  track('hurt', (g, run, target) => {
    const hp = target.hp;
    const result = run();
    if (target.hp < hp) record(g, 'received', {who: target === g.p ? 'bear' : 'patch', amount: hp - target.hp});
    return result;
  });
  track('damage', (g, run, enemy) => {
    const hp = enemy.hp;
    const result = run();
    if (enemy.hp < hp) record(g, 'landed', {foe: enemy.type, hp: enemy.hp, amount: hp - enemy.hp});
    return result;
  });
  track('breakProp', (g, run, prop) => {
    const hp = prop.hp;
    const result = run();
    if (hp > 0 && prop.hp <= 0) record(g, 'broken', {prop:prop.type});
    return result;
  });
  window.observeCampaign = () => {
    const g = state.game, mode = state.mode;
    if (!g || mode !== 'play') return {mode, score:g?.score ?? null, events:events.splice(0)};
    const {x,y,hp,face,thread,cd} = g.p;
    return {mode, stage:g.stage + 1, wave:g.wave + 1, t:g.time,
      player:{x,y,hp,face,thread,cd}, active:g.active, holding:!!g.holding,
      enemies:g.enemies.filter(e=>e.hp>0).map(e=>({
        x:e.x,y:e.y,type:e.type,hp:e.hp,max:e.max,phase:e.phase,wind:e.wind,
        stunned:e.stun>0.18,air:e.flight>0,cd:e.cd,exposed:e.exposed || 0,
      })), props:g.props.filter(o=>o.hp>0).map(o=>({x:o.x,y:o.y,type:o.type})),
      carry:g.carry, freed:g.freed, revolt:g.revolt, score:g.score, events:events.splice(0)};
  };
}
