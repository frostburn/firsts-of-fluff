"use strict";
class PuppetStage {
  constructor(canvas, art) {
    this.canvas = canvas;
    this.c = canvas.getContext("2d");
    this.art = art;
  }
  paint(g) {
    const c = this.c,
      canvas = this.canvas,
      rect = canvas.getBoundingClientRect();
    const width = Math.max(
      575,
      Math.min(1650, (720 * rect.width) / Math.max(1, rect.height)),
    );
    const dpr = Math.min(1.75, window.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr),
      h = Math.round(rect.height * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    c.setTransform(w / width, 0, 0, h / 720, 0, 0);
    c.clearRect(0, 0, width, 720);
    const cam = FO.clamp(g.camera - width * 0.35, 0, 2220 - width);
    c.save();
    if (
      g.shake > 0 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      c.translate(
        Math.sin(g.time * 124) * g.shake,
        Math.cos(g.time * 143) * g.shake * 0.46,
      );
    const bg = this.art[g.revolt || g.uprising ? "uprising" : g.data.bg],
      split = Math.round(
        bg.height *
          [0.733, 0.683, 0.645, 0.704, 0.67][
            g.revolt || g.uprising ? 4 : g.stage === 4 ? 3 : g.stage
          ],
      );
    c.drawImage(bg, 0, 0, bg.width, split, -cam * 0.65 - 2, -2, 2224, 491);
    c.drawImage(
      bg,
      0,
      split,
      bg.width,
      bg.height - split,
      -cam * 0.65 - 2,
      488,
      2224,
      235,
    );
    const tint = c.createLinearGradient(0, 0, 0, 720);
    tint.addColorStop(0, "rgba(9,11,11,.2)");
    tint.addColorStop(0.55, "rgba(9,11,11,0)");
    tint.addColorStop(1, "rgba(6,10,10,.34)");
    c.fillStyle = tint;
    c.fillRect(0, 0, width, 720);
    c.translate(-cam, 0);
    if (g.stage >= 3) for (const x of [1000, 1710]) this.zone(g, x, 552);
    if (g.revolt || g.uprising) {
      for (let i = 0; i < 5; i++)
        this.figure(
          ["velvet-strike", "rat", "clown", "patch", "rabbit"][i],
          1490 + i * 125 + Math.min(115, g.time * 2.5),
          492 + Math.sin(g.time * 4 + i) * 3,
          95 + (i % 2) * 18,
          i % 2 ? 1 : -1,
        );
    }
    for (const ring of g.hoops) {
      c.strokeStyle = "rgba(245,204,148," + (1 - ring.t / 0.75) + ")";
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(ring.x, ring.y, ring.t * 300, ring.t * 143, 0, 0, Math.PI * 2);
      c.stroke();
    }
    const layer = [];
    if (g.stage === 3 && !g.carry) {
      c.strokeStyle = "#4b4539";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(1630, 400);
      c.lineTo(1840, 420);
      c.lineTo(1980, 407);
      c.stroke();
      layer.push([502, () => this.figure("brother", 1830, 508, 97, 1)]);
    }
    for (const o of g.props) {
      if (o.type === "press") {
        layer.push([o.y - 5, () => this.press(o, g)]);
        continue;
      }
      if (o.hp <= 0) {
        if (o.escape > 0)
          layer.push([
            o.y,
            () =>
              this.figure(
                "bear",
                o.x - (1.2 - o.escape) * 184,
                o.y - 18,
                90,
                -1,
              ),
          ]);
        continue;
      }
      layer.push([
        o.y,
        () => {
          const size = {
            window: 200,
            cage: 153,
            chair: 112,
            press: 219,
            washer: 131,
            crate: 76,
          }[o.type];
          const occludes = [g.p, ...g.enemies].some(f => f.hp > 0 &&
            f.y <= o.y && o.y - f.y < size * 0.75 && Math.abs(f.x - o.x) < size * 0.57);
          const opacity = occludes ? Math.max(0.19, 0.85 - size / 235) : 1;
          this.figure(
            o.type,
            o.x + (o.flash ? Math.sin(o.flash * 80) * 3 : 0),
            o.y,
            size,
            1, 0, 1, 0, opacity,
          );
          if (o.type === "washer" && g.time % 4.5 > 2.1 && g.time % 4.5 < 3.1)
            this.label("SPIN CYCLE", o.x, o.y - size - 15, "#ed936f");
          if ((!occludes || !g.active) && (o.type === "cage" || (o.type === "press" && g.revolt)))
            this.label(
              o.type === "cage" ? "BREAK LOCK" : "DESTROY",
              o.x,
              o.y - size - 15,
              "#f1cb85",
            );
        },
      ]);
    }
    for (const d of g.drops) layer.push([d.y, () => this.pickup(d, g.time)]);
    for (const paw of g.paws)
      layer.push([paw.y, () => this.paw(paw.x,paw.y-69-30*Math.sin(paw.time*5),paw.dir*paw.time*10)]);
    for (const e of g.enemies) layer.push([e.y, () => this.enemy(e, g)]);
    if (g.stage === 1 || g.stage === 2)
      layer.push([
        g.escort.y,
        () =>
          this.figure(
            g.escort.inv > 1 ? "patch-strike" : "patch",
            g.escort.x,
            g.escort.y,
            104 + Math.sin(g.time * 6) * 1.5,
            g.p.face,
          ),
      ]);
    layer.push([g.p.y, () => this.hero(g)]);
    layer.sort((a, b) => a[0] - b[0]);
    for (const [, draw] of layer) draw();
    const lock=g.rescueLock();
    if (lock) {
      const px=FO.clamp(lock.x,cam+62,cam+width-62);
      const dir = lock.x < g.p.x ? "←" : "→";
      this.label(dir+"  CAGE LOCK",px,lock.y+24,"#f1cb85");
    }
    for (const f of g.fx) {
      c.globalAlpha = Math.min(1, f.life * 2);
      if (f.kind === "limb") {
        const im = this.art[f.key];
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.life * 7);
        c.drawImage(
          im,
          im.width * 0.63,
          im.height * 0.62,
          im.width * 0.28,
          im.height * 0.36,
          -11,
          -13,
          22,
          28,
        );
        c.restore();
        continue;
      }
      c.fillStyle = {
        fluff: "#e9e0ca",
        wood: "#b38b63",
        button: "#c4a26b",
        patch: "#735541",
      }[f.kind];
      c.beginPath();
      c.ellipse(
        f.x,
        f.y,
        f.r * (f.kind === "patch" ? 2 : 1),
        f.r * 0.65,
        f.life * 5,
        0,
        Math.PI * 2,
      );
      c.fill();
      if (f.kind === "button") {
        c.fillStyle = "#534338";
        c.fillRect(f.x - 1, f.y - 1, 2, 2);
      }
    }
    c.globalAlpha = 1;
    c.restore();
    if (g.stage === 0 || g.stage === 2 || g.revolt || g.uprising) {
      c.strokeStyle =
        g.revolt || g.uprising
          ? "rgba(253,194,108,.5)"
          : "rgba(184,200,209,.27)";
      c.lineWidth = 1;
      c.beginPath();
      for (let i = 0; i < 45; i++) {
        const x =
            (((i * 193 + g.time * (g.revolt ? -13 : 50)) % width) + width) %
            width,
          y = (i * 67 + g.time * (g.revolt ? 44 : 408)) % 720;
        c.moveTo(x, y);
        c.lineTo(x - 2, y + (g.revolt ? 3 : 12));
      }
      c.stroke();
    }
  }
  label(text, x, y, color) {
    const c = this.c;
    c.save();
    c.font = "bold 12px monospace";
    c.textAlign = "center";
    const w = c.measureText(text).width + 14;
    c.fillStyle = "#141815dc";
    c.fillRect(x - w / 2, y - 13, w, 19);
    c.fillStyle = color;
    c.fillText(text, x, y + 1);
    c.restore();
  }
  shadow(x, y, h) {
    const c = this.c;
    c.fillStyle = "rgba(8,8,7,.38)";
    c.beginPath();
    c.ellipse(x, y - 2, h * 0.31, h * 0.052, 0, 0, Math.PI * 2);
    c.fill();
  }
  figure(key, x, y, h, face, lean = 0, stretch = 1, lift = 0, alpha = 1, pivot = 0) {
    const c = this.c,
      im = key === "unsewn" ? this.unsewn() : this.art[key];
    this.shadow(x, y, h);
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y - lift);
    c.scale(face * stretch, 1 / stretch);
    c.translate(0, -h * pivot);
    c.rotate(lean);
    c.translate(0, h * pivot);
    const w = (h * im.width) / im.height;
    c.drawImage(im, -w / 2, -h, w, h);
    c.restore();
  }
  press(o, g) {
    const im=this.art.press, c=this.c, h=219, w=h*im.width/im.height;
    const broken=o.hp<=0;
    const fold=broken ? 1 - (o.collapse || 0)/0.8 : Math.max(0,1-o.hp/120)*0.14;
    const settle=fold*fold*(3-2*fold);
    this.shadow(o.x,o.y,h);
    c.save(); c.translate(o.x,o.y);
    // Keep the iron base planted while the upper casting comes off its mounts.
    c.drawImage(im,0,im.height*.71,im.width,im.height*.29,-w/2,-h*.29,w,h*.29);
    c.translate(-settle*26,-h*.29 + settle*25);
    c.rotate(-settle*0.68 + (o.flash || 0)*Math.sin(g.time*73)*0.14);
    c.drawImage(im,0,0,im.width,im.height*.71,-w/2,-h*.71,w,h*.71);
    c.restore();
    if (g.revolt && !broken) {
      this.label("EXTRACTION PRESS",o.x,o.y-h-15,"#f1cb85");
      c.fillStyle="#2a2520"; c.fillRect(o.x-31,o.y-h-8,62,4);
      c.fillStyle="#d6ac72"; c.fillRect(o.x-31,o.y-h-8,62*o.hp/120,4);
    }
  }
  pawShape(c) {
    // Seam coordinates in the original 309 × 358 bulldog cel.
    c.beginPath(); c.moveTo(249,163); c.lineTo(259,146); c.lineTo(298,143);
    c.lineTo(312,169); c.lineTo(311,212); c.lineTo(290,224);
    c.quadraticCurveTo(261,228,249,203); c.quadraticCurveTo(239,184,249,163); c.closePath();
  }
  unsewn() {
    if (this.dogCel) return this.dogCel;
    const c = document.createElement("canvas");
    const im = this.art.bulldog; c.width=im.width; c.height=im.height;
    const ctx = c.getContext("2d"); ctx.drawImage(im,0,0);
    ctx.globalCompositeOperation="destination-out"; this.pawShape(ctx); ctx.fill();
    ctx.globalCompositeOperation="source-over"; ctx.fillStyle="#d9cdb4";
    ctx.beginPath(); ctx.ellipse(251,187,8,17,-0.13,0,Math.PI*2); ctx.fill();
    this.dogCel=c;
    return c;
  }
  paw(x,y,angle=0) {
    const c=this.c;
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(0.55,0.55); c.translate(-276,-185);
    this.pawShape(c); c.clip(); c.drawImage(this.art.bulldog,0,0); c.restore();
  }
  enemy(e, g) {
    let h =
      e.height *
      (0.91 + (e.y - 500) / 850) *
      (1 + (e.type === "cotton" ? e.phase * 0.12 : 0));
    const wind = e.wind > 0,
      dying = e.hp <= 0,
      strike = e.swing > 0 || (e.type === "cotton" && e.phase > 0);
    const lift =
      e.flight > 0 ? Math.sin(Math.PI * (1 - e.flight / 0.58)) * 85 : 0;
    const bounce = e.walk && !wind ? Math.sin(e.step * 10) * 0.012 : 0;
    const tension = wind ? 1 - e.wind / e.maxWind : 0;
    if (wind) {
      if (e.type === "cotton" && e.phase > 0)
        this.label("EVADE THE SHOCKWAVE", e.x, e.y - h - 14, "#ffd9a1");
      const c = this.c;
      const long = ["bunny","monkey","rabbit"].includes(e.type) ? 164 : e.type === "cotton" ? 156 : 108;
      const start = e.x + e.face * 15, end = e.x + e.face * long;
      c.lineCap = "round";
      c.strokeStyle = "#271e1a";
      c.lineWidth = 6;
      c.beginPath(); c.moveTo(start,e.y); c.lineTo(end,e.y); c.stroke();
      c.strokeStyle = "#e8bb87";
      c.lineWidth = 2;
      c.setLineDash([5,5]); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(start,e.y); c.lineTo(start+(end-start)*tension,e.y); c.stroke();
      c.beginPath(); c.moveTo(end-e.face*7,e.y-5); c.lineTo(end,e.y); c.lineTo(end-e.face*7,e.y+5); c.stroke();
    }
    let angle = dying
      ? -(1 - Math.max(0, e.dead) / 0.64) * 1.25
      : wind
        ? -0.06 - tension * 0.21
        : e.stun > 0
          ? -0.15
          : strike
            ? 0.12
            : bounce;
    // A cloth body first buckles across its seam, then stretches away and settles.
    const impact = e.impactAge ?? 1;
    const weight = (e.impactSize || 0) * Math.max(0, 1 - impact / 0.34);
    const buckle = weight * Math.cos(impact * 24);
    if (!dying && weight) angle = weight * (e.impactDir || 1) * e.face * (0.25 + 0.19 * Math.sin(impact * 15));
    const air = e.flight > 0 ? 1 - e.flight / 0.58 : 0;
    const landing = Math.max(0, (e.landing || 0) / 0.24);
    const sling = g.p.sling?.e === e ? g.p.sling.age / 6 : 0;
    if (sling) angle = -sling * 0.6;
    if (air) angle = e.launchDir * e.face * (0.25 + 2.65 * Math.sin(air * Math.PI));
    this.figure(
      e.unsewn ? "unsewn" : e.type + (strike ? "-strike" : ""),
      e.x,
      e.y,
      h,
      e.face,
      angle,
      1 + bounce + (wind ? 0.025 + tension * 0.105 : 0) + buckle * 0.21 + landing * 0.28,
      lift + sling * 26,
      dying && !air ? FO.clamp(e.dead / 0.35, 0, 1) : 1,
      air ? 0.48 : 0,
    );
    if (e.guard > 0 && e.hp > 0) this.label("BRACED",e.x,e.y-h-18,"#e8c8a2");
    if (e.hp > 0 && e.collector && e.huntsPatch && g.escort.hp > 0)
      this.label("AFTER PATCH", e.x, e.y-h-21, "#e5ba85");
    if (e.hp > 0 && e.hp < e.max * 0.68) {
      const c = this.c,
        px = e.x - e.face * h * 0.09,
        py = e.y - h * 0.42 - lift;
      c.strokeStyle = "#513e32";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(px - 9, py + 5);
      c.lineTo(px + 9, py - 5);
      c.stroke();
      for (let i = 0; i < (e.hp < e.max * 0.34 ? 6 : 3); i++) {
        c.fillStyle = i % 2 ? "#c5b7a4" : "#e8dfc9";
        c.beginPath();
        c.ellipse(
          px + Math.sin(i * 12) * 9,
          py + i * 1.6,
          4 + i * 0.48,
          2.4 + i * 0.45,
          i,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
    if (e.hp > 0 && e.hp < e.max && e.max < 300) {
      const c = this.c;
      c.fillStyle = "#201f1be8";
      c.fillRect(e.x - 24, e.y - h - 11, 48, 4);
      c.fillStyle = "#d3a469";
      c.fillRect(e.x - 24, e.y - h - 11, (48 * e.hp) / e.max, 4);
    }
  }
  walkCel(phase) {
    // Deform each trouser leg about its hip. Bake at most twenty poses so the
    // normal paint path remains one sprite blit, including on mobile.
    const count=20, index=Math.floor(phase/(Math.PI*2)*count)%count;
    const key="stride-"+index;
    if (this.art[key]) return key;
    const im=this.art.walk, w=im.width, h=im.height;
    const cel=document.createElement("canvas"); cel.width=w; cel.height=h;
    const c=cel.getContext("2d");
    const a=2*Math.PI*index/count;
    const hips=Math.floor(h*0.60), cut=Math.floor(w*0.48);
    c.drawImage(im,0,0,w,hips,0,0,w,hips);
    for(let side=0;side<2;side++) {
      const x=side ? cut : 0, sw=side ? w-cut : cut;
      const travel=(side ? -1 : 1)*(1-Math.cos(a))*h*0.167;
      const lift=Math.max(0, Math.sin(a)*(side ? 1 : -1))*h*0.052;
      for(let y=hips;y<h;y+=2) {
        const f=(y-hips)/(h-hips), flex=f*f*(3-2*f);
        c.drawImage(im,x,y,sw,Math.min(2,h-y),x+travel*flex,y-lift*flex,sw,2.4);
      }
    }
    this.art[key]=cel;
    return key;
  }
  hero(g) {
    const p = g.p,
      h = 197 * (0.95 + (p.y - 500) / 900);
    let name = p.pose;
    if (g.holding || p.sling || g.carry) name = "grab";
    const stride = p.stride || 0;
    const gait = p.pose === "idle" ? Math.min(1, Math.hypot(p.vx || 0, p.vy || 0) / 230) : 0;
    if ((name === "idle" || g.carry) && gait > 0.36) name = this.walkCel(stride);
    const strike = p.strike;
    let reach = 0, coil = 0;
    if (strike) {
      coil = strike.age < strike.contact ? strike.age / strike.contact : 0;
      reach = strike.age >= strike.contact ? Math.max(0, 1 - (strike.age - strike.contact) / 8) : 0;
      name = reach > 0.12 ? (strike.kick ? "kick" : "punch") : "idle";
    }
    const tuck = p.dash > 0 ? Math.sin(Math.PI * Math.max(0, 1 - p.dash / 0.25)) : 0;
    if (p.dash > 0) name = "idle";
    const bob =
      p.walk && p.pose === "idle"
        ? Math.abs(Math.sin(stride)) * 5 * gait
        : Math.sin(g.time * 3) * 1.25;
    this.figure(
      name,
      p.x,
      p.y,
      h,
      p.face,
      p.dash > 0 ? 0.16 : -coil * (strike?.finisher ? 0.2 : 0.095) + reach * (strike?.finisher ? 0.19 : p.chain === 1 ? -0.07 : 0.09) + gait * (0.035 + 0.026 * Math.cos(stride)),
      1 + gait * Math.cos(2 * stride) * 0.027 + tuck * 0.22 + coil * 0.07 + reach * 0.035,
      bob + tuck * 5,
      p.inv > 0 && p.pose === "hurt" ? 0.75 : 1,
    );
    if (p.stitch) {
      const c = this.c, knot = Math.min(1, p.stitch.time / 0.46);
      c.save(); c.translate(p.x, p.y - h * 0.5); c.scale(p.face, 1);
      const hand = 15 + Math.abs(Math.sin(knot * Math.PI * 2)) * 29;
      c.strokeStyle = "#ebc88f"; c.lineWidth = 2.4; c.beginPath();
      c.moveTo(-2,4); c.quadraticCurveTo(13, 30 * (1-knot), hand, -8);
      c.stroke(); c.restore();
    }
    if (g.carry) {
      // The child's weight hangs from the forearm. Its shadow belongs to Bear.
      const c=this.c, child=this.art.brother, size=h*0.52;
      c.save(); c.translate(p.x+29*p.face, p.y-h*0.49-bob*0.8);
      c.scale(-p.face,1); c.rotate(-0.88+0.045*Math.sin(stride));
      const w=size*child.width/child.height;
      c.drawImage(child,-w/2,-size*0.53,w,size); c.restore();
    }
    if (p.loaner) this.paw(p.x + p.face*44,p.y-h*0.52,p.face*0.25);
    if (p.club > 0) {
      const c = this.c;
      c.save();
      c.translate(p.x + 41 * p.face, p.y - h * 0.5);
      c.rotate(p.face * (p.pose === "punch" ? 1.3 : 0.43));
      c.fillStyle = "#976b48";
      c.fillRect(-5, -63, 9, 66);
      c.restore();
    }
  }
  pickup(d, t) {
    const c = this.c,
      x = d.x,
      y = d.y - 8 + Math.sin(t * 4 + d.x) * 2.5;
    this.shadow(x, d.y, 44);
    const equip = window.matchMedia("(pointer: coarse)").matches ? "GRAB" : "L";
    if (d.type === "paw") {
      const fall = Math.max(0, 1-d.age/0.55);
      this.paw(x, y-12-fall*90, (1-fall)*3.3);
      if (fall === 0) this.label(equip + " · BORROW", x, y-39, "#f2cd84");
    } else if (d.type === "fluff") {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i % 2 ? "#d8cbb5" : "#eae2d4";
        c.beginPath();
        c.ellipse(x + Math.sin(i * 4.4) * 9, y - i, 6, 4, i, 0, Math.PI * 2);
        c.fill();
      }
    } else if (d.type === "club") {
      c.save();
      c.translate(x, y);
      c.rotate(-0.43);
      c.fillStyle = "#b2845c";
      c.fillRect(-22, -4, 45, 9);
      c.restore();
      this.label(equip + " · EQUIP", x, y - 18, "#f2cd84");
    } else {
      c.fillStyle = "#d5b278";
      c.fillRect(x - 9, y - 12, 18, 3);
      c.fillRect(x - 9, y + 3, 18, 3);
      c.fillStyle = "#b75543";
      c.fillRect(x - 6, y - 9, 12, 12);
    }
  }
  zone(g, x, y) {
    const c = this.c, vent = FO.vent, t = g.time % vent.period;
    const warning = t >= vent.warn && t <= vent.close;
    const progress = FO.clamp((t - vent.warn) / (vent.open - vent.warn), 0, 1);
    const w=vent.halfWidth, h=vent.halfDepth;
    c.save(); c.translate(x,y);
    c.fillStyle = "#242623"; c.fillRect(-w,-h,2*w,2*h);
    c.strokeStyle = warning ? "#e6b278" : "#776b59"; c.lineWidth=2;
    c.strokeRect(-w,-h,2*w,2*h);
    for(let i=-5;i<=5;i++) {
      c.strokeStyle = "#4c4940"; c.beginPath(); c.moveTo(i*10-3,-h+6); c.lineTo(i*10+3,h-6); c.stroke();
    }
    if (warning) {
      c.fillStyle="rgba(215,148,74,.24)"; c.fillRect(-w,h-2*h*progress,2*w,2*h*progress);
      c.fillStyle="#f1c48b"; c.fillRect(-w,h-3,2*w*progress,3);
    }
    if (t >= vent.open && t < vent.close+0.12) {
      const age = (t-vent.open)/(vent.close+0.12-vent.open);
      c.globalAlpha=Math.sin(age*Math.PI)*0.68;
      const steam=c.createLinearGradient(0,0,0,-140);
      steam.addColorStop(0,"#dfd1b3"); steam.addColorStop(1,"rgba(230,223,204,0)");
      c.fillStyle=steam;
      for(let i=-1;i<=1;i++) {
        c.beginPath(); c.moveTo(i*32-4,0); c.quadraticCurveTo(i*32-16,-58,i*32-22,-143);
        c.lineTo(i*32+24,-143); c.quadraticCurveTo(i*32+4,-50,i*32+4,0); c.fill();
      }
    }
    c.restore();
  }
}
