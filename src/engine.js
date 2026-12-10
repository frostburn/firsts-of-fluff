"use strict";
class Belt {
  constructor(stage, wave, score, emit, openCages = []) {
    this.stage = stage;
    this.data = FO.stages[stage];
    this.wave = wave;
    this.score = score;
    this.emit = emit;
    this.p = {
      x: [230, 815, 1515][wave],
      y: 579,
      face: 1,
      hp: 100,
      thread: 2,
      cd: 0,
      inv: 1,
      pose: "idle",
      poseTime: 0,
      chain: 0,
      chainTime: 0,
      walk: false,
      club: 0,
    };
    this.escort = { x: this.p.x - 85, y: 567, hp: 100 };
    this.enemies = [];
    this.drops = [];
    this.fx = [];
    this.hoops = [];
    this.paws = [];
    this.props = this.data.props.map(([type, x, y]) => ({
      type,
      x,
      y,
      hp: type === "press" ? 120 : type === "cage" ? 36 : 25,
    }));
    this.time = 0;
    this.shake = 0;
    this.hitstop = 0;
    this.camera = this.p.x;
    this.hits = 0;
    this.comboTime = 0;
    this.freed = 0;
    this.holding = null;
    this.finished = false;
    this.buffered = null;
    this.taught = new Set();
    this.carry = false;
    this.revolt = false;
    this.notice = "";
    this.noticeTime = 0;
    if (stage === 3)
      for (const o of this.props)
        if (o.type === "cage" && openCages.includes(o.x)) {
          o.hp = 0;
          this.freed++;
        }
    if (stage === 4 && wave === 2) this.revolt = true;
    this.spawnWave();
    if (this.stage === 0 && this.wave === 0) this.message("Line up your feet with the racketeer’s.", 3.2);
    this.updateGoal();
  }
  spawn(type, x, y) {
    const [name, hp, speed, power, height] = FO.units[type];
    this.enemies.push({
      type,
      name,
      x: FO.clamp(x, 30, 2160),
      y: FO.clamp(y, 510, 661),
      hp,
      max: hp,
      speed,
      power,
      height,
      face: -1,
      cd: 1 + Math.random() * 0.55,
      wind: 0,
      stun: 0.22,
      slide: 0,
      flight: 0,
      step: Math.random() * 5,
      phase: 0,
      dead: 0,
    });
  }
  spawnWave() {
    this.active = true;
    this.techniques = new Set();
    this.wounds = 0;
    this.data.groups[this.wave].forEach((t, i) => {
      const collector = this.stage === 1 && this.wave === 2 && t === "clown";
      this.spawn(t, collector ? this.escort.x - 64 : this.p.x + 360 + i * 105, collector ? this.escort.y : 556 + i * 30);
      if (collector) {
        this.enemies.at(-1).collector = true;
        this.message("PATCH  /  Bear, behind us!", 2.8);
      }
    });
    if (this.stage === 4 && this.wave === 2) {
      this.revolt = true;
      this.message("VELVET  /  The doors are open. Bring that press down!", 5);
    }
  }
  rescueLock() {
    if (this.stage !== 3 || this.active || this.carry) return null;
    return this.props.filter(o => o.type === "cage" && o.hp > 0 && o.x <= [780,1460,2200][this.wave])
      .sort((a,b) => Math.abs(this.p.x-a.x)-Math.abs(this.p.x-b.x))[0] || null;
  }
  updateGoal() {
    if (this.carry) this.goal = "Carry your brother to the exit →";
    else if (this.stage === 4 && this.revolt)
      this.goal = this.props.some((o) => o.type === "press" && o.hp > 0)
        ? "Destroy the extraction press"
        : this.active
          ? "Clear the extraction floor"
          : "Lead the survivors to the exit →";
    else if (this.rescueLock()) this.goal = "Free the prisoner  ·  " + this.freed + "/2";
    else if (!this.active && this.wave < 2)
      this.goal = "Advance through the district →";
    else if (!this.active && this.stage === 3 && this.freed < 2)
      this.goal = "Break both cage locks · " + this.freed + "/2";
    else if (!this.active && this.stage === 3)
      this.goal = "Find your brother on the clothesline →";
    else if (!this.active) this.goal = "Reach the exit →";
    else this.goal = this.data.mission;
  }
  message(s, t = 2) {
    this.notice = s;
    this.noticeTime = t;
  }
  sound(s) {
    this.emit("sound", s);
  }
  burst(x, y, n = 10, kind = "fluff", dir = 0) {
    for (let i = 0; i < n; i++)
      this.fx.push({
        x,
        y,
        vx: dir * 75 + (Math.random() - 0.5) * 190,
        vy: -40 - Math.random() * 130,
        life: 0.45 + Math.random() * 0.65,
        kind,
        r: 2 + Math.random() * 4,
      });
  }
  drop(x, y, type = "fluff") {
    this.drops.push({ x, y, type, age: 0 });
  }
  pose(name, duration) {
    this.p.pose = name;
    this.p.poseTime = duration;
  }
  queueAction(action) {
    this.buffered = { action, until: this.time + 0.16 };
  }
  attack(a, deliberate = true) {
    const p = this.p;
    if (p.cd > 0 || this.finished || this.carry) return;
    if (a === "repair") {
      if (!p.thread || p.hp >= 100) {
        this.message(!p.thread ? "Out of thread" : "Seams intact", 1);
        p.cd = 0.35;
        return;
      }
      p.thread--;
      p.stitch = { time: 0, healed: 0 };
      p.cd = 0.64;
      this.pose("repair", 0.6);
      this.sound("thread");
      this.message("Hold the seam…", 0.6);
      return;
    }
    if (a === "dodge") {
      const length = Math.hypot(p.inputX, p.inputY) || 1;
      p.dashX = (p.inputX || (p.inputY ? 0 : p.face)) / length;
      p.dashY = (p.inputY || 0) / length;
      p.dashStart = { x: p.x, y: p.y };
      p.inv = 0.25;
      p.dash = 0.25;
      p.cd = 0.55;
      this.pose("walk", 0.3);
      this.sound("swish");
      return;
    }
    if (this.holding) {
      this.toss();
      return;
    }
    if (p.loaner && (a === "punch" || a === "grab")) {
      p.loaner = false;
      this.paws.push({ x: p.x + 42*p.face, y: p.y, dir:p.face, time:0 });
      p.cd = 0.36;
      this.pose("throw", 0.32);
      this.sound("swish");
      return;
    }
    let nearby = this.enemies
      .filter((e) => e.hp > 0 && Math.abs(e.y - p.y) < 52)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    if (!p.inputX && nearby[0] && Math.abs(nearby[0].x - p.x) < 64)
      p.face = Math.sign(nearby[0].x - p.x) || p.face;
    const forward = (e, range) =>
      Math.abs(e.y - p.y) < 55 &&
      (e.x - p.x) * p.face >= -18 &&
      (e.x - p.x) * p.face < range;
    if (a === "grab") {
      const paw = this.drops.find(d => d.type === "paw" && Math.abs(d.x - p.x) < 92 && Math.abs(d.y - p.y) < 50);
      if (paw) {
        this.drops.splice(this.drops.indexOf(paw),1);
        p.loaner = true;
        p.cd = 0.19;
        this.pose("grab",0.17);
        this.message("Borrowed fist  ·  punch to lob");
        this.sound("grab");
        return;
      }
      const tool = this.drops.find(
        (d) =>
          d.type === "club" &&
          Math.abs(d.x - p.x) < 95 &&
          Math.abs(d.y - p.y) < 52,
      );
      if (tool) {
        p.club = 4;
        this.drops.splice(this.drops.indexOf(tool), 1);
        this.message("Chair leg  ·  4 swings");
        p.cd = 0.25;
        return;
      }
      this.pose("grab", 0.28);
      p.cd = 0.3;
      const e = nearby.find((e) => forward(e, 105));
      if (e && (!e.guard || e.exposed) && (e.max < 90 || e.hp < e.max * 0.57 || e.stun > 0.16 || e.exposed > 0)) {
        this.holding = e;
        e.wind = 0;
        this.grabTime = 1.6;
        this.message("Aim at a chair or a toy. Attack to throw.", 1.6);
        this.sound("grab");
      } else if (e) this.message("Too heavy  ·  stagger or weaken first", 1.2);
      return;
    }
    const kick = a === "kick",
      club = p.club > 0 && !kick;
    // Held input remains a convenient jab. A fresh press confirms a combination.
    p.chain = !kick && deliberate && p.lastLanded && p.chainTime > 0 ? (p.chain + 1) % 3 : 0;
    p.lastLanded = false;
    p.chainTime = 0.65;
    const finisher = !kick && p.chain === 2,
      damage = club ? 32 : kick ? 25 : finisher ? 34 : p.chain === 1 ? 20 : 15;
    const reach = club ? 161 : kick ? 143 : 123;
    p.cd = kick ? 0.45 : finisher ? 0.37 : 0.25;
    this.pose(kick ? "kick" : "punch", p.cd * 0.86);
    if (club) p.club--;
    p.strike = { kick, club, finisher, damage, reach, face: p.face, age: 0,
      contact: kick ? 6 : finisher ? 5 : 3, total: p.cd, landed: false };
  }
  strikeContact(s) {
    const p = this.p;
    const { kick, club, finisher, damage, reach, face } = s;
    const forward = (o) => Math.abs(o.y - p.y) < 52 &&
      (o.x - p.x) * face >= -18 && (o.x - p.x) * face < reach;
    const nearby = this.enemies.filter(e => e.hp > 0 && forward(e,reach+12))
      .sort((a,b) => Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
    p.x = FO.clamp(p.x + face * (kick ? 8 : 11), 28, this.limit());
    let hit = false;
    for (const e of nearby)
      if (forward(e, reach)) {
        const padded = ["bulldog","composite"].includes(e.type) && !e.unsewn;
        if (padded && e.guard > 0 && !kick && !club && !finisher && !e.exposed) {
          this.sound("pad");
          this.message("Padded guard  ·  kick the seam", 0.85);
          hit = true;
          break;
        }
        const brokeGuard = e.guard > 0;
        const counter = e.exposed > 0 || brokeGuard;
        e.guard = 0;
        this.damage(e, damage + (counter ? 12 : 0), face, kick || club || finisher ? 275 : 78);
        if (counter || finisher || club)
          this.techniques.add(counter ? "counter" : club ? "club" : "combination");
        if (counter) {
          e.exposed = 0;
          this.message(brokeGuard ? "Guard unstitched" : "Seam counter", 0.75);
        }
        if (padded && e.hp > 0 && !kick && !finisher && !club && !counter) {
          e.pressure = (e.pressure || 0) + 1;
          if (e.pressure >= 2) {
            e.pressure = 0;
            e.guard = 0.70;
            e.wind = e.maxWind = 0.62;
            e.stun = 0;
            e.face = -face;
            this.sound("strain");
          }
        } else e.pressure = 0;
        if (kick && !e.wind) e.bump = { age: 0, dir: face };
        hit = true;
        if (!finisher && !club) break;
      }
    for (const o of this.props)
      if (o.hp > 0 && forward(o, reach)) {
        this.breakProp(o, damage);
        hit = true;
      }
    s.landed = hit;
    p.lastLanded = hit && !kick;
    if (this.stage === 0 && this.wave === 0 && hit && !kick && !this.taught.has("chain")) {
      this.taught.add("chain");
      this.message("Tap punch again as Bear draws back.", 2.4);
    }
    if (hit) {
      this.hitstop = (kick || finisher || club ? 4 : 2) / 60;
      this.shake = kick || finisher ? 2 : 0;
      this.sound(club ? "wood" : kick ? "kick" : finisher ? "hook" : "hit");
    } else this.sound("swish");
  }
  toss() {
    const p = this.p,
      e = this.holding;
    this.holding = null;
    p.sling = { e, face: p.face, age: 0, lane: p.inputY || 0 };
    e.stun = 0.3;
    p.cd = 0.54;
    p.inv = 0.3;
    this.pose("throw", 0.46);
    this.sound("grab");
  }
  releaseThrow(s) {
    const p = this.p, e = s.e;
    e.x = p.x + s.face * 40;
    e.y = p.y;
    e.flight = 0.58;
    e.launchDir = s.face;
    e.launchY = s.lane * 145;
    e.wall = false;
    e.struck = new Set();
    this.damage(e, 30, s.face, 690);
    e.slide = s.face * 690;
    e.stun = 0.85;
    p.sling = null;
    this.sound("kick");
    this.message("Throw", 0.55);
  }
  damage(e, amount, dir, force) {
    if (e.hp <= 0) return;
    const old = e.hp;
    e.hp = Math.max(0, e.hp - amount);
    const braced =
      e.wind > 0 && (e.max >= 300 || (e.type === "bulldog" && force < 200));
    if (!braced) e.wind = 0;
    e.flank = null;
    if (e.collector) e.distracted = 2.6;
    e.impactAge = 0;
    e.impactSize = braced ? 0.34 : force > 200 ? 1 : 0.60;
    e.impactDir = dir;
    e.stun = (force > 200 ? 0.43 : 0.24) * (e.max >= 90 ? 0.68 : 1);
    e.slide = dir * force * (e.max >= 90 ? 0.68 : 1);
    if (e.max < 300) e.cd = Math.max(e.cd, 0.4);
    if (braced) {
      e.stun = 0;
      e.slide *= 0.12;
    }
    this.hits = this.comboTime > 0 ? this.hits + 1 : 1;
    this.comboTime = 1.3;
    this.score += Math.min(amount, old) * 3;
    this.burst(e.x, e.y - e.height * 0.58, amount > 20 ? 11 : 5, "fluff", dir);
    if (old > e.max * 0.5 && e.hp <= e.max * 0.5) {
      this.burst(e.x, e.y - e.height * 0.65, 3, "button", dir);
      this.sound("button");
    }
    if (e.type === "bulldog" && !e.unsewn && e.hp <= e.max * 0.32) {
      e.unsewn = true;
      e.power = Math.max(1, e.power - 5);
      this.drop(FO.clamp(e.x - dir * 38, 30, this.limit()), e.y + 3, "paw");
      this.sound("pop");
    }
    if (!e.hp) {
      e.dead = 0.64;
      this.score += e.max * 3;
      this.drop(e.x, e.y);
      this.burst(e.x, e.y - 65, 2, "patch", dir);
      this.sound("squeak");
    }
  }
  breakProp(o, dmg) {
    if (o.type === "press" && !this.revolt) {
      this.message("The press is still shielded");
      return;
    }
    const previous = o.hp;
    o.hp -= dmg;
    o.flash = 0.18;
    this.burst(o.x, o.y - 50, o.type === "press" ? 3 : 7, o.type === "press" ? "button" : "wood");
    this.sound(o.type === "press" ? "metal" : "wood");
    if (o.type === "press" && previous > 60 && o.hp <= 60 && o.hp > 0) this.message("The drive belt is slipping", 1.1);
    if (o.hp <= 0) {
      this.score += 120;
      this.shake = 6;
      if (o.type === "cage") {
        this.freed++;
        this.message("Prisoner freed  ·  " + this.freed + "/2");
        o.escape = 1.2;
      } else if (o.type === "chair") this.drop(o.x, o.y, "club");
      else if (o.type === "crate") {
        this.drop(o.x, o.y, "thread");
        this.drop(o.x + 25, o.y);
      } else if (o.type === "press") {
        this.sound("collapse");
        o.collapse = 0.8;
        this.burst(o.x, o.y - 110, 12, "fluff");
        this.message("Extraction line destroyed");
      }
      this.updateGoal();
    }
  }
  hurt(target, damage, dir) {
    if (target === this.p) {
      if (target.inv > 0) return;
      target.hp = Math.max(0, target.hp - damage);
      target.inv = 0.82;
      target.cd = Math.max(target.cd, 0.21);
      if (target.stitch) this.message("Thread broken", 0.8);
      target.stitch = null;
      target.strike = null;
      this.pose("hurt", 0.23);
      target.x = FO.clamp(target.x + dir * 27, 28, this.limit());
      if (this.holding) {
        this.holding.stun = 0.4;
        this.holding = null;
      }
    } else {
      if (target.inv > 0) return;
      target.hp = Math.max(0, target.hp - damage);
      target.inv = 1.5;
    }
    if (this.active) this.wounds++;
    this.burst(target.x, target.y - 94, 10);
    this.shake = 6;
    this.sound("hurt");
    this.comboTime = 0;
    if (target.hp <= 0) {
      this.finished = true;
      this.emit(
        "loss",
        target === this.p ? "Bear’s seams gave way." : "Patch was taken.",
      );
    }
  }
  limit() {
    return this.active || (this.stage === 3 && this.wave < 2 && this.rescueLock()) ? [800, 1490, 2200][this.wave] : 2200;
  }
  updateEnemy(e, dt) {
    e.guard = Math.max(0, (e.guard || 0) - dt);
    e.step += dt;
    if (e.impactAge !== undefined) e.impactAge += dt;
    e.cd -= dt;
    e.stun -= dt;
    e.swing = Math.max(0, (e.swing || 0) - dt);
    if (this.p.sling?.e === e) {
      const s = this.p.sling;
      e.x = this.p.x + s.face * (74 - 9 * s.age);
      e.y = this.p.y;
      return;
    }
    if (e === this.holding) {
      e.x = this.p.x + this.p.face * 74;
      e.y = this.p.y;
      return;
    }
    if (e.bump) {
      const bump = e.bump;
      bump.age += dt;
      const other = bump.age > 0.045 && this.enemies.find(t => t !== e && t.hp > 0 &&
        (t.x-e.x)*bump.dir > -9 && (t.x-e.x)*bump.dir < 50 && Math.abs(t.y-e.y)<34);
      if (other) {
        this.techniques.add("bowling");
        this.damage(other, 14, bump.dir, 175);
        e.slide *= 0.55;
        this.sound("plop");
      }
      if (other || bump.age > 0.27 || e.flight > 0) e.bump=null;
    }
    if (Math.abs(e.slide) > 5) {
      e.x += e.slide * dt;
      e.slide *= Math.exp(-dt * (e.flight > 0 ? 1.9 : 7));
      if (e.flight > 0) {
        e.y = FO.clamp(e.y + e.launchY * dt, 505, 661);
        for (const o of this.props)
          if (
            o.hp > 0 &&
            !e.struck.has(o) &&
            Math.abs(o.x - e.x) < 76 &&
            Math.abs(o.y - e.y) < 53
          ) {
            e.struck.add(o);
            this.techniques.add("furniture");
            this.breakProp(o, 65);
            const momentum = e.slide;
            this.damage(e, 12, Math.sign(momentum), 180);
            e.slide = momentum * 0.78;
          }
        for (const other of this.enemies)
          if (
            other !== e &&
            other.hp > 0 &&
            !e.struck.has(other) &&
            Math.abs(other.x - e.x) < 67 &&
            Math.abs(other.y - e.y) < 46
          ) {
            e.struck.add(other);
            this.techniques.add("bowling");
            this.damage(other, 28, Math.sign(e.slide), 300);
            this.message("Two birds. One very soft stone.", 1.8);
          }
        if (!e.wall && (e.x < 35 || e.x > this.limit() - 15)) {
          e.wall = true;
          this.damage(e, 19, -Math.sign(e.slide), 135);
          this.shake = 7;
          this.sound("wood");
        }
      }
    }
    if (e.flight > 0 && e.flight <= dt) {
      e.landing = 0.24;
      this.sound("plop");
    } else e.landing = Math.max(0, (e.landing || 0) - dt);
    e.flight = Math.max(0, e.flight - dt);
    e.x = FO.clamp(e.x, 25, this.limit());
    if (e.hp <= 0) {
      e.dead -= dt;
      return;
    }
    e.exposed = Math.max(0, (e.exposed || 0) - dt);
    e.recovery = Math.max(0, (e.recovery || 0) - dt);
    if (e.stun > 0 || e.flight > 0 || e.recovery > 0) return;
    const p = this.p,
      guard = this.escort;
    e.distracted = Math.max(0, (e.distracted || 0) - dt);
    const huntsPatch = (e.collector && !e.distracted) || (!e.collector &&
      this.stage === 1 &&
      ["clown", "worker"].includes(e.type) &&
      Math.abs(e.x - p.x) > 105);
    e.huntsPatch = huntsPatch;
    const t = huntsPatch ? guard : p,
      dx = t.x - e.x,
      dy = t.y - e.y;
    if (e.type === "bunny" && !e.phase && e.hp < e.max * 0.64) {
      e.phase = 1;
      this.spawn("rabbit", p.x + 285, p.y - 36);
      this.message("Bunny whistles for backup", 2);
    }
    if (
      e.type === "cotton" &&
      e.phase < 2 &&
      e.hp < e.max * (e.phase === 0 ? 0.68 : 0.33)
    ) {
      e.phase++;
      this.drop(e.x - 60, e.y);
      this.burst(e.x, e.y - 135, 27);
      this.message(
        e.phase === 1
          ? "Cotton’s lining splits"
          : "Velvet and the rejected toys breach the gates",
        3,
      );
      if (e.phase === 2) this.uprising = true;
    }
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.swing = 0.28;
        if (t === p && p.dash > 0.065 && p.dashStart &&
            Math.abs(p.dashStart.x - e.x) < 169 && Math.abs(p.dashStart.y - e.y) < 44) {
          e.exposed = 0.78;
          p.cd = Math.min(p.cd, Math.max(0, p.dash) + 0.035);
          this.sound("slip");
          this.message("Loose seam  ·  counter or grab", 0.85);
        }
        if (e.type === "cotton" && e.phase > 0) {
          this.shake = 8;
          this.burst(e.x, e.y - 35, 19);
          this.sound("kick");
          this.hoops.push({ x: e.x, y: e.y, t: 0, tagged: false });
        }
        const rush = ["bunny", "rabbit", "monkey"].includes(e.type);
        if (rush)
          e.x = FO.clamp(
            e.x + e.face * Math.min(e.type === "bunny" ? 95 : 58, e.aimDistance),
            25,
            this.limit(),
          );
        if (
          Math.abs(t.x - e.x) < (e.type === "cotton" ? 166 : 120) &&
          Math.abs(t.y - e.y) < 44 &&
          (t.x - e.x) * e.face > -41
        )
          this.hurt(t, e.power + (e.phase || 0) * 2, e.face);
        e.cd =
          e.type === "bunny"
            ? 0.85
            : e.type === "cotton"
              ? 0.95
              : 0.75 + Math.random() * 0.55;
        e.recovery = e.max >= 300 ? 0.36 : 0.16;
        this.sound("swing");
      }
      return;
    }
    e.face = Math.sign(dx) || e.face;
    const reach = ["bunny", "rabbit", "monkey"].includes(e.type)
      ? 146
      : e.type === "cotton"
        ? 134
        : 88;
    if (!e.flank && Math.abs(dx) < reach && Math.abs(dy) < 29 && e.cd <= 0) {
      e.wind =
        e.type === "clown"
          ? 0.85
          : e.type === "bulldog"
            ? 0.68
            : e.type === "bunny"
              ? 0.44
              : 0.51;
      e.aimDistance = Math.max(12, Math.abs(dx) - 48);
      e.maxWind = e.wind;
      this.sound(e.max >= 90 ? "strain" : "windup");
      return;
    }
    // A second fighter circles via the open lane while the first occupies the front.
    const partner = this.enemies.find(other => other !== e && other.hp > 0 &&
      !other.flank && Math.sign(other.x - t.x) === Math.sign(e.x - t.x) &&
      Math.abs(other.x - t.x) + 8 < Math.abs(dx) && Math.abs(other.x - e.x) < 105);
    if (!e.flank && partner && Math.abs(dx) < 230 && !huntsPatch && e.max < 300)
      e.flank = { side: Math.sign(e.x - t.x) || 1, lane: t.y > 580 ? -1 : 1 };
    if (e.flank) {
      const fx = FO.clamp(t.x - e.flank.side * 100, 34, this.limit() - 10);
      const fy = FO.clamp(t.y + e.flank.lane * 64, 508, 658);
      e.y += FO.clamp(fy - e.y, -85 * dt, 85 * dt);
      e.x += FO.clamp(fx - e.x, -e.speed * dt, e.speed * dt);
      e.walk = true;
      if (Math.abs(fx - e.x) < 10 || e.stun > 0) e.flank = null;
      return;
    }
    const moveX = Math.abs(dx) > reach * 0.68 ? Math.sign(dx) : 0;
    e.x += moveX * e.speed * dt;
    e.y +=
      Math.sign(dy) *
      Math.min(Math.abs(dy), dt * (e.type === "monkey" ? 109 : 67));
    if (e.type === "monkey" && Math.abs(dx) > 145)
      e.y += Math.sin(e.step * 6) * 48 * dt;
    if (e.type === "clown" && e.cd > 0.3) e.x -= Math.sin(e.step * 5) * 45 * dt;
    e.y = FO.clamp(e.y, 505, 663);
    e.walk = !!moveX || Math.abs(dy) > 4;
  }
  step(dt, keys) {
    if (this.finished) return;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }
    this.time += dt;
    this.noticeTime -= dt;
    this.shake = Math.max(0, this.shake - dt * 42);
    this.comboTime -= dt;
    const p = this.p,
      esc = this.escort;
    p.cd -= dt;
    p.inv -= dt;
    p.poseTime -= dt;
    p.chainTime -= dt;
    if (p.stitch) {
      const stitch = p.stitch, prev = stitch.time;
      stitch.time += dt;
      for (const knot of [0.18, 0.43]) {
        if (prev < knot && stitch.time >= knot) {
          const gain = Math.min(20, 100 - p.hp);
          p.hp += gain;
          stitch.healed += gain;
          this.sound("knot");
        }
      }
      if (stitch.time >= 0.46) {
        this.message("Seam closed  +" + stitch.healed, 1);
        p.stitch = null;
      }
    }
    esc.inv = (esc.inv || 0) - dt;
    if (p.poseTime <= 0) p.pose = "idle";
    let dx = Number(keys.has("right")) - Number(keys.has("left")),
      dy = Number(keys.has("down")) - Number(keys.has("up"));
    p.walk = !!(dx || dy);
    p.inputX = dx;
    p.inputY = dy;
    if (dx && !(p.dash > 0) && !p.strike) p.face = dx;
    const speed =
      (this.carry ? 165 : this.holding ? 115 : 252) *
      (p.poseTime > 0 && p.pose !== "walk" ? 0.34 : 1);
    // Start on the first input frame, settle through two short foot plants.
    const targetVX = dx * speed * (dy ? 0.78 : 1);
    const targetVY = dy * speed * 0.67;
    p.vx = (p.vx || 0) + (targetVX - (p.vx || 0)) * (dx ? 0.62 : 0.55);
    p.vy = (p.vy || 0) + (targetVY - (p.vy || 0)) * (dy ? 0.62 : 0.55);
    p.stride = (p.stride || 0) + Math.hypot(p.vx, p.vy) * dt / 19;
    if (p.dash > 0) {
      p.dash -= dt;
      const drive = 295 + 520 * Math.max(0, p.dash) / 0.25;
      p.x += p.dashX * drive * dt;
      p.y += p.dashY * drive * 0.67 * dt;
      p.vx = p.vy = 0;
    }
    p.x = FO.clamp(p.x + dt * p.vx, 28, this.limit());
    p.y = FO.clamp(p.y + dt * p.vy, 505, 661);
    if (this.holding) {
      this.grabTime -= dt;
      if (this.grabTime <= 0) this.toss();
    }
    if (this.buffered && this.buffered.until < this.time) this.buffered = null;
    if (p.cd <= 0) {
      const action =
        this.buffered?.action || FO.actions.find((name) => keys.has(name));
      if (action) this.attack(action, Boolean(this.buffered));
      this.buffered = null;
    }
    if (p.sling && ++p.sling.age >= 6) this.releaseThrow(p.sling);
    if (p.strike) {
      const s = p.strike;
      s.age++;
      if (s.age === s.contact) this.strikeContact(s);
      if (s.age / 60 >= s.total) p.strike = null;
    }
    if (this.stage === 1 || this.stage === 2) {
      const cornered = this.enemies.some(e => e.collector && e.hp > 0 && !e.distracted && Math.abs(e.x-esc.x) < 112);
      esc.x += (p.x - 83 - esc.x) * (cornered ? 0 : 1) * Math.min(1, dt * 3);
      esc.y += (p.y - 12 - esc.y) * Math.min(1, dt * 3);
    }
    for (const e of this.enemies) {
      this.updateEnemy(e, dt);
      if (this.finished) return;
    }
    this.enemies = this.enemies.filter(
      (e) => e.hp > 0 || e.dead > 0 || e.flight > 0,
    );
    for (const o of this.props) {
      o.flash = Math.max(0, (o.flash || 0) - dt);
      o.collapse = Math.max(0, (o.collapse || 0) - dt);
      o.escape = Math.max(0, (o.escape || 0) - dt);
    }
    for (const ring of this.hoops) {
      ring.t += dt;
      const radius = ring.t * 300,
        dist = Math.hypot(p.x - ring.x, (p.y - ring.y) * 2.1);
      if (!ring.tagged && Math.abs(dist - radius) < 15) {
        ring.tagged = true;
        this.hurt(p, 9, Math.sign(p.x - ring.x) || 1);
      }
    }
    this.hoops = this.hoops.filter((h) => h.t < 0.75);
    if (this.revolt && !this.finished && this.time > (this.allyAt || 0)) {
      this.allyAt = this.time + 3.1;
      const target = this.enemies.find((e) => e.hp > 0);
      if (target) {
        this.damage(target, 9, 1, 100);
        this.fx.push({
          kind: "button",
          x: target.x - 49,
          y: target.y - 100,
          vx: 180,
          vy: -14,
          life: 0.45,
          r: 6,
        });
      }
    }
    this.paws = this.paws.filter(paw => {
      paw.x += paw.dir * 650 * dt;
      paw.time += dt;
      const target = this.enemies.find(e => e.hp > 0 && Math.abs(e.y - paw.y) < 45 && Math.abs(e.x - paw.x) < 54);
      if (target) {
        this.techniques.add("borrowed fist");
        this.damage(target, 34, paw.dir, 320);
        this.sound("squeak");
        this.message("Special delivery", 0.9);
      }
      return !target && paw.time < 0.64 && paw.x > 20 && paw.x < this.limit();
    });
    this.hazards(dt);
    if (this.finished) return;
    this.drops = this.drops.filter((d) => {
      d.age += dt;
      if (
        d.type === "club" || d.type === "paw" ||
        Math.abs(d.x - p.x) > 61 ||
        Math.abs(d.y - p.y) > 42 ||
        d.age < 0.22
      )
        return true;
      if (d.type === "thread") {
        if (p.thread >= 4) return true;
        p.thread++;
        this.message("Spool collected", 1);
      } else {
        if (p.hp >= 100) return true;
        p.hp = Math.min(100, p.hp + 13);
      }
      this.sound("pickup");
      return false;
    });
    this.fx = this.fx.filter((f) => {
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 250 * dt;
      return f.life > 0;
    });
    this.camera += (p.x - this.camera) * Math.min(1, dt * 4);
    if (this.active && !this.enemies.some((e) => e.hp > 0)) {
      this.active = false;
      const bonus = (this.wounds === 0 ? 250 : 0) + this.techniques.size * 100;
      this.score += bonus;
      const result = this.wounds === 0 ? "Clean work" : "Street clear";
      this.message(result + (bonus ? "  +" + bonus : "") , 1.65);
      this.updateGoal();
      this.sound("clear");
    }
    if (!this.active && this.wave < 2 && !this.rescueLock() && p.x >= [780, 1460][this.wave]) {
      this.wave++;
      this.emit("checkpoint", {
        stage: this.stage,
        wave: this.wave,
        score: this.score,
        cages: this.props
          .filter((o) => o.type === "cage" && o.hp <= 0)
          .map((o) => o.x),
      });
      this.spawnWave();
      this.updateGoal();
    }
    if (
      !this.active &&
      this.wave === 2 &&
      this.stage === 3 &&
      this.freed === 2 &&
      !this.carry &&
      p.x >= 1745
    ) {
      this.finished = true;
      this.emit("brother");
      return;
    }
    if (!this.active && this.wave === 2 && p.x > 2085) {
      if (this.stage === 3 && this.freed < 2) {
        this.message("Patch is waiting at the lock", 1);
        return;
      }
      if (
        this.stage === 4 &&
        this.props.some((o) => o.type === "press" && o.hp > 0)
      ) {
        this.message("Strike the extraction press", 1);
        return;
      }
      this.finished = true;
      this.emit("clear");
    }
  }
  hazards(dt) {
    if (this.stage < 3) return;
    const vent = FO.vent, cycle = this.time % vent.period;
    if (cycle >= vent.warn && cycle - dt < vent.warn && [1000,1710].some(x => Math.abs(this.p.x-x) < 280)) this.sound("valve");
    const washer = this.props.find((o) => o.type === "washer" && o.hp > 0);
    if (
      washer &&
      cycle > 2.65 &&
      cycle < 3.12 &&
      Math.abs(this.p.x - washer.x) < 70 &&
      Math.abs(this.p.y - washer.y) < 36
    )
      this.hurt(this.p, 8, Math.sign(this.p.x - washer.x) || 1);
    for (const x of [1000, 1710]) {
      if (this.stage === 3 && Math.abs(this.p.x - x) < 110 && this.p.y > 610)
        this.p.x -= 32 * dt;
      if (cycle < vent.open || cycle > vent.close) continue;
      if (Math.abs(this.p.x - x) < vent.halfWidth && Math.abs(this.p.y - 552) < vent.halfDepth)
        this.hurt(this.p, 13, -1);
      for (const e of this.enemies)
        if (
          e.hp > 0 &&
          Math.abs(e.x - x) < vent.halfWidth &&
          Math.abs(e.y - 552) < vent.halfDepth &&
          (e.hazardAt || 0) < this.time
        ) {
          this.damage(e, 22, 1, 190);
          e.hazardAt = this.time + 1;
        }
    }
  }
}
