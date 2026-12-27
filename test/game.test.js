"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = readFileSync(require.resolve("../public/game.js"), "utf8");

// Each flight gets its own game script and clock. Skip painting the canvas.
function launch(level, touch = false) {
  const browser = {
    window: {
      matchMedia: () => ({ matches: touch }),
      addEventListener(name, handler) { this[name] = handler; }
    },
    document: {
      currentScript: { src: "game.js" },
      querySelector: () => level && { value: level },
      querySelectorAll: () => [],
      getElementById: () => ({
        width: 540, height: 720, dataset: {}, style: { setProperty() {} },
        classList: { add() {}, remove() {}, toggle() {} },
        getContext: () => ({ scale() {} }),
        addEventListener() {}, focus() {}
      })
    },
    HTMLAnchorElement: class {},
    HTMLButtonElement: class {},
    HTMLInputElement: class {},
    URLSearchParams,
    performance: { now: () => 0 },
    requestAnimationFrame() {},
    cancelAnimationFrame() {}
  };
  vm.runInNewContext(`${source}
    draw = () => {};
    resetGame();
    Object.assign(globalThis, { game, player, bullets, enemyBullets, enemies, pickups, finalScore, scoreValue });
  `, browser);
  return browser;
}

test("a bomb destroys a scout before it can fire again", () => {
  const flight = launch();
  const scout = flight.spawnEnemy("scout", 95, 220, { fireTimer: 0 });
  flight.useBomb();
  flight.update(1 / 60);
  assert.equal(scout.dead, true);
  assert.equal(flight.game.score, scout.score);
  assert.equal(flight.enemyBullets.length, 0);
});

test("Enter preserves a paused flight", () => {
  const { game, setPaused, window } = launch();
  game.score = 1234;
  setPaused(true);
  window.keydown({ code: "Enter", preventDefault() {} });
  assert.equal(game.score, 1234);
  assert.equal(game.state, "paused");
});

test("the jet starts centered and aces enter from both sides on desktop and touch", () => {
  for (const [touch, width] of [[false, 540], [true, 480]]) {
    const { player, spawnEnemy, updateEnemies } = launch("normal", touch);
    assert.equal(player.x, width / 2);
    const left = spawnEnemy("ace", -30, -50, { vx: 92 });
    const right = spawnEnemy("ace", width + 30, -50, { vx: -92 });
    for (let i = 0; i < 60; i++) updateEnemies(1 / 60);
    assert.ok(left.x > 0 && left.x < width / 2);
    assert.ok(right.x > width / 2 && right.x < width);
  }
});

test("a piercing laser hits each target exactly once at different display rates", () => {
  for (const hz of [30, 60, 120, 144]) {
    const flight = launch();
    const heavy = flight.spawnEnemy("heavy", flight.player.x, 330, { hp: 100 });
    const boss = flight.spawnEnemy("boss", flight.player.x, 92, { hp: 800, radius: 64 });
    flight.updateEnemies = () => {}; // Hold both targets still.
    flight.player.laserTimer = 1;
    flight.firePlayer(0);
    flight.bullets.length = 1;
    const { damage } = flight.bullets[0];
    flight.player.fireTimer = 2;
    for (let i = 1; i <= hz; i++) flight.frame(i * 1000 / hz);
    assert.ok(damage > 0);
    assert.equal(heavy.maxHp - heavy.hp, damage, `heavy at ${hz} Hz`);
    assert.equal(boss.maxHp - boss.hp, damage, `boss at ${hz} Hz`);
  }
});

test("heavies and tanks survive the top edge before they can trade fire", () => {
  for (const type of ["heavy", "tank"]) {
    const flight = launch();
    const enemy = flight.spawnEnemy(type, 240, -1, { fireTimer: 0 });
    flight.addBullet(240, 0, 0, 0, 10, 4, "blue", "laser");
    for (const y of [-1, 32, 63]) {
      enemy.y = y;
      flight.bullets[0].y = y;
      flight.updateEnemies(0);
      flight.collisions();
      assert.equal(flight.nearestEnemy(240, 15, 100), null);
      assert.equal(enemy.hp, enemy.maxHp);
      assert.equal(flight.enemyBullets.length, 0);
    }

    enemy.y = 64;
    flight.updateEnemies(0);
    flight.collisions();
    assert.equal(flight.nearestEnemy(240, 15, 100), enemy);
    assert.equal(enemy.hp, enemy.maxHp - 10);
    assert.ok(flight.enemyBullets.length > 0);
  }
});

test("bosses cannot fire, take damage or attract rockets until they fly into position", () => {
  for (const zone of [1, 2, 3]) {
    const flight = launch();
    flight.game.zone = zone;
    flight.spawnBoss();
    const [boss] = flight.enemies;
    for (let i = 0; i < 360 && boss.y < 0; i++) flight.updateEnemies(1 / 60);
    assert.ok(boss.y >= 0);
    assert.equal(boss.volley, 0);
    assert.equal(flight.nearestEnemy(boss.x, boss.y, 100), null);
    flight.addBullet(boss.x, boss.y, 0, 0, 10, 3, "red", "slug");
    flight.collisions();
    flight.splashDamage(boss.x, boss.y, 70, 26);
    flight.useBomb();
    assert.equal(boss.hp, boss.maxHp);

    for (let i = 0; i < 180; i++) flight.updateEnemies(1 / 60);
    assert.ok(boss.volley > 0);
    assert.equal(flight.nearestEnemy(boss.x, boss.y, 100), boss);
    flight.splashDamage(boss.x, boss.y, 70, 26);
    assert.equal(boss.hp, boss.maxHp - 26);
  }
});

test("defeating a boss drops one pickup and restores a bomb without refilling the shield", () => {
  const { player, pickups, spawnEnemy, killEnemy } = launch();
  player.shield = 10;
  player.bombStock = 0;
  killEnemy(spawnEnemy("boss", 240, 92));
  assert.equal(pickups.length, 1);
  assert.equal(player.bombStock, 1);
  assert.equal(player.shield, 10);
});

test("difficulty scales damage and a hull hit delays shield recharge", () => {
  const [easy, normal, hard] = ["easy", "normal", "hard"].map(level => {
    const flight = launch(level);
    const { player, game } = flight;
    game.spawnTimer = 10;
    const sounds = [];
    flight.playSound = cue => sounds.push(cue);
    player.shield = 1;
    player.invulnerable = 0;
    flight.damagePlayer(14, player.x, player.y);
    assert.deepEqual(sounds, ["hit"]);
    for (let i = 0; i < 60; i++) flight.update(1 / 60);
    assert.equal(player.shield, 0);
    for (let i = 0; i < 240; i++) flight.update(1 / 60);
    assert.ok(player.shield > 0);
    return player.hp;
  });
  assert.ok(easy > normal && normal > hard);
});

test("rocket launch and ordinary hits have cues, and a rocket kill explodes once", () => {
  const flight = launch();
  const sounds = [];
  flight.playSound = cue => sounds.push(cue);
  flight.firePlayer(0);
  assert.ok(sounds.includes("rocket"));
  sounds.length = 0;
  flight.spawnEnemy("scout", 120, 200);
  flight.addBullet(120, 200, 0, 0, 1, 3, "red", "slug");
  flight.collisions();
  flight.addBullet(120, 200, 0, 0, 35, 6, "red", "rocket");
  flight.collisions();
  assert.deepEqual(sounds, ["impact", "boom"]);
});

test("a lethal shot ends scoring before a same-frame ram", () => {
  const flight = launch();
  const { player, game } = flight;
  Object.assign(player, { hp: 1, shield: 0, invulnerable: 0, fireTimer: 1 });
  flight.spawnEnemy("scout", player.x, player.y);
  flight.addEnemyBullet(player.x, player.y, 0, 50, 8, "red");
  flight.update(1 / 60);
  assert.equal(game.state, "gameover");
  assert.equal(game.score, 0);
  assert.equal(flight.finalScore.textContent, flight.scoreValue.textContent);
});
