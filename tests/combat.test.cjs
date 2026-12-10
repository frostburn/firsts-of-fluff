const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const context = vm.createContext({});
for (const file of ["campaign", "engine"]) {
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "../src", file + ".js"), "utf8"),
    context,
  );
}
const Belt = vm.runInContext("Belt", context);
function round(stage = 0, wave = 0, cages = []) {
  const events = [];
  const game = new Belt(
    stage,
    wave,
    0,
    (...event) => events.push(event),
    cages,
  );
  return { game, events };
}
function tick(game, seconds) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++)
    game.step(1 / 60, new Set());
}
test("a grappled rat breaks furniture and collides with another fighter", () => {
  const { game } = round(),
    [rat, other] = game.enemies;
  Object.assign(game.p, { x: 330, y: 578 });
  Object.assign(rat, { x: 397, y: 578, stun: 0 });
  Object.assign(other, { x: 454, y: 578, stun: 1 });
  game.attack("grab");
  assert.equal(game.holding, rat);
  tick(game, 0.32);
  game.attack("kick");
  tick(game, 0.34);
  assert.equal(game.holding, null);
  assert.ok(game.props.find((p) => p.type === "chair").hp <= 0);
  assert.ok(other.hp < other.max);
  const club = game.drops.find((d) => d.type === "club");
  assert.ok(club);
  Object.assign(game.p, { x: club.x, y: club.y, cd: 0 });
  game.attack("grab");
  assert.equal(game.p.club, 4);
});
test("heavy fighters resist a fresh grapple and yield when weakened", () => {
  const { game } = round(0, 1);
  const heavy = game.enemies.find((e) => e.type === "bulldog");
  Object.assign(heavy, { x: game.p.x + 80, y: game.p.y, stun: 0 });
  game.attack("grab");
  assert.equal(game.holding, null);
  heavy.hp = heavy.max * 0.53;
  game.p.cd = 0;
  game.attack("grab");
  assert.equal(game.holding, heavy);
});
test("factory checkpoints restore exactly the cage locks already broken", () => {
  assert.equal(round(3, 2).game.freed, 0);
  const { game } = round(3, 2, [530]);
  assert.equal(game.freed, 1);
  assert.ok(game.props.find((o) => o.x === 1320).hp > 0);
});
test("Cotton's press is shielded until the uprising", () => {
  const { game } = round(4, 1),
    press = game.props.find((o) => o.type === "press");
  game.breakProp(press, 130);
  assert.equal(press.hp, 120);
  game.revolt = true;
  game.breakProp(press, 130);
  assert.ok(press.hp <= 0);
});
test("escorted toys can be lost and the simulation stops at failure", () => {
  const { game, events } = round(1);
  game.hurt(game.escort, 100, -1);
  tick(game, 1);
  assert.equal(game.finished, true);
  assert.ok(events.some((e) => e[0] === "loss"));
  assert.equal(game.time, 0);
});
test("loose filling restores health and a spent spool repairs a seam", () => {
  const { game } = round();
  game.p.hp = 31;
  game.drop(game.p.x, game.p.y);
  tick(game, 0.3);
  assert.equal(game.p.hp, 44);
  game.attack("repair");
  assert.equal(game.p.hp, 44);
  tick(game, 0.48);
  assert.equal(game.p.hp, 84);
  assert.equal(game.p.thread, 1);
});
test("an attack tapped during recovery survives until the next available frame", () => {
  const { game } = round();
  game.p.cd = 0.07;
  game.queueAction("kick");
  tick(game, 0.1);
  assert.equal(game.p.pose, "kick");
  assert.equal(game.buffered, null);
});

test("jab waits for contact and the nearest target screens the back fighter", () => {
  const { game } = round();
  const [front, back] = game.enemies;
  Object.assign(front, { x: 305, y: 579, stun: 1 });
  Object.assign(back, { x: 330, y: 579, stun: 1 });
  game.queueAction("punch");
  tick(game, 1 / 60);
  assert.equal(front.hp, front.max);
  tick(game, 2 / 60);
  assert.equal(front.hp, front.max - 15);
  assert.equal(back.hp, back.max);
});

test("opened bulldog seam leaves one usable paw and reduces its power", () => {
  const { game } = round(0, 1);
  const dog = game.enemies.find(e => e.type === "bulldog");
  const power = dog.power;
  game.damage(dog, 72, 1, 200);
  game.damage(dog, 1, 1, 100);
  const paws = game.drops.filter(d => d.type === "paw");
  assert.equal(paws.length, 1);
  assert.equal(dog.power, power - 5);
  Object.assign(game.p, { x: paws[0].x, y: paws[0].y });
  game.attack("grab");
  assert.ok(game.p.loaner);
  tick(game, 0.21);
  game.attack("punch");
  assert.equal(game.p.loaner, false);
  assert.equal(game.paws.length, 1);
});

test("an interrupted stitch banks only completed knots", () => {
  const { game } = round();
  Object.assign(game.p, { hp: 40, inv: 0 });
  game.attack("repair");
  tick(game, 0.22);
  assert.equal(game.p.hp, 60);
  game.hurt(game.p, 9, -1);
  tick(game, 0.5);
  assert.equal(game.p.hp, 51);
  assert.equal(game.p.thread, 1);
});

test("factory clear waits for the local lock and advances after it opens", () => {
  const { game } = round(3);
  game.enemies = [];
  game.p.x = 780;
  tick(game, 0.1);
  assert.equal(game.wave, 0);
  assert.equal(game.rescueLock().x, 530);
  game.breakProp(game.rescueLock(), 40);
  tick(game, 0.1);
  assert.equal(game.wave, 1);
});
