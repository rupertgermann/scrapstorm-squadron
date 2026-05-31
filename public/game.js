"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const shell = document.getElementById("gameShell");
const startModal = document.getElementById("startModal");
const gameOverModal = document.getElementById("gameOverModal");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const pauseButton = document.getElementById("pauseButton");
const muteButton = document.getElementById("muteButton");
const bombButton = document.getElementById("bombButton");
const scoreValue = document.getElementById("scoreValue");
const hullBar = document.getElementById("hullBar");
const shieldBar = document.getElementById("shieldBar");
const zoneValue = document.getElementById("zoneValue");
const badges = document.getElementById("badges");
const finalScore = document.getElementById("finalScore");
const touchReticle = document.getElementById("touchReticle");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
const TAU = Math.PI * 2;

canvas.width = WIDTH * DPR;
canvas.height = HEIGHT * DPR;
canvas.style.width = "100%";
canvas.style.height = "100%";
ctx.scale(DPR, DPR);
ctx.imageSmoothingEnabled = false;

const keys = new Set();
const pointer = {
  active: false,
  x: WIDTH / 2,
  y: HEIGHT - 120,
  shellX: 0,
  shellY: 0
};

const sprites = {
  player: [
    "......a......",
    ".....aba.....",
    ".....aba.....",
    "....abbba....",
    "...abcccba...",
    "..abcccccba..",
    ".abbcdddcbba.",
    "abbccdddccbba",
    "abbcdddddcbba",
    ".eeccdddccfee",
    "..eecfdfcee..",
    "...eefffce...",
    "....e...e...."
  ],
  drone: [
    "..a..",
    ".aba.",
    "abcba",
    ".cdc.",
    "..d.."
  ],
  scout: [
    "...a...",
    "..aba..",
    ".abeba.",
    "abbcbba",
    ".dbcbd.",
    "..ddd.."
  ],
  heavy: [
    "..aa...aa..",
    ".abbacabba.",
    "abbcccccbba",
    "abccdddccba",
    "bbcdedecdcb",
    ".bcdddddcbb.",
    "..ff...ff.."
  ],
  ace: [
    "....a....",
    "...aba...",
    ".aabbbaa.",
    "abbcdcdbb",
    ".bccdccb.",
    "..bdedb..",
    "...f.f..."
  ],
  tank: [
    "..aaaaaa..",
    ".abbbbbba.",
    "abbcccccba",
    "dddddddddd",
    "efefefefef"
  ],
  power: [
    "..aa..",
    ".abba.",
    "abccba",
    "abccba",
    ".abba.",
    "..aa.."
  ]
};

const palettes = {
  player: {
    a: "#101318",
    b: "#435164",
    c: "#72879a",
    d: "#f0d469",
    e: "#7b2420",
    f: "#ff8f48"
  },
  enemy: {
    a: "#171311",
    b: "#6c3b2b",
    c: "#b65334",
    d: "#deb96b",
    e: "#e5e2be",
    f: "#28251f"
  },
  heavy: {
    a: "#141315",
    b: "#4e5d51",
    c: "#7f8e70",
    d: "#c5b05d",
    e: "#d64a35",
    f: "#1e2024"
  },
  tank: {
    a: "#24211c",
    b: "#596143",
    c: "#a88c50",
    d: "#22211e",
    e: "#9b3e2e",
    f: "#d9c274"
  },
  power: {
    a: "#15120c",
    b: "#f5d46d",
    c: "#58d6c7"
  },
  redPower: {
    a: "#160d0d",
    b: "#ef7347",
    c: "#ffcf64"
  },
  bluePower: {
    a: "#0c1218",
    b: "#66d4ef",
    c: "#8a8cff"
  },
  greenPower: {
    a: "#0d160c",
    b: "#78dc63",
    c: "#fff0a4"
  }
};

const POWERUPS = {
  spread: { code: "SPR", color: "#f2c94c", palette: "redPower" },
  laser: { code: "LSR", color: "#59d6e5", palette: "bluePower" },
  rockets: { code: "RKT", color: "#ff7b50", palette: "redPower" },
  shield: { code: "SHD", color: "#6bdfff", palette: "bluePower" },
  wingmen: { code: "WNG", color: "#a8d16f", palette: "greenPower" },
  bomb: { code: "BMB", color: "#ffce5c", palette: "redPower" },
  repair: { code: "FIX", color: "#70d96a", palette: "greenPower" },
  magnet: { code: "MAG", color: "#cc88ff", palette: "bluePower" },
  score: { code: "X2", color: "#fff0a8", palette: "power" }
};

const rand = (min, max) => min + Math.random() * (max - min);
const chance = value => Math.random() < value;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dist2 = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};

const game = {
  state: "menu",
  time: 0,
  last: 0,
  score: 0,
  distance: 0,
  zone: 1,
  combo: 1,
  comboTimer: 0,
  scroll: 0,
  shake: 0,
  flash: 0,
  spawnTimer: 0,
  bossTimer: 22,
  bossActive: false,
  messageTimer: 0,
  message: "",
  muted: false,
  audio: null,
  master: null
};

const player = {
  x: WIDTH / 2,
  y: HEIGHT - 96,
  radius: 17,
  hp: 100,
  maxHp: 100,
  shield: 0,
  maxShield: 100,
  invulnerable: 0,
  fireTimer: 0,
  rocketTimer: 0,
  weaponLevel: 1,
  spreadTimer: 0,
  laserTimer: 0,
  rocketStock: 0,
  wingmen: 0,
  bombStock: 1,
  magnetTimer: 0,
  scoreTimer: 0,
  afterburner: 0
};

const bullets = [];
const enemyBullets = [];
const enemies = [];
const pickups = [];
const explosions = [];
const particles = [];
const floatText = [];
const wrecks = [];

function resetGame() {
  game.state = "playing";
  game.time = 0;
  game.last = performance.now();
  game.score = 0;
  game.distance = 0;
  game.zone = 1;
  game.combo = 1;
  game.comboTimer = 0;
  game.scroll = 0;
  game.shake = 0;
  game.flash = 0;
  game.spawnTimer = 0.55;
  game.bossTimer = 24;
  game.bossActive = false;
  game.messageTimer = 2.1;
  game.message = "SCRAMBLE";
  player.x = WIDTH / 2;
  player.y = HEIGHT - 96;
  player.hp = player.maxHp;
  player.shield = 35;
  player.invulnerable = 1.6;
  player.fireTimer = 0;
  player.rocketTimer = 0;
  player.weaponLevel = 1;
  player.spreadTimer = 0;
  player.laserTimer = 0;
  player.rocketStock = 4;
  player.wingmen = 0;
  player.bombStock = 1;
  player.magnetTimer = 0;
  player.scoreTimer = 0;
  player.afterburner = 0;
  bullets.length = 0;
  enemyBullets.length = 0;
  enemies.length = 0;
  pickups.length = 0;
  explosions.length = 0;
  particles.length = 0;
  floatText.length = 0;
  wrecks.length = 0;
  startModal.classList.remove("active");
  gameOverModal.classList.remove("active");
  shell.focus();
  playSound("start");
}

function endGame() {
  game.state = "gameover";
  gameOverModal.classList.add("active");
  finalScore.textContent = padScore(game.score);
  game.shake = 1.2;
  game.flash = 0.28;
  burst(player.x, player.y, "#f05b38", 70, 260);
  playSound("playerBoom");
}

function setPaused(force) {
  if (game.state !== "playing" && game.state !== "paused") return;
  if (typeof force === "boolean") {
    game.state = force ? "paused" : "playing";
  } else {
    game.state = game.state === "playing" ? "paused" : "playing";
  }
  pauseButton.textContent = game.state === "paused" ? "GO" : "II";
  if (game.state === "playing") game.last = performance.now();
}

function startAudio() {
  if (game.audio) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  game.audio = new AudioContext();
  game.master = game.audio.createGain();
  game.master.gain.value = 0.22;
  game.master.connect(game.audio.destination);
}

function playSound(type) {
  if (game.muted || !game.audio || !game.master) return;
  const now = game.audio.currentTime;
  const osc = game.audio.createOscillator();
  const gain = game.audio.createGain();
  osc.connect(gain);
  gain.connect(game.master);

  const table = {
    shot: [240, 75, 0.045, "square", 0.04],
    laser: [620, 280, 0.08, "sawtooth", 0.035],
    pickup: [340, 760, 0.12, "triangle", 0.08],
    hit: [150, 45, 0.08, "sawtooth", 0.08],
    boom: [90, 24, 0.18, "sawtooth", 0.13],
    playerBoom: [120, 22, 0.55, "sawtooth", 0.22],
    bomb: [180, 32, 0.45, "square", 0.2],
    start: [220, 520, 0.24, "square", 0.08]
  }[type] || [200, 80, 0.1, "square", 0.05];

  osc.type = table[3];
  osc.frequency.setValueAtTime(table[0], now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, table[1]), now + table[2]);
  gain.gain.setValueAtTime(table[4], now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + table[2]);
  osc.start(now);
  osc.stop(now + table[2] + 0.02);
}

function addScore(value, x, y) {
  const multiplier = player.scoreTimer > 0 ? 2 : 1;
  const comboValue = Math.floor(value * multiplier * game.combo);
  game.score += comboValue;
  game.combo = clamp(game.combo + 0.04, 1, 3.5);
  game.comboTimer = 2.1;
  floatText.push({
    x,
    y,
    text: String(comboValue),
    life: 0.65,
    color: multiplier > 1 ? "#fff0a8" : "#f3c967"
  });
}

function padScore(value) {
  return Math.floor(value).toString().padStart(6, "0");
}

function spawnEnemy(type, x, y, overrides = {}) {
  const difficulty = 1 + game.distance / 1800;
  const data = {
    scout: {
      hp: 12 + difficulty * 3,
      speed: 92 + difficulty * 12,
      radius: 16,
      score: 95,
      fireEvery: 1.45,
      sprite: "scout",
      palette: "enemy"
    },
    heavy: {
      hp: 48 + difficulty * 7,
      speed: 48 + difficulty * 7,
      radius: 24,
      score: 260,
      fireEvery: 1.05,
      sprite: "heavy",
      palette: "heavy"
    },
    ace: {
      hp: 28 + difficulty * 5,
      speed: 76 + difficulty * 12,
      radius: 19,
      score: 190,
      fireEvery: 0.85,
      sprite: "ace",
      palette: "enemy"
    },
    tank: {
      hp: 38 + difficulty * 8,
      speed: 56 + difficulty * 5,
      radius: 22,
      score: 210,
      fireEvery: 1.25,
      sprite: "tank",
      palette: "tank"
    },
    boss: {
      hp: 620 + game.zone * 170,
      speed: 20,
      radius: 62,
      score: 2200 + game.zone * 350,
      fireEvery: 0.55,
      sprite: null,
      palette: "heavy"
    }
  }[type];

  const enemy = {
    type,
    x,
    y,
    vx: rand(-28, 28),
    vy: data.speed,
    hp: data.hp,
    maxHp: data.hp,
    radius: data.radius,
    score: data.score,
    sprite: data.sprite,
    palette: data.palette,
    t: rand(0, TAU),
    fireTimer: rand(0.35, data.fireEvery),
    fireEvery: data.fireEvery,
    phase: rand(0, TAU),
    dead: false,
    flash: 0,
    tilt: rand(-0.15, 0.15),
    ...overrides
  };
  enemies.push(enemy);
  return enemy;
}

function spawnWave() {
  if (game.bossActive) return;
  const difficulty = 1 + game.distance / 2000;
  const roll = Math.random();
  const side = chance(0.5) ? -1 : 1;
  const x = rand(60, WIDTH - 60);

  if (roll < 0.38) {
    const count = Math.floor(rand(2, 4 + Math.min(3, difficulty)));
    for (let i = 0; i < count; i += 1) {
      spawnEnemy("scout", x + (i - count / 2) * 34, -35 - i * 28, {
        vx: side * rand(18, 44),
        phase: i * 0.8
      });
    }
  } else if (roll < 0.62) {
    spawnEnemy("heavy", rand(80, WIDTH - 80), -50);
    if (chance(0.45)) {
      spawnEnemy("scout", rand(50, WIDTH - 50), -120, { vx: -side * 45 });
      spawnEnemy("scout", rand(50, WIDTH - 50), -155, { vx: side * 45 });
    }
  } else if (roll < 0.82) {
    spawnEnemy("ace", side < 0 ? WIDTH + 30 : -30, rand(-80, -24), {
      vx: side < 0 ? -92 : 92,
      vy: 88 + difficulty * 8
    });
  } else {
    const lane = chance(0.5) ? rand(58, 132) : rand(WIDTH - 132, WIDTH - 58);
    spawnEnemy("tank", lane, -45, { vx: 0, vy: 66 + difficulty * 5 });
    if (chance(0.55)) spawnEnemy("tank", WIDTH - lane, -135, { vx: 0 });
  }
}

function spawnBoss() {
  game.bossActive = true;
  game.message = "IRONCLAD ACE";
  game.messageTimer = 2.3;
  game.shake = 0.65;
  spawnEnemy("boss", WIDTH / 2, -105, { vx: 0, vy: 28 });
  playSound("start");
}

function maybeDrop(enemy) {
  const weights = [
    ["spread", 0.16],
    ["laser", 0.1],
    ["rockets", 0.14],
    ["shield", 0.12],
    ["wingmen", 0.1],
    ["bomb", 0.07],
    ["repair", player.hp < 70 ? 0.16 : 0.06],
    ["magnet", 0.07],
    ["score", 0.08]
  ];
  let dropChance = enemy.type === "boss" ? 1 : enemy.type === "heavy" || enemy.type === "tank" ? 0.42 : 0.17;
  if (enemy.type === "ace") dropChance += 0.12;
  if (!chance(dropChance)) return;
  const total = weights.reduce((sum, item) => sum + item[1], 0);
  let pick = Math.random() * total;
  let kind = "spread";
  for (const [name, weight] of weights) {
    pick -= weight;
    if (pick <= 0) {
      kind = name;
      break;
    }
  }
  pickups.push({
    kind,
    x: enemy.x,
    y: enemy.y,
    vx: rand(-24, 24),
    vy: -34,
    radius: 16,
    life: 9,
    t: 0
  });
}

function firePlayer(dt) {
  player.fireTimer -= dt;
  player.rocketTimer -= dt;
  if (player.fireTimer > 0) return;

  const level = clamp(player.weaponLevel + (player.spreadTimer > 0 ? 1 : 0), 1, 5);
  const delay = player.laserTimer > 0 ? 0.085 : 0.128 - level * 0.012;
  player.fireTimer = delay;

  if (player.laserTimer > 0) {
    addBullet(player.x, player.y - 24, 0, -620, 14 + level * 3, 5, "#7af7ff", "laser");
    addBullet(player.x - 8, player.y - 18, -12, -590, 9 + level * 2, 3, "#dcfaff", "laser");
    addBullet(player.x + 8, player.y - 18, 12, -590, 9 + level * 2, 3, "#dcfaff", "laser");
    playSound("laser");
  } else {
    addBullet(player.x, player.y - 24, 0, -520, 10 + level * 1.5, 3, "#ffd567", "slug");
    if (level >= 2) {
      addBullet(player.x - 12, player.y - 16, -45, -500, 8 + level, 3, "#ffd567", "slug");
      addBullet(player.x + 12, player.y - 16, 45, -500, 8 + level, 3, "#ffd567", "slug");
    }
    if (level >= 4) {
      addBullet(player.x - 19, player.y - 10, -90, -470, 8 + level, 3, "#ff9f58", "slug");
      addBullet(player.x + 19, player.y - 10, 90, -470, 8 + level, 3, "#ff9f58", "slug");
    }
    playSound("shot");
  }

  if (player.wingmen > 0) {
    for (let i = 0; i < player.wingmen; i += 1) {
      const offset = i === 0 ? -42 : 42;
      addBullet(player.x + offset, player.y - 10, offset * 0.8, -470, 7 + level, 2.5, "#aee886", "drone");
    }
  }

  if (player.rocketStock > 0 && player.rocketTimer <= 0) {
    const count = player.rocketStock >= 2 && level >= 3 ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      const side = i === 0 ? -1 : 1;
      addBullet(player.x + side * 18, player.y - 8, side * 75, -360, 35, 6, "#ff7044", "rocket");
    }
    player.rocketStock -= count;
    player.rocketTimer = 0.8;
  }
}

function addBullet(x, y, vx, vy, damage, radius, color, type) {
  bullets.push({ x, y, vx, vy, damage, radius, color, type, life: 1.8, t: 0 });
}

function enemyFire(enemy) {
  if (enemy.type === "boss") {
    const base = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    const pattern = Math.floor(game.time * 2.2) % 4;
    if (pattern === 0) {
      for (let i = -2; i <= 2; i += 1) {
        addEnemyBullet(enemy.x + i * 14, enemy.y + 46, base + i * 0.17, 155, 12, "#ffce63");
      }
    } else if (pattern === 1) {
      for (let i = 0; i < 16; i += 1) {
        addEnemyBullet(enemy.x, enemy.y + 30, i / 16 * TAU + game.time * 0.35, 110, 9, "#ee6045");
      }
    } else {
      addEnemyBullet(enemy.x - 48, enemy.y + 34, base - 0.1, 205, 14, "#f06442");
      addEnemyBullet(enemy.x + 48, enemy.y + 34, base + 0.1, 205, 14, "#f06442");
    }
    return;
  }

  const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  if (enemy.type === "heavy") {
    addEnemyBullet(enemy.x - 14, enemy.y + 20, angle - 0.09, 165, 11, "#ffb84f");
    addEnemyBullet(enemy.x + 14, enemy.y + 20, angle + 0.09, 165, 11, "#ffb84f");
  } else if (enemy.type === "ace") {
    addEnemyBullet(enemy.x, enemy.y + 16, angle, 220, 9, "#ff5f45");
    addEnemyBullet(enemy.x, enemy.y + 16, angle - 0.22, 180, 8, "#ffb84f");
    addEnemyBullet(enemy.x, enemy.y + 16, angle + 0.22, 180, 8, "#ffb84f");
  } else {
    addEnemyBullet(enemy.x, enemy.y + 15, angle, enemy.type === "tank" ? 150 : 175, 9, "#ffbf58");
  }
}

function addEnemyBullet(x, y, angle, speed, radius, color) {
  enemyBullets.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    color,
    life: 6,
    t: 0
  });
}

function useBomb() {
  if (game.state !== "playing" || player.bombStock <= 0) return;
  player.bombStock -= 1;
  game.flash = 0.42;
  game.shake = 1;
  playSound("bomb");

  for (const bullet of enemyBullets) bullet.dead = true;
  for (const enemy of enemies) {
    enemy.hp -= enemy.type === "boss" ? 180 : 999;
    enemy.flash = 0.2;
    burst(enemy.x, enemy.y, "#ffd066", enemy.type === "boss" ? 26 : 18, 230);
  }
  floatText.push({ x: player.x, y: player.y - 48, text: "BOMB", life: 0.8, color: "#fff0aa" });
}

function applyPowerup(kind) {
  const power = POWERUPS[kind];
  if (!power) return;
  playSound("pickup");
  game.message = power.code;
  game.messageTimer = 1;

  if (kind === "spread") {
    player.weaponLevel = clamp(player.weaponLevel + 1, 1, 5);
    player.spreadTimer = Math.max(player.spreadTimer, 13);
  } else if (kind === "laser") {
    player.laserTimer = Math.max(player.laserTimer, 9);
  } else if (kind === "rockets") {
    player.rocketStock = clamp(player.rocketStock + 7, 0, 22);
  } else if (kind === "shield") {
    player.shield = clamp(player.shield + 46, 0, player.maxShield);
  } else if (kind === "wingmen") {
    player.wingmen = clamp(player.wingmen + 1, 0, 2);
  } else if (kind === "bomb") {
    player.bombStock = clamp(player.bombStock + 1, 0, 3);
  } else if (kind === "repair") {
    player.hp = clamp(player.hp + 34, 0, player.maxHp);
  } else if (kind === "magnet") {
    player.magnetTimer = Math.max(player.magnetTimer, 12);
  } else if (kind === "score") {
    player.scoreTimer = Math.max(player.scoreTimer, 12);
  }
}

function damagePlayer(amount, x, y) {
  if (player.invulnerable > 0 || game.state !== "playing") return;
  const shielded = Math.min(player.shield, amount);
  player.shield -= shielded;
  player.hp -= amount - shielded;
  player.invulnerable = 0.55;
  game.shake = Math.max(game.shake, 0.38);
  burst(x, y, shielded > 0 ? "#68e6ff" : "#ff5a3c", 16, 180);
  playSound("hit");
  if (player.hp <= 0) endGame();
}

function update(dt) {
  if (game.state !== "playing") return;
  game.time += dt;
  game.distance += dt * 76;
  game.scroll += dt * (126 + game.zone * 8);
  game.zone = Math.max(1, Math.floor(game.distance / 1350) + 1);
  game.spawnTimer -= dt;
  game.bossTimer -= dt;
  game.shake = Math.max(0, game.shake - dt * 1.8);
  game.flash = Math.max(0, game.flash - dt * 1.9);
  game.messageTimer = Math.max(0, game.messageTimer - dt);
  game.comboTimer -= dt;
  if (game.comboTimer <= 0) game.combo = Math.max(1, game.combo - dt * 0.9);

  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.spreadTimer = Math.max(0, player.spreadTimer - dt);
  player.laserTimer = Math.max(0, player.laserTimer - dt);
  player.magnetTimer = Math.max(0, player.magnetTimer - dt);
  player.scoreTimer = Math.max(0, player.scoreTimer - dt);
  player.afterburner = Math.max(0, player.afterburner - dt * 4);
  player.shield = clamp(player.shield + dt * 2.8, 0, player.maxShield);

  if (game.spawnTimer <= 0) {
    spawnWave();
    const pace = clamp(1.1 - game.distance / 9500, 0.42, 1.1);
    game.spawnTimer = rand(0.45, 1.25) * pace;
  }

  if (game.bossTimer <= 0 && !game.bossActive) {
    spawnBoss();
    game.bossTimer = 42 + game.zone * 2;
  }

  updatePlayer(dt);
  firePlayer(dt);
  updateBullets(dt);
  updateEnemies(dt);
  updatePickups(dt);
  updateEffects(dt);
  collisions();
  cleanup();
  updateHud();
}

function updatePlayer(dt) {
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

  if (pointer.active) {
    const ease = 1 - Math.pow(0.001, dt);
    player.x += (pointer.x - player.x) * ease;
    player.y += (pointer.y - player.y) * ease;
    player.afterburner = 1;
  } else if (dx || dy) {
    const len = Math.hypot(dx, dy) || 1;
    const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 185 : 260;
    player.x += (dx / len) * speed * dt;
    player.y += (dy / len) * speed * dt;
    player.afterburner = 1;
  }

  player.x = clamp(player.x, 34, WIDTH - 34);
  player.y = clamp(player.y, 86, HEIGHT - 42);
}

function updateBullets(dt) {
  for (const bullet of bullets) {
    bullet.t += dt;
    bullet.life -= dt;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.type === "rocket") {
      const target = nearestEnemy(bullet.x, bullet.y, 180);
      if (target) {
        const desired = Math.atan2(target.y - bullet.y, target.x - bullet.x);
        const current = Math.atan2(bullet.vy, bullet.vx);
        let diff = desired - current;
        while (diff > Math.PI) diff -= TAU;
        while (diff < -Math.PI) diff += TAU;
        const angle = current + clamp(diff, -dt * 3.2, dt * 3.2);
        const speed = Math.hypot(bullet.vx, bullet.vy);
        bullet.vx = Math.cos(angle) * speed;
        bullet.vy = Math.sin(angle) * speed;
      }
      if (chance(0.85)) particles.push(spark(bullet.x, bullet.y + 4, "#f06e3d", 0.22));
    }
    if (bullet.y < -40 || bullet.y > HEIGHT + 40 || bullet.x < -60 || bullet.x > WIDTH + 60) {
      bullet.dead = true;
    }
  }

  for (const bullet of enemyBullets) {
    bullet.t += dt;
    bullet.life -= dt;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.y > HEIGHT + 50 || bullet.x < -60 || bullet.x > WIDTH + 60 || bullet.life <= 0) {
      bullet.dead = true;
    }
  }
}

function nearestEnemy(x, y, range) {
  let best = null;
  let bestDist = range * range;
  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const dx = enemy.x - x;
    const dy = enemy.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = enemy;
    }
  }
  return best;
}

function updateEnemies(dt) {
  for (const enemy of enemies) {
    enemy.t += dt;
    enemy.flash = Math.max(0, enemy.flash - dt * 4);
    enemy.fireTimer -= dt;

    if (enemy.type === "scout") {
      enemy.x += (enemy.vx + Math.sin(enemy.t * 4 + enemy.phase) * 48) * dt;
      enemy.y += enemy.vy * dt;
    } else if (enemy.type === "ace") {
      enemy.x += enemy.vx * dt;
      enemy.y += (enemy.vy + Math.sin(enemy.t * 5) * 26) * dt;
      if (enemy.x < 35 || enemy.x > WIDTH - 35) enemy.vx *= -1;
    } else if (enemy.type === "boss") {
      enemy.y += enemy.vy * dt;
      if (enemy.y > 92) enemy.vy = 0;
      enemy.x = WIDTH / 2 + Math.sin(enemy.t * 0.9) * 98;
    } else {
      enemy.x += (enemy.vx + Math.sin(enemy.t * 2 + enemy.phase) * 18) * dt;
      enemy.y += enemy.vy * dt;
    }

    enemy.x = clamp(enemy.x, -40, WIDTH + 40);
    if (enemy.fireTimer <= 0 && enemy.y > -20 && enemy.y < HEIGHT - 120) {
      enemy.fireTimer = enemy.fireEvery * rand(0.72, 1.25);
      enemyFire(enemy);
    }

    if (enemy.y > HEIGHT + 80) enemy.dead = true;
  }
}

function updatePickups(dt) {
  for (const pickup of pickups) {
    pickup.t += dt;
    pickup.life -= dt;
    pickup.vy += 42 * dt;
    pickup.x += pickup.vx * dt;
    pickup.y += pickup.vy * dt;
    pickup.vx *= 0.99;
    if (pickup.x < 24 || pickup.x > WIDTH - 24) pickup.vx *= -1;

    if (player.magnetTimer > 0 || dist2(pickup, player) < 160 * 160) {
      const angle = Math.atan2(player.y - pickup.y, player.x - pickup.x);
      const pull = player.magnetTimer > 0 ? 520 : 170;
      pickup.vx += Math.cos(angle) * pull * dt;
      pickup.vy += Math.sin(angle) * pull * dt;
    }
    if (pickup.y > HEIGHT + 45 || pickup.life <= 0) pickup.dead = true;
  }
}

function updateEffects(dt) {
  for (const item of explosions) {
    item.life -= dt;
    item.t += dt;
  }
  for (const item of particles) {
    item.life -= dt;
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.vy += item.gravity * dt;
  }
  for (const item of floatText) {
    item.life -= dt;
    item.y -= 44 * dt;
  }
  for (const item of wrecks) {
    item.life -= dt;
    item.y += item.vy * dt;
    item.x += item.vx * dt;
    item.spin += item.vr * dt;
  }

  if (player.afterburner > 0) {
    particles.push(spark(player.x - 10, player.y + 18, "#f26a3d", 0.25));
    particles.push(spark(player.x + 10, player.y + 18, "#ffc263", 0.22));
  }
}

function collisions() {
  for (const bullet of bullets) {
    if (bullet.dead) continue;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const reach = bullet.radius + enemy.radius;
      if (dist2(bullet, enemy) <= reach * reach) {
        enemy.hp -= bullet.damage;
        enemy.flash = 0.18;
        bullet.dead = bullet.type !== "laser";
        if (bullet.type === "rocket") {
          bullet.dead = true;
          burst(bullet.x, bullet.y, "#ff8a4d", 18, 170);
          splashDamage(bullet.x, bullet.y, 70, 26);
          game.shake = Math.max(game.shake, 0.18);
          playSound("boom");
        } else {
          particles.push(spark(bullet.x, bullet.y, bullet.color, 0.18));
        }
        if (enemy.hp <= 0) killEnemy(enemy);
        break;
      }
    }
  }

  for (const bullet of enemyBullets) {
    if (bullet.dead) continue;
    const reach = bullet.radius + player.radius;
    if (dist2(bullet, player) <= reach * reach) {
      bullet.dead = true;
      damagePlayer(14, bullet.x, bullet.y);
    }
  }

  for (const enemy of enemies) {
    if (enemy.dead || enemy.type === "boss") continue;
    const reach = enemy.radius + player.radius;
    if (dist2(enemy, player) <= reach * reach) {
      enemy.hp = 0;
      killEnemy(enemy);
      damagePlayer(enemy.type === "heavy" ? 28 : 18, enemy.x, enemy.y);
    }
  }

  for (const pickup of pickups) {
    if (pickup.dead) continue;
    const reach = pickup.radius + player.radius;
    if (dist2(pickup, player) <= reach * reach) {
      pickup.dead = true;
      applyPowerup(pickup.kind);
      floatText.push({
        x: pickup.x,
        y: pickup.y - 14,
        text: POWERUPS[pickup.kind].code,
        life: 0.7,
        color: POWERUPS[pickup.kind].color
      });
    }
  }
}

function splashDamage(x, y, radius, damage) {
  const rr = radius * radius;
  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const d = (enemy.x - x) ** 2 + (enemy.y - y) ** 2;
    if (d <= rr) {
      enemy.hp -= damage;
      enemy.flash = 0.2;
      if (enemy.hp <= 0) killEnemy(enemy);
    }
  }
}

function killEnemy(enemy) {
  if (enemy.dead) return;
  enemy.dead = true;
  addScore(enemy.score, enemy.x, enemy.y);
  maybeDrop(enemy);
  burst(enemy.x, enemy.y, enemy.type === "boss" ? "#ffcf62" : "#e65a3c", enemy.type === "boss" ? 78 : 26, enemy.type === "boss" ? 360 : 220);
  playSound(enemy.type === "boss" ? "bomb" : "boom");
  game.shake = Math.max(game.shake, enemy.type === "boss" ? 1 : 0.28);
  if (enemy.type === "boss") {
    game.bossActive = false;
    game.message = "ACE DOWN";
    game.messageTimer = 2.2;
    player.bombStock = clamp(player.bombStock + 1, 0, 3);
    player.shield = player.maxShield;
    for (let i = 0; i < 4; i += 1) {
      pickups.push({
        kind: ["spread", "rockets", "shield", "score"][i],
        x: enemy.x + (i - 1.5) * 36,
        y: enemy.y + rand(-10, 20),
        vx: rand(-60, 60),
        vy: rand(-90, -30),
        radius: 16,
        life: 10,
        t: 0
      });
    }
  } else {
    wrecks.push({
      x: enemy.x,
      y: enemy.y,
      vx: rand(-32, 32),
      vy: rand(60, 120),
      life: 1.4,
      spin: rand(0, TAU),
      vr: rand(-4, 4),
      color: enemy.type === "tank" ? "#4f563d" : "#743626"
    });
  }
}

function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * TAU;
    const velocity = rand(speed * 0.18, speed);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      size: rand(2, 7),
      life: rand(0.25, 0.9),
      maxLife: 0.9,
      gravity: rand(80, 210),
      color: chance(0.25) ? "#ffd982" : color
    });
  }
  explosions.push({ x, y, life: 0.5, t: 0, color });
}

function spark(x, y, color, life) {
  return {
    x,
    y,
    vx: rand(-22, 22),
    vy: rand(12, 72),
    size: rand(2, 4),
    life,
    maxLife: life,
    gravity: 60,
    color
  };
}

function cleanup() {
  removeDead(bullets);
  removeDead(enemyBullets);
  removeDead(enemies);
  removeDead(pickups);
  removeDead(explosions);
  removeDead(particles);
  removeDead(floatText);
  removeDead(wrecks);
}

function removeDead(list) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const item = list[i];
    if (item.dead || item.life <= 0) list.splice(i, 1);
  }
}

function updateHud() {
  scoreValue.textContent = padScore(game.score);
  zoneValue.textContent = String(game.zone).padStart(2, "0");
  hullBar.style.width = `${clamp(player.hp / player.maxHp * 100, 0, 100)}%`;
  shieldBar.style.width = `${clamp(player.shield / player.maxShield * 100, 0, 100)}%`;
  bombButton.textContent = player.bombStock > 0 ? `B${player.bombStock}` : "B";
  bombButton.disabled = player.bombStock <= 0 || game.state !== "playing";

  const active = [];
  if (player.weaponLevel > 1) active.push(`LV${player.weaponLevel}`);
  if (player.spreadTimer > 0) active.push(`SPR ${Math.ceil(player.spreadTimer)}`);
  if (player.laserTimer > 0) active.push(`LSR ${Math.ceil(player.laserTimer)}`);
  if (player.rocketStock > 0) active.push(`RKT ${player.rocketStock}`);
  if (player.wingmen > 0) active.push(`WNG ${player.wingmen}`);
  if (player.magnetTimer > 0) active.push(`MAG ${Math.ceil(player.magnetTimer)}`);
  if (player.scoreTimer > 0) active.push("X2");
  if (game.combo > 1.08) active.push(`X${game.combo.toFixed(1)}`);
  badges.innerHTML = active.map(text => `<span class="badge">${text}</span>`).join("");
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (game.shake > 0) {
    ctx.translate(rand(-8, 8) * game.shake, rand(-8, 8) * game.shake);
  }
  drawBackground();
  drawWrecks();
  drawPickups();
  drawBullets();
  drawEnemies();
  drawPlayer();
  drawEffects();
  drawMessages();
  ctx.restore();
  drawOverlay();
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#19212a");
  sky.addColorStop(0.35, "#27312c");
  sky.addColorStop(1, "#151515");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawCloudLayer(game.scroll * 0.18, "#33352e", 0.35, 42, 0.6);
  drawCloudLayer(game.scroll * 0.33, "#53513e", 0.23, 70, 0.35);

  const offset = game.scroll % 96;
  for (let y = -96 + offset; y < HEIGHT + 96; y += 96) {
    drawGroundBand(y);
  }

  const roadX = WIDTH / 2 + Math.sin(game.scroll * 0.002) * 32;
  ctx.fillStyle = "#20201d";
  ctx.fillRect(roadX - 28, 0, 56, HEIGHT);
  ctx.fillStyle = "#393527";
  for (let y = -40 + (game.scroll % 64); y < HEIGHT; y += 64) {
    ctx.fillRect(roadX - 4, y, 8, 30);
  }

  for (let y = -60 + (game.scroll * 1.2 % 120); y < HEIGHT + 50; y += 120) {
    ctx.fillStyle = "#343327";
    ctx.fillRect(18, y, 64, 16);
    ctx.fillRect(WIDTH - 82, y + 42, 64, 16);
    ctx.fillStyle = "#151515";
    ctx.fillRect(24, y + 4, 52, 4);
    ctx.fillRect(WIDTH - 76, y + 46, 52, 4);
  }
}

function drawCloudLayer(scroll, color, alpha, size, drift) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < 12; i += 1) {
    const x = ((i * 109 + Math.sin(i * 7) * 34 + scroll * drift) % (WIDTH + size * 2)) - size;
    const y = ((i * 83 + scroll) % (HEIGHT + size * 2)) - size;
    ctx.fillRect(Math.floor(x), Math.floor(y), size, 10);
    ctx.fillRect(Math.floor(x + 15), Math.floor(y - 8), size * 0.7, 18);
    ctx.fillRect(Math.floor(x + 42), Math.floor(y + 6), size * 0.5, 8);
  }
  ctx.restore();
}

function drawGroundBand(y) {
  ctx.fillStyle = "#2a2e24";
  ctx.fillRect(0, y, WIDTH, 96);
  ctx.fillStyle = "#3c3f2d";
  ctx.fillRect(0, y + 12, 70, 10);
  ctx.fillRect(WIDTH - 116, y + 22, 116, 12);
  ctx.fillStyle = "#5d4e33";
  ctx.fillRect(88, y + 36, 62, 12);
  ctx.fillRect(WIDTH - 154, y + 58, 44, 14);
  ctx.fillStyle = "#171817";
  for (let x = 8; x < WIDTH; x += 48) {
    ctx.fillRect(x, y + 78, 24, 5);
  }
  ctx.fillStyle = "#7b392d";
  if (Math.floor(y / 96 + game.zone) % 3 === 0) {
    ctx.fillRect(24, y + 35, 24, 22);
    ctx.fillRect(WIDTH - 52, y + 32, 26, 25);
    ctx.fillStyle = "#c4863d";
    ctx.fillRect(29, y + 28, 8, 7);
    ctx.fillRect(WIDTH - 45, y + 25, 8, 7);
  }
}

function drawPlayer() {
  const flicker = player.invulnerable > 0 && Math.floor(game.time * 18) % 2 === 0;
  if (flicker) return;
  ctx.save();
  ctx.translate(Math.round(player.x), Math.round(player.y));
  const tilt = clamp((pointer.active ? (pointer.x - player.x) / 120 : ((keys.has("ArrowRight") || keys.has("KeyD")) - (keys.has("ArrowLeft") || keys.has("KeyA"))) * 0.16), -0.22, 0.22);
  ctx.rotate(tilt);
  drawSprite("player", palettes.player, -26, -30, 4);
  if (player.shield > 0) {
    ctx.globalAlpha = 0.22 + Math.sin(game.time * 10) * 0.08;
    ctx.strokeStyle = "#6ee9ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -3, 30, 0, TAU);
    ctx.stroke();
  }
  if (player.wingmen > 0) {
    for (let i = 0; i < player.wingmen; i += 1) {
      const offset = i === 0 ? -42 : 42;
      drawSprite("drone", palettes.player, offset - 10, -6 + Math.sin(game.time * 6 + i) * 4, 4);
    }
  }
  ctx.restore();
}

function drawEnemies() {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
    if (enemy.type === "boss") {
      drawBoss(enemy);
    } else {
      ctx.rotate(enemy.tilt + Math.sin(enemy.t * 2) * 0.03);
      const scale = enemy.type === "heavy" ? 5 : enemy.type === "tank" ? 5 : 4;
      const sprite = sprites[enemy.sprite];
      const w = sprite[0].length * scale;
      const h = sprite.length * scale;
      drawSprite(enemy.sprite, palettes[enemy.palette], -w / 2, -h / 2, scale);
    }

    if (enemy.flash > 0) {
      ctx.globalAlpha = enemy.flash * 3;
      ctx.fillStyle = "#fff3be";
      ctx.fillRect(-enemy.radius, -enemy.radius, enemy.radius * 2, enemy.radius * 2);
    }

    if (enemy.type === "boss" || enemy.hp < enemy.maxHp) {
      const width = enemy.type === "boss" ? 112 : enemy.radius * 2;
      ctx.fillStyle = "#101010";
      ctx.fillRect(-width / 2, -enemy.radius - 16, width, 5);
      ctx.fillStyle = enemy.type === "boss" ? "#e45237" : "#f1b84c";
      ctx.fillRect(-width / 2, -enemy.radius - 16, width * clamp(enemy.hp / enemy.maxHp, 0, 1), 5);
    }
    ctx.restore();
  }
}

function drawBoss(enemy) {
  ctx.fillStyle = "#141415";
  ctx.fillRect(-70, -26, 140, 54);
  ctx.fillStyle = "#5b684f";
  ctx.fillRect(-58, -42, 116, 74);
  ctx.fillStyle = "#8c9b6a";
  ctx.fillRect(-42, -54, 84, 54);
  ctx.fillStyle = "#222422";
  ctx.fillRect(-21, -60, 42, 18);
  ctx.fillStyle = "#c8a453";
  ctx.fillRect(-12, -30, 24, 20);
  ctx.fillStyle = "#742b24";
  ctx.fillRect(-64, -10, 24, 18);
  ctx.fillRect(40, -10, 24, 18);
  ctx.fillStyle = "#0d0e10";
  ctx.fillRect(-88, 6, 34, 18);
  ctx.fillRect(54, 6, 34, 18);
  ctx.fillStyle = "#e8d68a";
  ctx.fillRect(-5, -26, 10, 8);
  for (let i = -1; i <= 1; i += 2) {
    ctx.fillStyle = "#17181a";
    ctx.fillRect(i * 44 - 8, 22, 16, 34);
    ctx.fillStyle = "#ed6d3d";
    ctx.fillRect(i * 44 - 5, 54, 10, 10 + Math.sin(game.time * 20 + i) * 4);
  }
}

function drawBullets() {
  for (const bullet of bullets) {
    ctx.save();
    ctx.translate(Math.round(bullet.x), Math.round(bullet.y));
    ctx.fillStyle = bullet.color;
    if (bullet.type === "laser") {
      ctx.fillRect(-2, -18, 4, 26);
      ctx.fillStyle = "#efffff";
      ctx.fillRect(-1, -18, 2, 20);
    } else if (bullet.type === "rocket") {
      ctx.rotate(Math.atan2(bullet.vy, bullet.vx) + Math.PI / 2);
      ctx.fillStyle = "#1a1714";
      ctx.fillRect(-4, -10, 8, 16);
      ctx.fillStyle = bullet.color;
      ctx.fillRect(-3, -13, 6, 8);
      ctx.fillStyle = "#ffd66b";
      ctx.fillRect(-2, 6, 4, 7);
    } else {
      ctx.fillRect(-2, -10, 4, 16);
      ctx.fillStyle = "#fff2a6";
      ctx.fillRect(-1, -12, 2, 7);
    }
    ctx.restore();
  }

  for (const bullet of enemyBullets) {
    ctx.save();
    ctx.translate(Math.round(bullet.x), Math.round(bullet.y));
    ctx.fillStyle = "#0c0908";
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = bullet.color;
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = "#ffe2a0";
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
}

function drawPickups() {
  for (const pickup of pickups) {
    const power = POWERUPS[pickup.kind];
    const pulse = 1 + Math.sin(pickup.t * 8) * 0.08;
    ctx.save();
    ctx.translate(Math.round(pickup.x), Math.round(pickup.y));
    ctx.scale(pulse, pulse);
    ctx.globalAlpha = pickup.life < 2 ? 0.45 + Math.sin(game.time * 20) * 0.35 : 1;
    ctx.fillStyle = "rgba(255, 236, 160, 0.16)";
    ctx.fillRect(-22, -22, 44, 44);
    drawSprite("power", palettes[power.palette], -18, -18, 6);
    ctx.fillStyle = power.color;
    ctx.font = "12px Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(power.code.slice(0, 2), 0, 1);
    ctx.restore();
  }
}

function drawWrecks() {
  for (const item of wrecks) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.spin);
    ctx.globalAlpha = clamp(item.life, 0, 1);
    ctx.fillStyle = "#111111";
    ctx.fillRect(-10, -8, 20, 16);
    ctx.fillStyle = item.color;
    ctx.fillRect(-8, -6, 16, 10);
    ctx.fillStyle = "#f08a3f";
    ctx.fillRect(-3, 6, 6, 8);
    ctx.restore();
  }
}

function drawEffects() {
  for (const item of particles) {
    const alpha = clamp(item.life / item.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = item.color;
    ctx.fillRect(Math.round(item.x), Math.round(item.y), item.size, item.size);
    ctx.globalAlpha = 1;
  }

  for (const item of explosions) {
    const alpha = clamp(item.life / 0.5, 0, 1);
    const radius = (1 - alpha) * 46 + 8;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = item.color;
    ctx.fillRect(item.x - radius, item.y - radius * 0.45, radius * 2, radius * 0.9);
    ctx.fillStyle = "#fff0a6";
    ctx.fillRect(item.x - radius * 0.38, item.y - radius * 0.32, radius * 0.76, radius * 0.64);
    ctx.restore();
  }

  ctx.font = "18px Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const text of floatText) {
    ctx.save();
    ctx.globalAlpha = clamp(text.life / 0.7, 0, 1);
    ctx.fillStyle = "#000";
    ctx.fillText(text.text, text.x + 2, text.y + 2);
    ctx.fillStyle = text.color;
    ctx.fillText(text.text, text.x, text.y);
    ctx.restore();
  }
}

function drawMessages() {
  if (game.messageTimer <= 0 || !game.message) return;
  const alpha = clamp(game.messageTimer, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "44px Impact, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillText(game.message, WIDTH / 2 + 4, HEIGHT * 0.34 + 4);
  ctx.fillStyle = "#ffe5a0";
  ctx.fillText(game.message, WIDTH / 2, HEIGHT * 0.34);
  ctx.restore();
}

function drawOverlay() {
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#000";
  for (let y = 0; y < HEIGHT; y += 4) {
    ctx.fillRect(0, y, WIDTH, 1);
  }
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 120; i += 1) {
    const x = (i * 37 + Math.floor(game.time * 30)) % WIDTH;
    const y = (i * 61 + Math.floor(game.time * 15)) % HEIGHT;
    ctx.fillStyle = i % 4 === 0 ? "#ffe0a0" : "#ffffff";
    ctx.fillRect(x, y, 1, 1);
  }
  if (game.flash > 0) {
    ctx.globalAlpha = clamp(game.flash * 2.8, 0, 0.9);
    ctx.fillStyle = "#fff3c0";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  if (game.state === "paused") {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.font = "52px Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000";
    ctx.fillText("PAUSED", WIDTH / 2 + 4, HEIGHT / 2 + 4);
    ctx.fillStyle = "#ffe2a0";
    ctx.fillText("PAUSED", WIDTH / 2, HEIGHT / 2);
  }
  ctx.restore();
}

function drawSprite(name, palette, x, y, scale) {
  const sprite = sprites[name];
  for (let row = 0; row < sprite.length; row += 1) {
    const line = sprite[row];
    for (let col = 0; col < line.length; col += 1) {
      const key = line[col];
      if (key === ".") continue;
      ctx.fillStyle = palette[key] || "#fff";
      ctx.fillRect(Math.round(x + col * scale), Math.round(y + row * scale), scale, scale);
    }
  }
}

function pointerToCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * WIDTH,
    y: (event.clientY - rect.top) / rect.height * HEIGHT,
    shellX: event.clientX - shell.getBoundingClientRect().left,
    shellY: event.clientY - shell.getBoundingClientRect().top
  };
}

function updatePointer(event, active) {
  const pos = pointerToCanvas(event);
  pointer.active = active;
  pointer.x = pos.x;
  pointer.y = pos.y;
  pointer.shellX = pos.shellX;
  pointer.shellY = pos.shellY;
  touchReticle.style.left = `${pos.shellX}px`;
  touchReticle.style.top = `${pos.shellY}px`;
  touchReticle.classList.toggle("active", active);
}

function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - game.last) / 1000 || 0));
  game.last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener("keydown", event => {
  keys.add(event.code);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === "KeyP" || event.code === "Escape") setPaused();
  if (event.code === "KeyB" || event.code === "KeyX" || event.code === "Space") useBomb();
  if (event.code === "Enter" && game.state !== "playing") {
    startAudio();
    resetGame();
  }
});

window.addEventListener("keyup", event => {
  keys.delete(event.code);
});

canvas.addEventListener("pointerdown", event => {
  startAudio();
  canvas.setPointerCapture(event.pointerId);
  if (game.state === "menu") resetGame();
  if (game.state === "gameover") resetGame();
  updatePointer(event, true);
});

canvas.addEventListener("pointermove", event => {
  if (pointer.active) updatePointer(event, true);
});

canvas.addEventListener("pointerup", event => {
  updatePointer(event, false);
});

canvas.addEventListener("pointercancel", event => {
  updatePointer(event, false);
});

startButton.addEventListener("click", () => {
  startAudio();
  resetGame();
});

restartButton.addEventListener("click", () => {
  startAudio();
  resetGame();
});

pauseButton.addEventListener("click", () => {
  startAudio();
  setPaused();
});

muteButton.addEventListener("click", () => {
  game.muted = !game.muted;
  muteButton.textContent = game.muted ? "OFF" : "SND";
});

bombButton.addEventListener("click", () => {
  startAudio();
  useBomb();
});

window.addEventListener("blur", () => {
  if (game.state === "playing") setPaused(true);
});

updateHud();
requestAnimationFrame(time => {
  game.last = time;
  frame(time);
});
