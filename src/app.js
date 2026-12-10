"use strict";
const $ = (s) => document.querySelector(s),
  audio = new Soundtrack(),
  art = {},
  keys = new Set(),
  held = new Map();
const state = {
  mode: "title",
  stage: 0,
  game: null,
  panels: [],
  panel: 0,
  after: null,
  saved: null,
};
const storage = {
  read(k) {
    try {
      return JSON.parse(localStorage.getItem("fluff.v1." + k));
    } catch {
      return null;
    }
  },
  write(k, v) {
    try {
      localStorage.setItem("fluff.v1." + k, JSON.stringify(v));
    } catch {}
  },
};
function storeCheckpoint(s) {
  state.saved = s;
  storage.write("checkpoint", s);
}
const saved = storage.read("checkpoint");
if (
  saved &&
  Number.isInteger(saved.stage) &&
  saved.stage >= 0 &&
  saved.stage < 5 &&
  Number.isInteger(saved.wave) &&
  saved.wave >= 0 &&
  saved.wave < 3 &&
  Number.isFinite(saved.score)
)
  state.saved = saved;
audio.on = storage.read("sound") !== false;
const stageView = new PuppetStage($("#canvas"), art);
const clips =
  "bear rat bulldog monkey rabbit clown worker composite bunny cotton patch velvet idle walk punch kick grab throw hurt repair crate chair window washer cage press brother stitches street nursery railway plant uprising dawn button witness tear clothesline offer rescue rat-strike bulldog-strike monkey-strike rabbit-strike clown-strike worker-strike composite-strike bunny-strike cotton-strike patch-strike velvet-strike".split(
    " ",
  );
function screen(which) {
  state.mode = which;
  for (const [id, m] of [
    ["title-screen", "title"],
    ["comic", "story"],
    ["arena", "play"],
  ])
    $("#" + id).hidden = m !== which;
  clearInputs();
}
function clearInputs() {
  if (state.game) state.game.buffered = null;
  held.clear();
  keys.clear();
  document.querySelectorAll(".held").forEach((b) => b.classList.remove("held"));
}
function input(id, action, down) {
  if (down) {
    if (!held.has(id) && state.mode === "play" && FO.actions.includes(action))
      state.game.queueAction(action);
    held.set(id, action);
    keys.add(action);
  } else {
    const former = held.get(id);
    held.delete(id);
    if (![...held.values()].includes(former)) keys.delete(former);
  }
}
function title() {
  screen("title");
  state.game = null;
  $("#start span").textContent = state.saved
    ? "Continue campaign"
    : "Play campaign";
  $("#restart").hidden = !state.saved;
  syncSound();
  $("#start").focus({ preventScroll: true });
  $("#start").blur();
}
function syncSound() {
  $("#title-sound").innerHTML =
    '<span class="speaker" aria-hidden="true">◖))</span> Sound ' +
    (audio.on ? "on" : "off");
  $("#title-sound").setAttribute("aria-pressed", String(audio.on));
}
function toggleSound() {
  audio.unlock();
  audio.on = !audio.on;
  storage.write("sound", audio.on);
  if (audio.master) audio.master.gain.value = audio.on ? 0.29 : 0;
  syncSound();
}
function story(panels, after) {
  screen("story");
  state.panels = panels;
  state.panel = 0;
  state.after = after;
  showPanel();
  $("#next").focus({ preventScroll: true });
}
function showPanel() {
  const [img, title, speaker, line] = state.panels[state.panel];
  $(".still").style.backgroundImage = 'url("' + FO.imagePath(img) + '")';
  $("#scene-title").textContent = title;
  $("#speaker").textContent = speaker;
  $("#line").textContent = line;
  $("#story-stage").textContent =
    (img === "rescue" || (state.stage === 4 && state.panels === FO.outros[4])
      ? "Epilogue"
      : "Stage 0" + (state.stage + 1)) +
    "  /  " +
    (state.panels === FO.outros[4]
      ? "Stuffing for the Damned"
      : FO.stages[state.stage].title);
  $("#panel-count").textContent =
    String(state.panel + 1).padStart(2, "0") +
    " / " +
    String(state.panels.length).padStart(2, "0");
}
function advance() {
  if (state.mode !== "story") return;
  if (++state.panel < state.panels.length) showPanel();
  else state.after();
}
function begin(resume) {
  audio.unlock();
  const s =
    resume && state.saved ? state.saved : { stage: 0, wave: 0, score: 0 };
  state.stage = s.stage;
  if (resume && state.saved) fight(s.stage, s.wave, s.score);
  else intro(0, 0);
}
function intro(i, score) {
  state.stage = i;
  storeCheckpoint({ stage: i, wave: 0, score });
  story(FO.intros[i], () => fight(i, 0, score));
}
function fight(stage, wave, score) {
  state.stage = stage;
  state.game = new Belt(
    stage,
    wave,
    score,
    events,
    Array.isArray(state.saved?.cages) ? state.saved.cages : [],
  );
  screen("play");
  drawHUD();
  stageView.paint(state.game);
}
function events(name, data) {
  if (name === "sound") {
    audio.fx(data);
    return;
  }
  if (name === "checkpoint") {
    storeCheckpoint(data);
    return;
  }
  const g = state.game;
  if (name === "loss") {
    overlay("loss", data);
    return;
  }
  if (name === "brother") {
    story(FO.outros[3], () => {
      g.finished = false;
      g.carry = true;
      g.updateGoal();
      g.message("Keep moving. He is still breathing.", 3);
      screen("play");
    });
    return;
  }
  if (name === "clear") {
    const next = () =>
      state.stage === 4 ? ending(g.score) : intro(state.stage + 1, g.score);
    if (state.stage === 3) next();
    else story(FO.outros[state.stage], next);
  }
}
function ending(score) {
  storeCheckpoint(null);
  const oldBest = Number(storage.read("best.v2")) || 0;
  const best = Math.max(oldBest, score);
  storage.write("best.v2", best);
  state.mode = "ending";
  showModal(
    "Chapter one complete",
    "The streets remain",
    '<p>Bear brought his brother home. Patch followed him into the rain.</p><p class="tiny">Final score &nbsp; ' +
      Math.round(score).toLocaleString() +
      " &nbsp;·&nbsp; " + (score > oldBest && oldBest > 0 ? "New personal best" : "Personal best &nbsp;" + Math.round(best).toLocaleString()) +
      "</p>",
    [
      [
        "Return to title",
        () => {
          dismiss();
          title();
        },
      ],
    ],
  );
}
function drawHUD() {
  const g = state.game,
    p = g.p;
  $("#health-num").textContent = Math.ceil(p.hp) + " / 100";
  $("#hp").style.width = p.hp + "%";
  $("#resources").textContent =
    "THREAD ×" +
    p.thread +
    "  ·  " +
    String(Math.round(g.score)).padStart(6, "0") +
    (p.club ? "  ·  CLUB ×" + p.club : "");
  $("#ally").textContent =
    g.stage === 1 ? "PATCH  " + Math.ceil(g.escort.hp) + "%" : "";
  $("#stage-num").textContent = "Stage 0" + (g.stage + 1) + "  /  05";
  $("#stage-name").textContent = g.data.title;
  $("#objective").textContent = g.goal;
  $("#notice").textContent = g.noticeTime > 0 ? g.notice : "";
  $("#combo").textContent =
    g.comboTime > 0 && g.hits > 1 ? g.hits + " HITS" : "";
  const boss = g.enemies.find((e) => e.max >= 300 && e.hp > 0);
  $("#boss").hidden = !boss;
  if (boss) {
    $("#boss-name").textContent = boss.name;
    $("#boss .bar i").style.width = (boss.hp / boss.max) * 100 + "%";
  }
}
function showModal(kicker, heading, body, actions) {
  const box = $("#modal-content");
  box.innerHTML = "";
  const tag = document.createElement("p");
  tag.className = "tiny";
  tag.textContent = kicker;
  const h = document.createElement("h2");
  h.textContent = heading;
  box.append(tag, h);
  const content = document.createElement("div");
  content.innerHTML = body;
  box.append(content);
  for (let i = 0; i < actions.length; i++) {
    const b = document.createElement("button");
    b.textContent = actions[i][0];
    b.className = i === 0 ? "primary" : "secondary";
    b.onclick = actions[i][1];
    box.append(b);
  }
  const modal = $("#modal");
  modal.setAttribute("aria-label", heading);
  if (!modal.open) modal.showModal();
  box.querySelector("button").focus();
}
function dismiss() {
  if ($("#modal").open) $("#modal").close();
  clearInputs();
}
function overlay(type, reason) {
  clearInputs();
  const g = state.game;
  if (type === "loss") {
    state.mode = "loss";
    showModal(
      "Encounter failed",
      reason,
      "<p>The checkpoint is at the start of this encounter.</p>",
      [
        [
          "Retry encounter",
          () => {
            dismiss();
            const s = state.saved;
            fight(s.stage, s.wave, s.score);
          },
        ],
        [
          "Return to title",
          () => {
            dismiss();
            title();
          },
        ],
      ],
    );
    return;
  }
  if (type === "controls") {
    const prev = state.mode;
    state.mode = "guide";
    const info = [
      ["Move on the belt", "WASD / arrows"],
      ["Punch · chain three hits", "J"],
      ["Kick · make space", "K"],
      ["Grapple / throw / equip", "L"],
      ["Evade · hold a direction", "Space"],
      ["Emergency stitch", "R"],
      ["Pause", "Esc / P"],
    ];
    const body =
      "<dl>" +
      info
        .map(
          ([a, b]) =>
            "<div><dt>" + a + "</dt><dd><kbd>" + b + "</kbd></dd></div>",
        )
        .join("") +
      '</dl><p class="guide-tip">Tap punch in rhythm for the three-hit finish. Evade just before contact to expose a seam for a counter or a heavy grab. Aim a throw into furniture or another toy. Grab a loose bulldog paw and punch to lob it. Stitch in cover; each of the two knots restores up to 20 health.</p>';
    showModal("Field manual", "Controls", body, [
      [
        "Back",
        () => {
          if (prev === "pause") {
            state.mode = "play";
            overlay("pause");
          } else {
            dismiss();
            state.mode = prev;
          }
        },
      ],
    ]);
    return;
  }
  state.mode = "pause";
  showModal(
    "Stage 0" + (g.stage + 1) + "  /  " + g.data.area,
    "Paused",
    "<p>" + g.goal + "</p>",
    [
      [
        "Resume",
        () => {
          dismiss();
          state.mode = "play";
        },
      ],
      ["Controls", () => overlay("controls")],
      [
        "Sound " + (audio.on ? "on" : "off"),
        () => {
          toggleSound();
          overlay("pause");
        },
      ],
      [
        "Return to title",
        () => {
          dismiss();
          title();
        },
      ],
    ],
  );
}
$("#start").onclick = () => begin(!!state.saved);
$("#restart").onclick = () =>
  showModal(
    "Chapter one",
    "Start over?",
    "<p>A new campaign replaces your current encounter checkpoint.</p>",
    [
      ["Keep checkpoint", dismiss],
      [
        "Start new campaign",
        () => {
          dismiss();
          begin(false);
        },
      ],
    ],
  );
$("#guide").onclick = () => overlay("controls");
$("#title-sound").onclick = toggleSound;
$("#next").onclick = advance;
$("#pause").onclick = () => overlay("pause");
$("#modal").addEventListener("cancel", (e) => {
  e.preventDefault();
  if (
    state.mode === "pause" ||
    state.mode === "guide" ||
    state.mode === "title"
  )
    $("#modal-content button").click();
});
window.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if ($("#modal").open) {
    if (e.code === "KeyP" && state.mode === "pause") {
      e.preventDefault();
      $("#modal-content button").click();
    }
    return;
  }
  if (state.mode === "play") {
    const act = FO.keys[e.code];
    if (act) {
      e.preventDefault();
      input(e.code, act, true);
    }
    if (["Escape", "KeyP"].includes(e.code) && !e.repeat) {
      e.preventDefault();
      overlay("pause");
    }
  } else if (state.mode === "story" && ["Enter", "Space"].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) advance();
  } else if (
    state.mode === "title" &&
    e.code === "Enter" &&
    document.activeElement === document.body &&
    !$("#start").disabled
  ) {
    e.preventDefault();
    begin(!!state.saved);
  }
});
window.addEventListener("keyup", (e) => input(e.code, FO.keys[e.code], false));
document.querySelectorAll("[data-act]").forEach((b) => {
  const act = b.dataset.act;
  b.onpointerdown = (e) => {
    if (state.mode !== "play") return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    input("ptr" + e.pointerId, act, true);
    b.classList.add("held");
  };
  const up = (e) => {
    input("ptr" + e.pointerId, act, false);
    b.classList.remove("held");
  };
  b.onpointerup = up;
  b.onpointercancel = up;
  b.onlostpointercapture = up;
});
function suspend() {
  clearInputs();
  if (state.mode === "play") overlay("pause");
}
window.addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) suspend();
});
let last = 0,
  lag = 0,
  hudTick = 0;
function frame(time) {
  const elapsed = Math.min(0.09, (time - last) / 1000);
  last = time;
  if (state.mode === "play") {
    lag += elapsed;
    while (lag >= 1 / 60 && state.mode === "play") {
      state.game.step(1 / 60, keys);
      lag -= 1 / 60;
    }
    if (state.mode === "play") {
      stageView.paint(state.game);
      audio.play(state.stage, state.game);
      hudTick += elapsed;
      if (hudTick > 0.06) {
        hudTick = 0;
        drawHUD();
      }
    }
  } else lag = 0;
  requestAnimationFrame(frame);
}
syncSound();
Promise.all(
  clips.map(
    (k) =>
      new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => {
          art[k] = im;
          resolve();
        };
        im.onerror = () => reject(k);
        im.src = FO.imagePath(k);
      }),
  ),
)
  .then(() => {
    title();
    $("#start").disabled = false;
    requestAnimationFrame(frame);
  })
  .catch((k) => {
    $("#start span").textContent = "Missing art: " + k;
  });
