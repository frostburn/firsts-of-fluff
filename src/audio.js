"use strict";
class Soundtrack {
  constructor() {
    this.on = true;
    this.beat = 0;
    this.next = 0;
    this.ctx = null;
  }
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.29;
        this.master.connect(this.ctx.destination);
        this.noise = this.ctx.createBuffer(
          1,
          this.ctx.sampleRate,
          this.ctx.sampleRate,
        );
        const a = this.noise.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch {}
  }
  tone(f, d, v, type = "sine", end = f, delay = 0) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime + delay,
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  hiss(d, v, f) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx,
      s = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime;
    s.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = f;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + d);
  }
  fx(id) {
    if (!this.on || !this.ctx) return;
    if (id === "hit" || id === "hook") {
      this.tone(id === "hook" ? 114 : 162, 0.095, 0.55, "sine", 48);
      this.hiss(0.055, 0.43, 1350);
      if (id === "hook") this.tone(470, 0.095, 0.13, "triangle", 260, 0.055);
    } else if (id === "hurt") {
      this.tone(220,0.22,0.29,"triangle",76);
      this.tone(116,0.19,0.28,"sine",47,0.035);
      this.hiss(0.12,0.35,690);
    } else if (id === "grab") {
      this.hiss(0.095,0.4,2700);
      this.tone(360,0.065,0.17,"triangle",176,0.055);
    } else if (id === "valve") {
      this.hiss(0.33,0.27,2300); this.tone(620,0.2,0.065,"sine",780);
    } else if (id === "pad") {
      this.tone(88,0.12,0.32,"sine",52); this.hiss(0.055,0.13,540);
    } else if (id === "metal") {
      this.tone(195,0.22,0.31,"triangle",146); this.tone(735,0.12,0.12,"sine",590);
    } else if (id === "pop" || id === "plop") {
      const high = id === "pop";
      this.tone(high ? 470 : 132,0.12,0.36,"sine",high ? 160 : 46);
      this.tone(high ? 690 : 300,0.105,0.13,"triangle",190,0.07);
    } else if (["kick", "wood", "collapse"].includes(id)) {
      this.tone(id === "kick" ? 123 : 152, 0.14, 0.67, "sine", 40);
      this.hiss(
        id === "collapse" ? 0.8 : 0.15,
        0.7,
        id === "wood" ? 1600 : 860,
      );
    } else if (id === "thread" || id === "knot") {
      this.hiss(id === "thread" ? 0.24 : 0.07, 0.19, 2100);
      if (id === "knot") this.tone(470, 0.09, 0.15, "triangle", 620);
    } else if (id === "slip") {
      this.tone(470, 0.085, 0.13, "sine", 930);
      this.tone(745, 0.12, 0.09, "triangle", 745, 0.07);
    } else if (id === "windup" || id === "strain") {
      const low = id === "strain";
      this.tone(low ? 125 : 240, low ? 0.24 : 0.15, 0.12, "triangle", low ? 172 : 350);
      this.hiss(0.09, 0.13, 930);
    } else if (id === "button") {
      this.tone(1720,0.045,0.1,"sine",1600);
      this.tone(1320,0.055,0.075,"triangle",1150,0.096);
    } else if (id === "pickup" || id === "repair") {
      this.tone(650, 0.1, 0.13, "triangle", 1150);
      this.tone(1370, 0.12, 0.08, "sine", 1000, 0.065);
    } else if (id === "squeak") this.tone(750, 0.13, 0.14, "sine", 270);
    else if (id === "clear") {
      this.tone(196, 0.26, 0.18, "triangle");
      this.tone(294, 0.3, 0.16, "triangle", 294, 0.15);
    } else this.hiss(0.13, 0.25, 1450);
  }
  play(stage, game) {
    if (!this.on || !this.ctx || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime;
    if (t < this.next) return;
    const scene = game?.carry ? "home" : game?.revolt ? "revolt" : game?.active ? "fight" : "quiet";
    if (scene !== this.scene) {
      this.scene = scene;
      if (scene === "home") this.beat = 0;
    }
    const i = this.beat++ % 32,
      base = [55, 65.41, 49, 58.27][Math.floor(i / 8)];
    this.next = t + (i % 2 ? 0.27 : 0.37);
    // A four-note family phrase returns without drums on the walk home.
    const melody = [293.66, 349.23, 329.63, 220];
    if (scene === "home" || scene === "quiet") {
      this.next = t + 0.35;
      if (i % 8 === 0) this.tone(base,0.82,0.16,"sine");
      if (i % 4 === 1) {
        const f=melody[Math.floor(i/4)%4];
        this.tone(f, scene === "home" ? 0.78 : 0.43, 0.115,"sine");
        this.tone(2*f,0.32,0.025,"triangle",2*f,0.018);
      }
      return;
    }
    if (scene === "revolt" && i % 4 === 1)
      this.tone(melody[Math.floor(i/4)%4]*0.5,0.33,0.13,"triangle");
    else if (stage === 0 && i % 8 === 5)
      this.tone(melody[Math.floor(i/8)]*0.5,0.29,0.09,"sine");
    if (i % 2 === 0)
      this.tone(
        base * [1, 1.5, 1.2, 1.335][(i / 2) % 4],
        0.29,
        0.34,
        "triangle",
        base,
      );
    if (i % 4 === 0) this.tone(70, 0.14, 0.26, "sine", 36);
    if (i % 4 === 2) this.hiss(0.15, 0.26, 1650);
    if (i % 8 === 1 || i % 8 === 6)
      for (const mult of [2.4, 3, 3.55])
        this.tone(base * mult, 0.48, 0.055, "triangle");
    this.hiss(0.045, 0.13, 5400);
    if (stage >= 3 && i % 3 === 0) this.tone(142, 0.12, 0.09, "square", 45);
  }
}
