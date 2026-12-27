"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const source = readFileSync(require.resolve("../public/game.js"), "utf8");

// Each flight gets its own game script and clock. Skip painting the canvas.
function launch() {
  const browser = {
    window: { addEventListener(name, handler) { this[name] = handler; } },
    document: {
      currentScript: { src: "game.js" },
      getElementById: () => ({
        width: 480, height: 720, dataset: {}, style: {},
        classList: { add() {}, remove() {}, toggle() {} },
        getContext: () => ({ scale() {} }),
        addEventListener() {}, focus() {}
      })
    },
    HTMLAnchorElement: class {},
    HTMLButtonElement: class {},
    URLSearchParams,
    performance: { now: () => 0 },
    requestAnimationFrame() {},
    cancelAnimationFrame() {}
  };
  vm.runInNewContext(`${source}
    draw = () => {};
    resetGame();
    Object.assign(globalThis, { game, player, bullets, enemyBullets, finalScore, scoreValue });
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

test("aces enter the battlefield from both sides", () => {
  const { spawnEnemy, updateEnemies } = launch();
  const left = spawnEnemy("ace", -30, -50, { vx: 92 });
  const right = spawnEnemy("ace", 510, -50, { vx: -92 });
  for (let i = 0; i < 60; i++) updateEnemies(1 / 60);
  assert.ok(left.x > 0 && left.x < 240);
  assert.ok(right.x > 240 && right.x < 480);
});

test("one laser bolt deals the same damage at different display rates", () => {
  const damage = [30, 60, 120, 144].map(hz => {
    const flight = launch();
    const boss = flight.spawnEnemy("boss", 240, 92, { hp: 800, radius: 64 });
    flight.updateEnemies = () => {}; // Hold the target still.
    flight.player.laserTimer = 1;
    flight.firePlayer(0);
    flight.bullets.length = 1;
    flight.player.fireTimer = 2;
    for (let i = 1; i <= hz; i++) flight.frame(i * 1000 / hz);
    return boss.maxHp - boss.hp;
  });
  assert.ok(damage[0] > 0);
  assert.deepEqual(damage, damage.map(() => damage[0]));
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
