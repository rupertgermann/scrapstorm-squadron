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
const sortieStats = document.getElementById("sortieStats");
const touchReticle = document.getElementById("touchReticle");

// Only the hosted, single-file build can offer index.html as an offline copy.
if (!document.currentScript.src && location.protocol !== "file:") {
  document.getElementById("downloadGame").hidden = false;
}

const HEIGHT = canvas.height;
// Keep the narrower touch playfield. Resizing only changes the display scale.
const WIDTH = window.matchMedia("(pointer: coarse)").matches ? HEIGHT * 2 / 3 : canvas.width;
const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
const TAU = Math.PI * 2;

shell.style.setProperty("--field-ratio", `${WIDTH} / ${HEIGHT}`);
canvas.width = WIDTH * DPR;
canvas.height = HEIGHT * DPR;
canvas.style.width = "100%";
canvas.style.height = "100%";
ctx.scale(DPR, DPR);
ctx.imageSmoothingEnabled = false;

const keys = new Set();
const pointer = { id: null, x: WIDTH / 2, y: HEIGHT - 120 };

function loadGameImage(src) {
  const image = typeof Image === "undefined" ? null : new Image();
  const asset = { image, loaded: false, src };
  if (image) {
    image.onload = () => {
      asset.loaded = true;
      updateGraphicsStatus();
      if (game.state !== "playing") draw();
    };
    image.src = src;
  }
  return asset;
}

const generatedGraphics = {
  atlas: loadGameImage("assets/generated-sprite-atlas-alpha.png?v=1"),
  battlefield: loadGameImage("assets/generated-battlefield.png?v=1")
};

const atlasFrames = {
  player: { x: 28, y: 28, w: 238, h: 335 },
  drone: { x: 306, y: 164, w: 124, h: 142 },
  scout: { x: 462, y: 56, w: 210, h: 292 },
  heavy: { x: 680, y: 28, w: 302, h: 348 },
  ace: { x: 1010, y: 70, w: 210, h: 292 },
  tank: { x: 66, y: 397, w: 168, h: 240 },
  crate: { x: 318, y: 454, w: 128, h: 126 },
  shieldOrb: { x: 530, y: 458, w: 166, h: 158 },
  rocketPickup: { x: 760, y: 424, w: 88, h: 188 },
  repair: { x: 916, y: 466, w: 132, h: 118 },
  bombPickup: { x: 1090, y: 450, w: 98, h: 154 },
  bossDreadnought: { x: 34, y: 668, w: 370, h: 292 },
  bossGunship: { x: 446, y: 692, w: 360, h: 274 },
  bossCarrier: { x: 846, y: 656, w: 386, h: 316 },
  explosion: { x: 54, y: 1000, w: 220, h: 220 },
  smoke: { x: 320, y: 1010, w: 188, h: 156 },
  muzzle: { x: 586, y: 1038, w: 104, h: 104 },
  playerBullet: { x: 798, y: 1038, w: 48, h: 114 },
  enemyBullet: { x: 942, y: 1040, w: 54, h: 112 },
  rocket: { x: 1108, y: 1000, w: 92, h: 222 }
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
  dart: [
    "......f.f......",
    ".....afefa.....",
    "....aadddaa....",
    ".aa.abcccba.aa.",
    ".acaaedcdeaaea.",
    "acbcabbdbbacbca",
    "accdccaeaccdcca",
    "abeebaeeeabeeba",
    "aaacbbdfdbbcaaa",
    "...accfffcca...",
    "....aedecea....",
    ".....abeba.....",
    ".....accca.....",
    "......aca......",
    "......ada......",
    ".......a......."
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
  dart: {
    a: "#171212", b: "#782316", c: "#e54a23",
    d: "#ffc876", e: "#b9b8a7", f: "#ffffe4"
  },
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
  overdrive: { code: "OVERDRIVE", color: "#ffce55" },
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
const OVERDRIVE_SECONDS = 5;
const ZONE_LENGTH = 1350;
const DISTRICTS = [
  { name: "BREAKER YARD", formation: "dive" },
  { name: "SMELTER ROW", formation: "escort" },
  { name: "FREIGHT LINE", formation: "rail" }
];
const districtIndex = () => (game.zone - 1) % DISTRICTS.length;

const rand = (min, max) => min + Math.random() * (max - min);
const chance = value => Math.random() < value;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const dist2 = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};
const DIFFICULTIES = {
  easy:   { damage: 0.75, shotSpeed: 0.85, waveInterval: 1.18, drops: 1.2, shieldDelay: 2, rushRows: 3 },
  normal: { damage: 1,    shotSpeed: 1,    waveInterval: 1,    drops: 1,   shieldDelay: 3, rushRows: 4 },
  hard:   { damage: 1.15, shotSpeed: 1.1,  waveInterval: 0.9,  drops: 0.8, shieldDelay: 4, rushRows: 5 }
};
let difficulty = DIFFICULTIES.normal;
const earlyEase = () => clamp(game.distance / 2600, 0, 1);
const combatZone = () => Math.min(game.zone, 12);
const enemyStrength = () => 0.62 + earlyEase() * 0.38 + (combatZone() - 1) * 0.16;

const game = {
  state: "menu",
  time: 0,
  score: 0,
  kills: 0,
  wave: 0,
  bosses: 0,
  approach: null,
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
  master: null,
  rumbleTimer: 0
};

const player = {
  x: WIDTH / 2,
  y: HEIGHT - 96,
  radius: 17,
  hp: 100,
  maxHp: 100,
  shield: 0,
  maxShield: 140,
  shieldDelay: 0,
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
  overdrive: 0,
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
const arcs = [];

function resetGame() {
  clearInput();
  const group = game.state === "gameover" ? "retryDifficulty" : "difficulty";
  const level = document.querySelector(`input[name="${group}"]:checked`)?.value || "normal";
  difficulty = DIFFICULTIES[level];
  canvas.dataset.difficulty = level;
  for (const option of document.querySelectorAll('input[name="retryDifficulty"]')) {
    option.checked = option.value === level;
  }
  game.state = "playing";
  game.time = 0;
  game.score = 0;
  game.kills = 0;
  game.wave = 0;
  game.bosses = 0;
  game.approach = null;
  game.distance = 0;
  game.zone = 1;
  game.combo = 1;
  game.comboTimer = 0;
  game.scroll = 0;
  game.shake = 0;
  game.flash = 0;
  game.spawnTimer = 1.15;
  game.bossTimer = 36;
  game.bossActive = false;
  game.rumbleTimer = 0;
  game.messageTimer = 2.1;
  game.message = DISTRICTS[0].name;
  player.x = WIDTH / 2;
  player.y = HEIGHT - 96;
  player.hp = player.maxHp;
  player.shield = 90;
  player.shieldDelay = 0;
  player.invulnerable = 2.2;
  player.fireTimer = 0;
  player.rocketTimer = 0;
  player.weaponLevel = 1;
  player.spreadTimer = 0;
  player.laserTimer = 0;
  player.rocketStock = 6;
  player.wingmen = 0;
  player.bombStock = 1;
  player.magnetTimer = 0;
  player.scoreTimer = 0;
  player.overdrive = 0;
  player.afterburner = 0;
  bullets.length = 0;
  enemyBullets.length = 0;
  enemies.length = 0;
  pickups.length = 0;
  explosions.length = 0;
  particles.length = 0;
  floatText.length = 0;
  wrecks.length = 0;
  arcs.length = 0;
  startModal.classList.remove("active");
  gameOverModal.classList.remove("active");
  shell.focus();
  for (const sound of Object.values(sounds)) sound.nextAt = 0;
  updateHud();
  playSound("start");
  startLoop();
}

function endGame() {
  clearInput();
  game.state = "gameover";
  gameOverModal.classList.add("active");
  finalScore.textContent = padScore(game.score);
  sortieStats.textContent = `ZONE ${game.zone}  ·  KILLS ${game.kills}  ·  BOSSES DOWN ${game.bosses}`;
  restartButton.focus();
  player.afterburner = 0;
  game.rumbleTimer = 0;
  game.messageTimer = 0;
  game.shake = 1.2;
  game.flash = 0.28;
  burst(player.x, player.y, "#f05b38", 70, 260);
  updateMusic();
  playSound("playerBoom");
}

function setPaused(paused = game.state === "playing") {
  if (game.state !== "playing" && game.state !== "paused") return;
  game.state = paused ? "paused" : "playing";
  pauseButton.textContent = paused ? "GO" : "II";
  updateHud();
  if (paused) {
    game.audio?.suspend();
    clearInput();
    cancelAnimationFrame(frameId);
    draw();
  } else {
    startAudio();
    startLoop();
  }
}

// Decode once while the title is visible. Playback still starts on a user gesture.
const sounds = {
  shot:      { src: "audio/cannon.wav", gain: 0.19, interval: 0.055 },
  laser:     { src: "audio/laser.wav", gain: 0.12, interval: 0.065 },
  rocket:    { src: "audio/rocket.wav", gain: 0.24 },
  enemyShot: { src: "audio/enemy.wav", gain: 0.14, interval: 0.11 },
  impact:    { src: "audio/impact.wav", gain: 0.18, interval: 0.085 },
  hit:       { src: "audio/hull.wav", gain: 0.6 },
  shield:    { src: "audio/shield.wav", gain: 0.22, interval: 0.15 },
  pickup:    { src: "audio/pickup.wav", gain: 0.31, interval: 0.1 },
  boom:      { src: "audio/explosion.wav", gain: 0.22, interval: 0.09 },
  bomb:      { src: "audio/bomb.wav", gain: 0.41, interval: 0.18 },
  boss:      { src: "audio/warning.wav", gain: 0.22 },
  engine:    { src: "audio/engine.wav", gain: 0.11 },
  flight:    { src: "audio/flight.mp3", gain: 0.55 },
  battle:    { src: "audio/battle.mp3", gain: 0.36 }
};

async function loadSound(context, sound) {
  try {
    const response = await fetch(sound.src);
    if (!response.ok) throw new Error(response.statusText);
    sound.buffer = await context.decodeAudioData(await response.arrayBuffer());
  } catch (error) {
    console.warn("Could not load game audio", sound.src.slice(0, 60), error);
  }
}

function startAudio() {
  if (game.audio) {
    if (game.audio.state !== "running" && game.state !== "paused") game.audio.resume();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  game.audio = new AudioContext();
  game.master = game.audio.createGain();
  game.master.gain.value = game.muted ? 0 : 1;
  // Catch peaks when a bomb, enemy fire and several impacts coincide.
  const compressor = game.audio.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.knee.value = 8;
  compressor.ratio.value = 10;
  game.master.connect(compressor).connect(game.audio.destination);
  if (!window.OfflineAudioContext) {
    for (const sound of Object.values(sounds)) loadSound(game.audio, sound);
  }
}

function startSample(sound, loop, rate = 1) {
  const source = game.audio.createBufferSource();
  const volume = game.audio.createGain();
  source.buffer = sound.buffer;
  source.loop = loop;
  source.playbackRate.value = rate;
  volume.gain.value = loop ? 0 : sound.gain;
  source.connect(volume).connect(game.master);
  // Keep the flight track on the sortie clock across boss fights.
  source.start(0, sound === sounds.flight ? game.time % sound.buffer.duration : 0);
  if (loop) {
    volume.gain.setTargetAtTime(sound.gain, game.audio.currentTime, 0.08);
    sound.loop = { source, volume };
  }
}

function stopLoop(sound) {
  if (!sound.loop) return;
  const { source, volume } = sound.loop;
  const now = game.audio.currentTime;
  volume.gain.setTargetAtTime(0, now, 0.06);
  source.stop(now + 0.35);
  sound.loop = null;
}

function updateMusic() {
  if (!game.audio) return;
  const flying = game.state === "playing";
  for (const sound of [sounds.engine, sounds.flight, sounds.battle]) {
    const wanted = sound === sounds.engine || sound === (game.bossActive ? sounds.battle : sounds.flight);
    if (!flying || !wanted) stopLoop(sound);
    else if (!sound.loop && sound.buffer) startSample(sound, true);
  }
}

// The launch signal also works on the very first click, before decoding finishes.
function chirp(frequency, delay = 0) {
  const at = game.audio.currentTime + delay;
  const tone = game.audio.createOscillator();
  const volume = game.audio.createGain();
  tone.frequency.value = frequency;
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(0.1, at + 0.006);
  volume.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
  tone.connect(volume).connect(game.master);
  tone.start(at);
  tone.stop(at + 0.16);
}

function playSound(type) {
  if (!game.audio || game.muted) return;
  if (type === "start") {
    chirp(330);
    chirp(494, 0.08);
    chirp(659, 0.16);
    return;
  }
  const sound = type === "playerBoom" ? sounds.bomb : sounds[type];
  const now = game.audio.currentTime;
  if (type !== "playerBoom" && now < sound.nextAt) return;
  sound.nextAt = now + (sound.interval || 0);
  if (sound.buffer) {
    startSample(sound, false, type === "playerBoom" ? 0.72 : 1);
  } else {
    chirp(type === "pickup" ? 880 : type === "shot" ? 330 : 160);
  }
}

function addScore(value, x, y) {
  const multiplier = player.overdrive > 0 ? 3 : player.scoreTimer > 0 ? 2 : 1;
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
  const strength = enemyStrength();
  const early = 1 - earlyEase();
  const data = {
    scout: {
      hp: 9 + strength * 4,
      speed: 76 + strength * 24,
      radius: 16,
      score: 95,
      fireEvery: 1.85 + early * 0.5,
      sprite: "scout",
      palette: "enemy"
    },
    heavy: {
      hp: 42 + strength * 10,
      speed: 42 + strength * 9,
      radius: 24,
      score: 260,
      fireEvery: 1.42 + early * 0.38,
      sprite: "heavy",
      palette: "heavy"
    },
    hauler: {
      hp: 48 + strength * 10,
      speed: 73,
      radius: 32,
      score: 340,
      fireEvery: 1.9
    },
    dart: {
      hp: 7,
      speed: 176 + combatZone() * 4,
      radius: 11,
      score: 45
    },
    ace: {
      hp: 24 + strength * 7,
      speed: 70 + strength * 16,
      radius: 19,
      score: 190,
      fireEvery: 1.15 + early * 0.3,
      sprite: "ace",
      palette: "enemy"
    },
    tank: {
      hp: 34 + strength * 10,
      speed: 48 + strength * 8,
      radius: 22,
      score: 210,
      fireEvery: 1.55 + early * 0.35,
      sprite: "tank",
      palette: "tank"
    },
    boss: {
      hp: 560 + combatZone() * 155,
      speed: 20,
      radius: 62,
      score: 2200 + game.zone * 350,
      fireEvery: 0.7,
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
    fireTimer: data.fireEvery ? rand(0.35, data.fireEvery) : Infinity,
    fireEvery: data.fireEvery,
    phase: rand(0, TAU),
    volley: 0,
    bossKind: overrides.bossKind || "dreadnought",
    dead: false,
    flash: 0,
    tilt: rand(-0.15, 0.15),
    ...overrides
  };
  enemy.maxHp = overrides.maxHp || enemy.hp;
  enemies.push(enemy);
  return enemy;
}

function spawnHauler() {
  const x = WIDTH / 2 + (chance(0.5) ? 76 : -76);
  spawnEnemy("hauler", x, -60, { vx: (WIDTH / 2 - x) * 0.28, tilt: 0 });
}

function nextFormation() {
  const opening = ["wedge", "cross", "ace", "hauler"];
  if (game.wave < opening.length) return opening[game.wave];
  if (game.wave % 5 === 1) return DISTRICTS[districtIndex()].formation;
  const formations = ["wedge", "cross", "heavy", "ace", "tank"];
  return formations[Math.floor(Math.random() * formations.length)];
}

function spawnWave() {
  const strength = enemyStrength();
  const side = chance(0.5) ? -1 : 1;
  const formation = nextFormation();
  game.wave += 1;
  if (formation === "hauler") {
    spawnHauler();
  } else if (formation === "dive") {
    const start = side > 0 ? 50 : WIDTH - 50;
    for (let i = 0; i < 4; i++) {
      spawnEnemy("dart", start, -40 - i * 64, { vx: side * 85 });
    }
  } else if (formation === "escort") {
    const x = rand(140, WIDTH - 140);
    for (const i of [-1, 0, 1]) {
      spawnEnemy(i ? "scout" : "heavy", x + i * 65, i ? -48 : -108, {
        vx: side * 14, vy: 76, t: 0, phase: 0, fireTimer: i ? 1.8 : 3
      });
    }
  } else if (formation === "rail") {
    spawnEnemy("tank", 46, -50, { vx: 0, vy: 84, tilt: 0, rail: true });
    spawnEnemy("tank", WIDTH - 46, -135, { vx: 0, vy: 150, tilt: 0, rail: true });
  } else if (formation === "wedge") {
    const center = rand(150, WIDTH - 150);
    const wings = game.zone > 1 && chance(0.55) ? 2 : 1;
    for (let i = -wings; i <= wings; i++) {
      spawnEnemy("scout", center + i * 57, -35 - Math.abs(i) * 42, {
        vx: side * 12, phase: 0, t: 0, tilt: 0, fireTimer: 1.5 + Math.abs(i) * 0.7
      });
    }
  } else if (formation === "cross") {
    for (const dir of [-1, 1]) {
      const start = dir > 0 ? 34 : WIDTH - 34;
      const count = game.zone > 1 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        spawnEnemy("scout", start, -42 - i * 68 - (dir === side ? 54 : 0), {
          vx: dir * 65, phase: 0, t: 0, tilt: -dir * 0.42, fireTimer: 1.7 + i * 0.7
        });
      }
    }
  } else if (formation === "heavy") {
    spawnEnemy("heavy", rand(80, WIDTH - 80), -50);
    if (chance(game.zone <= 1 ? 0.18 : 0.45)) {
      spawnEnemy("scout", rand(50, WIDTH - 50), -120, { vx: -side * 45 });
      spawnEnemy("scout", rand(50, WIDTH - 50), -155, { vx: side * 45 });
    }
  } else if (formation === "ace") {
    spawnEnemy("ace", side < 0 ? WIDTH + 30 : -30, rand(-80, -24), {
      vx: side < 0 ? -92 : 92,
      vy: 74 + strength * 10
    });
  } else {
    const lane = chance(0.5) ? rand(58, 132) : rand(WIDTH - 132, WIDTH - 58);
    spawnEnemy("tank", lane, -45, { vx: 0, vy: 54 + strength * 7 });
    if (game.zone > 1 && chance(0.45)) spawnEnemy("tank", WIDTH - lane, -135, { vx: 0 });
  }
}

function updateWaves(dt) {
  game.bossTimer -= dt;
  if (game.bossActive) return;
  game.spawnTimer -= dt;
  if (game.bossTimer <= 0) {
    spawnBoss();
  } else if (game.bossTimer <= 6) {
    if (game.approach === "rush") return;
    game.approach = "rush";
    game.message = "DRONE RUSH";
    game.messageTimer = 1.35;
    // Leave a corridor between the two flights. They pass before the boss arrives.
    const gap = rand(WIDTH * 0.36, WIDTH * 0.64);
    for (let i = 0; i < difficulty.rushRows; i++) {
      for (const side of [-1, 1]) {
        spawnEnemy("dart", gap + side * (64 + i * 23), -32 - i * 68, { vx: 0, tilt: 0 });
      }
    }
  } else if (game.bossTimer <= 12 && !game.approach) {
    game.approach = "hauler";
    spawnHauler();
    game.spawnTimer = 1.8;
  } else if (game.spawnTimer <= 0) {
    spawnWave();
    const pace = clamp(1.45 - game.distance / 7800, 0.62, 1.45);
    game.spawnTimer = rand(0.68, 1.52) * pace * difficulty.waveInterval;
  }
}

function maybeDrop(enemy) {
  if (enemy.type === "dart") return;
  if (enemy.type === "hauler") return dropPickup(enemy, "overdrive");
  const early = 1 - earlyEase();
  const rates = { scout: 0.12 + early * 0.05, ace: 0.2, heavy: 0.28, tank: 0.28 };
  if (enemy.type !== "boss" && !chance(rates[enemy.type] * difficulty.drops)) return;
  const weights = [
    ["spread", 0.14],
    ["laser", 0.1],
    ["rockets", 0.14],
    ["shield", 0.12 + early * 0.04],
    ["wingmen", 0.1],
    ["bomb", 0.07],
    ["repair", player.hp < 80 ? 0.12 : 0.06],
    ["magnet", 0.07],
    ["score", 0.08]
  ];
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
  dropPickup(enemy, kind);
}

function dropPickup(enemy, kind) {
  const cell = kind === "overdrive";
  pickups.push({
    kind,
    x: enemy.x,
    y: enemy.y,
    vx: cell ? 0 : rand(-24, 24),
    vy: cell ? 54 : -34,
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

  if (player.overdrive > 0) {
    for (const side of [-1, 1]) {
      addBullet(player.x + side * 23, player.y - 12, side * 144, -535, 16, 5, "#ffda62", "arc");
    }
  }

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
    playSound("rocket");
  }
}

function addBullet(x, y, vx, vy, damage, radius, color, type) {
  const bullet = { x, y, vx, vy, damage, radius, color, type, life: 1.8 };
  if (type === "laser") bullet.hits = new Set();
  bullets.push(bullet);
}

function enemyFire(enemy) {
  if (enemy.type === "boss") return fireBoss(enemy);
  const zone = combatZone();
  const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  const speedScale = 0.78 + earlyEase() * 0.22 + Math.max(0, zone - 3) * 0.02;
  if (enemy.type === "heavy") {
    addEnemyBullet(enemy.x - 14, enemy.y + 20, angle - 0.09, 145 * speedScale, 10, "#ffb84f");
    addEnemyBullet(enemy.x + 14, enemy.y + 20, angle + 0.09, 145 * speedScale, 10, "#ffb84f");
  } else if (enemy.type === "ace") {
    addEnemyBullet(enemy.x, enemy.y + 16, angle, 190 * speedScale, 8, "#ff5f45");
    if (game.zone > 1) {
      addEnemyBullet(enemy.x, enemy.y + 16, angle - 0.22, 158 * speedScale, 8, "#ffb84f");
      addEnemyBullet(enemy.x, enemy.y + 16, angle + 0.22, 158 * speedScale, 8, "#ffb84f");
    }
  } else {
    addEnemyBullet(enemy.x, enemy.y + 15, angle, (enemy.type === "tank" ? 132 : 150) * speedScale, 8, "#ffbf58");
  }
  playSound("enemyShot");
}

function addEnemyBullet(x, y, angle, speed, radius, color) {
  speed *= difficulty.shotSpeed;
  enemyBullets.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    color,
    life: 6
  });
}

// Give the larger sprites room to clear the score and shield bars.
function canTarget(enemy) {
  const top = enemy.type === "hauler" ? 110 : enemy.type === "heavy" || enemy.type === "tank" ? 64 : 0;
  return !enemy.dead && !enemy.entering && !enemy.launch && enemy.y >= top && enemy.y <= HEIGHT && enemy.x >= 0 && enemy.x <= WIDTH;
}

function useBomb() {
  if (game.state !== "playing" || player.bombStock <= 0) return;
  player.bombStock -= 1;
  game.flash = 0.42;
  game.shake = 1;
  playSound("bomb");

  for (const bullet of enemyBullets) bullet.dead = true;
  for (const enemy of enemies) {
    if (!canTarget(enemy)) continue;
    enemy.hp -= enemy.type === "boss" ? 180 : 999;
    if (enemy.hp <= 0) {
      killEnemy(enemy);
      continue;
    }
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

  if (kind === "overdrive") {
    player.overdrive = OVERDRIVE_SECONDS;
    if (game.audio && !game.muted) {
      chirp(494, 0.06);
      chirp(988, 0.16);
    }
  } else if (kind === "spread") {
    player.weaponLevel = clamp(player.weaponLevel + 1, 1, 5);
    player.spreadTimer = Math.max(player.spreadTimer, 13);
  } else if (kind === "laser") {
    player.laserTimer = Math.max(player.laserTimer, 9);
  } else if (kind === "rockets") {
    player.rocketStock = clamp(player.rocketStock + 7, 0, 22);
  } else if (kind === "shield") {
    player.shield = clamp(player.shield + 40, 0, player.maxShield);
    player.invulnerable = Math.max(player.invulnerable, 0.35);
    playSound("shield");
  } else if (kind === "wingmen") {
    player.wingmen = clamp(player.wingmen + 1, 0, 2);
  } else if (kind === "bomb") {
    player.bombStock = clamp(player.bombStock + 1, 0, 3);
  } else if (kind === "repair") {
    player.hp = clamp(player.hp + 22, 0, player.maxHp);
  } else if (kind === "magnet") {
    player.magnetTimer = Math.max(player.magnetTimer, 12);
  } else if (kind === "score") {
    player.scoreTimer = Math.max(player.scoreTimer, 12);
  }
}

function damagePlayer(amount, x, y) {
  if (player.invulnerable > 0 || game.state !== "playing") return;
  const easedAmount = Math.max(6, amount * (0.72 + earlyEase() * 0.28) * difficulty.damage);
  const shielded = Math.min(player.shield, easedAmount);
  const hullDamage = easedAmount - shielded;
  player.shield -= shielded;
  player.shieldDelay = difficulty.shieldDelay;
  player.hp -= hullDamage;
  player.invulnerable = hullDamage > 0 ? 0.65 : 0.42;
  game.shake = Math.max(game.shake, 0.38);
  burst(x, y, hullDamage > 0 ? "#ff5a3c" : "#68e6ff", 16, 180);
  playSound(hullDamage > 0 ? "hit" : "shield");
  if (player.hp <= 0) endGame();
}

function update(dt) {
  if (game.state !== "playing" && game.state !== "gameover") return;
  game.shake = Math.max(0, game.shake - dt * 1.8);
  game.flash = Math.max(0, game.flash - dt * 1.9);
  if (game.state === "gameover") {
    updateEffects(dt);
    cleanup();
    return;
  }
  game.time += dt;
  game.distance += dt * 76;
  game.scroll += dt * (126 + game.zone * 8);
  const zone = Math.floor(game.distance / ZONE_LENGTH) + 1;
  if (zone !== game.zone) {
    game.zone = zone;
    if (!game.bossActive && game.bossTimer > 2 && game.messageTimer <= 0) {
      game.message = DISTRICTS[districtIndex()].name;
      game.messageTimer = 1.6;
    }
  }
  game.rumbleTimer = Math.max(0, game.rumbleTimer - dt);
  game.messageTimer = Math.max(0, game.messageTimer - dt);
  game.comboTimer -= dt;
  if (game.comboTimer <= 0) game.combo = Math.max(1, game.combo - dt * 0.9);

  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.spreadTimer = Math.max(0, player.spreadTimer - dt);
  player.laserTimer = Math.max(0, player.laserTimer - dt);
  player.magnetTimer = Math.max(0, player.magnetTimer - dt);
  player.scoreTimer = Math.max(0, player.scoreTimer - dt);
  player.overdrive = Math.max(0, player.overdrive - dt);
  player.afterburner = Math.max(0, player.afterburner - dt * 4);
  player.shieldDelay = Math.max(0, player.shieldDelay - dt);
  if (player.shieldDelay === 0) {
    player.shield = clamp(player.shield + dt * (game.zone <= 1 ? 6.2 : 3.8), 0, player.maxShield);
  }

  updateWaves(dt);
  updatePlayer(dt);
  firePlayer(dt);
  updateBullets(dt);
  updateEnemies(dt);
  updatePickups(dt);
  updateEffects(dt);
  updateMusic();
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

  if (pointer.id !== null) {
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
    if (!canTarget(enemy)) continue;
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
    if (enemy.dead) continue;
    if (!enemy.warning) enemy.t += dt;
    enemy.flash = Math.max(0, enemy.flash - dt * 4);
    enemy.fireTimer -= dt;

    if (enemy.type === "scout") {
      enemy.x += (enemy.vx + Math.sin(enemy.t * 4 + enemy.phase) * 48) * dt;
      enemy.y += enemy.vy * dt;
    } else if (enemy.type === "dart") {
      if (enemy.launch) {
        enemy.launch = Math.max(0, enemy.launch - dt);
        if (!enemy.launch) enemy.vx *= -0.5;
      }
      enemy.x += enemy.vx * dt;
      enemy.y += (enemy.launch ? 32 : enemy.vy) * dt;
      enemy.tilt = -enemy.vx / 230;
    } else if (enemy.type === "ace") {
      enemy.x += enemy.vx * dt;
      enemy.y += (enemy.vy + Math.sin(enemy.t * 5) * 26) * dt;
      if ((enemy.x < 35 && enemy.vx < 0) || (enemy.x > WIDTH - 35 && enemy.vx > 0)) {
        enemy.vx *= -1;
      }
    } else if (enemy.type === "boss") {
      if (!enemy.warning) moveBoss(enemy, dt);
    } else {
      if (!enemy.rail) enemy.x += (enemy.vx + Math.sin(enemy.t * 2 + enemy.phase) * 18) * dt;
      enemy.y += enemy.vy * dt;
    }

    enemy.x = clamp(enemy.x, -40, WIDTH + 40);
    if (enemy.fireTimer <= 0 && canTarget(enemy) && enemy.y < HEIGHT - 120) {
      enemy.fireTimer = enemy.fireEvery * rand(0.72, 1.25);
      enemyFire(enemy);
    }

    if (enemy.y > HEIGHT + 80 && enemy.type !== "boss") enemy.dead = true;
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
  for (const arc of arcs) arc.life -= dt;
  for (const item of explosions) item.life -= dt;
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
      if (!canTarget(enemy) || bullet.hits?.has(enemy)) continue;
      const reach = bullet.radius + enemy.radius;
      if (dist2(bullet, enemy) <= reach * reach) {
        enemy.hp -= bullet.damage;
        enemy.flash = 0.18;
        if (bullet.hits) bullet.hits.add(enemy);
        else bullet.dead = true;
        if (bullet.type === "rocket") {
          burst(bullet.x, bullet.y, "#ff8a4d", 18, 170);
          splashDamage(bullet.x, bullet.y, 70, 26);
          game.shake = Math.max(game.shake, 0.18);
        } else {
          for (let i = 0; i < 3; i++) {
            const chip = spark(bullet.x, bullet.y, bullet.color, 0.18);
            chip.vx *= 5;
            particles.push(chip);
          }
        }
        if (enemy.hp <= 0) {
          killEnemy(enemy);
          if (player.overdrive > 0) chainStrike(enemy);
        } else playSound("impact");
        if (bullet.dead) break;
      }
    }
  }

  for (const bullet of enemyBullets) {
    if (bullet.dead) continue;
    const reach = bullet.radius + player.radius;
    if (dist2(bullet, player) <= reach * reach) {
      bullet.dead = true;
      damagePlayer(14, bullet.x, bullet.y);
      if (game.state === "gameover") return;
    }
  }

  for (const enemy of enemies) {
    if (enemy.type === "boss" || !canTarget(enemy)) continue;
    const reach = enemy.radius + player.radius;
    if (dist2(enemy, player) <= reach * reach) {
      enemy.hp = 0;
      killEnemy(enemy);
      damagePlayer(enemy.type === "heavy" ? 28 : 18, enemy.x, enemy.y);
      if (game.state === "gameover") return;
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

function chainStrike(from) {
  for (let hop = 0; hop < 2; hop++) {
    const target = nearestEnemy(from.x, from.y, 120);
    if (!target) break;
    arcs.push({ x: from.x, y: from.y, endX: target.x, endY: target.y, life: 0.18 });
    target.hp -= 18;
    target.flash = 0.22;
    if (target.hp > 0) break;
    killEnemy(target);
    from = target;
  }
}

function splashDamage(x, y, radius, damage) {
  const rr = radius * radius;
  for (const enemy of enemies) {
    if (!canTarget(enemy)) continue;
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
  game.kills += 1;
  addScore(enemy.score, enemy.x, enemy.y);
  maybeDrop(enemy);
  burst(enemy.x, enemy.y, enemy.type === "boss" ? "#ffcf62" : "#e65a3c", enemy.type === "boss" ? 78 : 26, enemy.type === "boss" ? 360 : 220);
  playSound(enemy.type === "boss" ? "bomb" : "boom");
  game.shake = Math.max(game.shake, enemy.type === "boss" ? 1 : 0.28);
  if (enemy.type === "boss") {
    game.bossActive = false;
    game.bosses += 1;
    game.approach = null;
    game.bossTimer = Math.max(game.bossTimer, 15);
    game.message = `${enemy.name || "BOSS"} DOWN`;
    game.messageTimer = 2.2;
    player.bombStock = clamp(player.bombStock + 1, 0, 3);
  } else {
    if (enemy.type === "hauler") {
      // Separate before arming so a single rocket, bomb or ram cannot hit them twice.
      for (const side of [-1, 1]) {
        spawnEnemy("dart", enemy.x + side * 36, enemy.y, { vx: side * 106, launch: 0.36 });
      }
    }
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
  explosions.push({ x, y, life: 0.5, color });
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
  removeDead(arcs);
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

function updateGraphicsStatus() {
  canvas.dataset.graphics = [
    generatedGraphics.atlas.loaded ? "atlas" : "",
    generatedGraphics.battlefield.loaded ? "battlefield" : ""
  ].filter(Boolean).join(",");
}

function setIfChanged(target, key, value) {
  if (target[key] !== value) target[key] = value;
}

let lastBadges = "";

function updateHud() {
  setIfChanged(scoreValue, "textContent", padScore(game.score));
  setIfChanged(zoneValue, "textContent", String(game.zone).padStart(2, "0"));
  setIfChanged(hullBar.style, "width", `${clamp(player.hp / player.maxHp * 100, 0, 100)}%`);
  setIfChanged(shieldBar.style, "width", `${clamp(player.shield / player.maxShield * 100, 0, 100)}%`);
  setIfChanged(canvas.dataset, "state", game.state);
  setIfChanged(canvas.dataset, "zone", String(game.zone));
  setIfChanged(canvas.dataset, "shield", String(Math.round(player.shield)));
  const boss = enemies.find(enemy => enemy.type === "boss" && !enemy.dead);
  setIfChanged(canvas.dataset, "boss", boss?.bossKind || "");
  setIfChanged(bombButton, "textContent", player.bombStock > 0 ? `B${player.bombStock}` : "B");
  setIfChanged(bombButton, "disabled", player.bombStock <= 0 || game.state !== "playing");

  const active = [];
  if (player.weaponLevel > 1) active.push(`LV${player.weaponLevel}`);
  if (player.spreadTimer > 0) active.push(`SPR ${Math.ceil(player.spreadTimer)}`);
  if (player.laserTimer > 0) active.push(`LSR ${Math.ceil(player.laserTimer)}`);
  if (player.rocketStock > 0) active.push(`RKT ${player.rocketStock}`);
  if (player.wingmen > 0) active.push(`WNG ${player.wingmen}`);
  if (player.magnetTimer > 0) active.push(`MAG ${Math.ceil(player.magnetTimer)}`);
  if (player.overdrive > 0) active.push(`×3 · ${Math.ceil(player.overdrive)}s`);
  else if (player.scoreTimer > 0) active.push("X2");
  if (game.combo > 1.08) active.push(`X${game.combo.toFixed(1)}`);
  const labels = active.join("|");
  if (labels !== lastBadges) {
    badges.innerHTML = active.map(text => `<span class="badge">${text}</span>`).join("");
    lastBadges = labels;
  }
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (game.shake > 0) {
    ctx.translate(rand(-8, 8) * game.shake, rand(-8, 8) * game.shake);
  }
  drawBackground();
  drawIndustry();
  drawWrecks();
  for (const enemy of enemies) {
    if (enemy.warning) drawBossWarning(enemy);
  }
  drawPickups();
  drawBullets();
  drawEnemies();
  drawPlayer();
  drawEffects();
  drawMessages();
  ctx.restore();
  drawOverlay();
}

function drawAtlasFrame(name, cx, cy, width, height, options = {}) {
  const frame = atlasFrames[name];
  const atlas = generatedGraphics.atlas;
  if (!frame || !atlas.loaded) return false;

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (options.rotate) ctx.rotate(options.rotate);
  if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;
  ctx.drawImage(
    atlas.image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    -width / 2,
    -height / 2,
    width,
    height
  );
  ctx.restore();
  return true;
}

function drawAtlasFrameAt(name, x, y, width, height, options = {}) {
  const frame = atlasFrames[name];
  const atlas = generatedGraphics.atlas;
  if (!frame || !atlas.loaded) return false;

  ctx.save();
  if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;
  ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, x, y, width, height);
  ctx.restore();
  return true;
}

function drawBackground() {
  const battlefield = generatedGraphics.battlefield;
  if (battlefield.loaded) {
    const tileHeight = WIDTH * battlefield.image.height / battlefield.image.width;
    const offset = game.scroll % tileHeight;
    for (let y = -tileHeight + offset; y < HEIGHT + tileHeight; y += tileHeight) {
      ctx.drawImage(battlefield.image, 0, y, WIDTH, tileHeight);
    }
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#070807";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
    return;
  }

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#202832");
  sky.addColorStop(0.32, "#303627");
  sky.addColorStop(0.68, "#20241d");
  sky.addColorStop(1, "#131514");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawCloudLayer(game.scroll * 0.14, "#2b302d", 0.38, 50, 0.42);
  drawCloudLayer(game.scroll * 0.3, "#666047", 0.22, 78, 0.3);
  drawCloudLayer(game.scroll * 0.58, "#161818", 0.2, 26, 0.9);

  const offset = game.scroll % 96;
  for (let y = -96 + offset; y < HEIGHT + 96; y += 96) {
    drawGroundBand(y);
  }

  const roadX = WIDTH / 2 + Math.sin(game.scroll * 0.002) * 32;
  ctx.fillStyle = "rgba(8, 9, 8, 0.22)";
  ctx.fillRect(roadX - 44, 0, 88, HEIGHT);
  ctx.fillStyle = "#20201d";
  ctx.fillRect(roadX - 28, 0, 56, HEIGHT);
  ctx.fillStyle = "#111312";
  ctx.fillRect(roadX - 32, 0, 4, HEIGHT);
  ctx.fillRect(roadX + 28, 0, 4, HEIGHT);
  ctx.fillStyle = "#393527";
  for (let y = -40 + (game.scroll % 64); y < HEIGHT; y += 64) {
    ctx.fillRect(roadX - 4, y, 8, 30);
  }

  for (let y = -60 + (game.scroll * 1.2 % 120); y < HEIGHT + 50; y += 120) {
    ctx.fillStyle = "#39382a";
    ctx.fillRect(18, y, 64, 16);
    ctx.fillRect(WIDTH - 82, y + 42, 64, 16);
    ctx.fillStyle = "#151515";
    ctx.fillRect(24, y + 4, 52, 4);
    ctx.fillRect(WIDTH - 76, y + 46, 52, 4);
  }

  drawTrenches();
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
  ctx.fillStyle = "#293024";
  ctx.fillRect(0, y, WIDTH, 96);
  ctx.fillStyle = "#3c3f2d";
  ctx.fillRect(0, y + 12, 70, 10);
  ctx.fillRect(WIDTH - 116, y + 22, 116, 12);
  ctx.fillStyle = "#6b5738";
  ctx.fillRect(88, y + 36, 62, 12);
  ctx.fillRect(WIDTH - 154, y + 58, 44, 14);
  ctx.fillStyle = "#171817";
  for (let x = 8; x < WIDTH; x += 48) {
    ctx.fillRect(x, y + 78, 24, 5);
  }
  ctx.fillStyle = "#7b392d";
  if (Math.floor(y / 96 + game.zone) % 3 === 0) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.26)";
    ctx.fillRect(28, y + 39, 26, 23);
    ctx.fillRect(WIDTH - 48, y + 36, 28, 26);
    ctx.fillStyle = "#7b392d";
    ctx.fillRect(24, y + 35, 24, 22);
    ctx.fillRect(WIDTH - 52, y + 32, 26, 25);
    ctx.fillStyle = "#c4863d";
    ctx.fillRect(29, y + 28, 8, 7);
    ctx.fillRect(WIDTH - 45, y + 25, 8, 7);
  }
}

function drawTrenches() {
  const offset = game.scroll * 1.7 % 78;
  for (let y = -78 + offset; y < HEIGHT + 78; y += 78) {
    ctx.fillStyle = "#171918";
    ctx.fillRect(56, y + 10, 88, 8);
    ctx.fillRect(WIDTH - 146, y + 46, 92, 8);
    ctx.fillStyle = "#74613d";
    ctx.fillRect(58, y + 8, 24, 4);
    ctx.fillRect(WIDTH - 96, y + 44, 26, 4);
    if (Math.floor((y + game.zone * 17) / 78) % 4 === 0) {
      ctx.fillStyle = "#c25937";
      ctx.fillRect(70, y - 6, 10, 9);
      ctx.fillStyle = "#ffc76d";
      ctx.fillRect(73, y - 10, 4, 4);
    }
  }
}

function drawPlayer() {
  if (game.state === "gameover") return;
  if (player.overdrive > 0) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.beginPath();
    ctx.arc(0, 0, 45, -TAU / 4, TAU * (player.overdrive / OVERDRIVE_SECONDS - 0.25));
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#1c100c";
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffda62";
    ctx.stroke();
    ctx.restore();
  }
  const flicker = player.invulnerable > 0 && Math.floor(game.time * 18) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#030303";
  ctx.fillRect(Math.round(player.x - 33), Math.round(player.y + 28), 66, 12);
  ctx.restore();

  const tilt = clamp(
    pointer.id !== null
      ? (pointer.x - player.x) / 120
      : ((keys.has("ArrowRight") || keys.has("KeyD")) - (keys.has("ArrowLeft") || keys.has("KeyA"))) * 0.16,
    -0.22,
    0.22
  );

  if (player.overdrive > 0) {
    const heat = 24 + Math.sin(game.time * 38) * 7;
    for (const side of [-1, 1]) {
      drawAtlasFrame("muzzle", player.x + side * 8, player.y + 44, 18, heat * 1.6);
    }
  }
  if (!drawAtlasFrame("player", player.x, player.y - 2, 78, 108, { rotate: tilt, alpha: flicker ? 0.48 : 1 })) {
    ctx.save();
    ctx.translate(Math.round(player.x), Math.round(player.y));
    ctx.rotate(tilt);
    drawSprite("player", palettes.player, -26, -30, 4);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(player.x), Math.round(player.y));
  if (player.shield > 0) {
    const shieldAlpha = 0.16 + player.shield / player.maxShield * 0.28 + Math.sin(game.time * 10) * 0.04;
    drawAtlasFrame("shieldOrb", 0, -2, 78, 74, { alpha: shieldAlpha });
  }
  if (player.wingmen > 0) {
    for (let i = 0; i < player.wingmen; i += 1) {
      const offset = i === 0 ? -42 : 42;
      if (!drawAtlasFrame("drone", offset, -2 + Math.sin(game.time * 6 + i) * 4, 42, 48)) {
        drawSprite("drone", palettes.player, offset - 10, -6 + Math.sin(game.time * 6 + i) * 4, 4);
      }
    }
  }
  ctx.restore();
}

function drawCell() {
  ctx.fillStyle = "#20160c";
  ctx.fillRect(-14, -17, 28, 34);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffbd42";
  ctx.strokeRect(-14, -17, 28, 34);
  ctx.fillStyle = "#fff198";
  ctx.beginPath();
  ctx.moveTo(-2, -13);
  ctx.lineTo(-10, 3);
  ctx.lineTo(-2, 3);
  ctx.lineTo(-5, 14);
  ctx.lineTo(10, -3);
  ctx.lineTo(2, -3);
  ctx.lineTo(8, -13);
  ctx.fill();
}

function drawHauler() {
  if (!drawAtlasFrame("bossCarrier", 0, 0, 112, 80, { rotate: Math.PI })) {
    drawSprite("heavy", palettes.heavy, -38, -24, 7);
  }
  for (const side of [-1, 1]) {
    const x = side * 36;
    ctx.fillStyle = "#1b1511";
    ctx.fillRect(x - 9, -25, 18, 48);
    ctx.fillStyle = "#b95c1d";
    ctx.fillRect(x - 7, -23, 14, 43);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#24211e" : "#f1b04c";
      ctx.fillRect(x - 6 + i * 3, -21, 3, 5);
    }
    drawSprite("dart", palettes.dart, x - 15, -15, 2);
  }
  drawAtlasFrame("crate", 0, 0, 48, 54);
  drawCell();
}

function drawEnemies() {
  for (const enemy of enemies) {
    ctx.save();
    ctx.globalAlpha = enemy.type === "boss" ? 0.3 : 0.2;
    ctx.fillStyle = "#020202";
    ctx.fillRect(
      Math.round(enemy.x - enemy.radius * 0.75),
      Math.round(enemy.y + enemy.radius * 0.8),
      Math.round(enemy.radius * 1.5),
      Math.max(4, Math.round(enemy.radius * 0.28))
    );
    ctx.globalAlpha = 1;
    ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
    if (enemy.type === "boss") {
      drawBoss(enemy);
    } else if (enemy.type === "hauler") {
      drawHauler();
    } else if (enemy.type === "dart") {
      ctx.rotate(enemy.tilt);
      drawSprite("dart", palettes.dart, -15, -16, 2);
    } else {
      const bank = enemy.type === "ace" ? -Math.sign(enemy.vx) * 0.56 : enemy.tilt;
      ctx.save();
      ctx.rotate(bank + Math.sin(enemy.t * 2) * 0.03);
      const sizes = {
        scout: [48, 66],
        heavy: [78, 90],
        ace: [52, 72],
        tank: [58, 74]
      };
      const [assetWidth, assetHeight] = sizes[enemy.type] || [48, 64];
      if (!drawAtlasFrame(enemy.type, 0, 0, assetWidth, assetHeight, { rotate: Math.PI })) {
        const scale = enemy.type === "heavy" ? 5 : enemy.type === "tank" ? 5 : 4;
        const sprite = sprites[enemy.sprite];
        const w = sprite[0].length * scale;
        const h = sprite.length * scale;
        drawSprite(enemy.sprite, palettes[enemy.palette], -w / 2, -h / 2, scale);
      }
      ctx.restore();
    }

    if (enemy.flash > 0) {
      const size = enemy.radius * 2;
      drawAtlasFrame("muzzle", 0, 0, size, size, { alpha: enemy.flash * 3 });
    }

    if (enemy.entering) {
      drawAtlasFrame("shieldOrb", 0, 0, 212, 176, { alpha: 0.52 });
    } else if (enemy.type === "boss") {
      drawBossArmor(enemy);
    } else if (enemy.hp < enemy.maxHp) {
      const width = enemy.radius * 2;
      const barY = -enemy.radius - 16;
      ctx.fillStyle = "#101010";
      ctx.fillRect(-width / 2, barY, width, 5);
      ctx.fillStyle = "#f1b84c";
      ctx.fillRect(-width / 2, barY, width * clamp(enemy.hp / enemy.maxHp, 0, 1), 5);
    }
    ctx.restore();
  }
}

function drawBoss(enemy) {
  const frame = {
    gunship: "bossGunship",
    carrier: "bossCarrier",
    dreadnought: "bossDreadnought"
  }[enemy.bossKind] || "bossDreadnought";
  const size = {
    gunship: [172, 130],
    carrier: [186, 152],
    dreadnought: [174, 138]
  }[enemy.bossKind] || [174, 138];
  if (drawAtlasFrame(frame, 0, 0, size[0], size[1], { rotate: Math.PI })) return;

  const heat = 8 + Math.sin(game.time * 24) * 4;
  if (enemy.bossKind === "gunship") {
    ctx.fillStyle = "#111317";
    ctx.fillRect(-92, -18, 184, 42);
    ctx.fillStyle = "#4d5960";
    ctx.fillRect(-66, -40, 132, 66);
    ctx.fillStyle = "#87938e";
    ctx.fillRect(-40, -55, 80, 42);
    ctx.fillStyle = "#272b2d";
    ctx.fillRect(-88, 20, 34, 30);
    ctx.fillRect(54, 20, 34, 30);
    ctx.fillStyle = "#b74434";
    ctx.fillRect(-74, -7, 26, 18);
    ctx.fillRect(48, -7, 26, 18);
    ctx.fillStyle = "#f0cf76";
    ctx.fillRect(-10, -38, 20, 10);
    ctx.fillStyle = "#ff7041";
    ctx.fillRect(-78, 49, 14, heat);
    ctx.fillRect(64, 49, 14, heat);
    return;
  }

  if (enemy.bossKind === "carrier") {
    ctx.fillStyle = "#101111";
    ctx.fillRect(-86, -35, 172, 74);
    ctx.fillStyle = "#505640";
    ctx.fillRect(-72, -56, 144, 90);
    ctx.fillStyle = "#79835b";
    ctx.fillRect(-48, -70, 96, 46);
    ctx.fillStyle = "#24251f";
    ctx.fillRect(-36, -24, 72, 30);
    ctx.fillStyle = "#b28b46";
    ctx.fillRect(-12, -62, 24, 12);
    ctx.fillStyle = "#76342a";
    ctx.fillRect(-78, 8, 34, 24);
    ctx.fillRect(44, 8, 34, 24);
    ctx.fillStyle = "#131518";
    ctx.fillRect(-108, -4, 42, 24);
    ctx.fillRect(66, -4, 42, 24);
    ctx.fillStyle = "#ff7041";
    ctx.fillRect(-54, 36, 12, heat);
    ctx.fillRect(42, 36, 12, heat);
    return;
  }

  ctx.fillStyle = "#141415";
  ctx.fillRect(-74, -27, 148, 56);
  ctx.fillStyle = "#5b684f";
  ctx.fillRect(-60, -44, 120, 76);
  ctx.fillStyle = "#8c9b6a";
  ctx.fillRect(-42, -58, 84, 58);
  ctx.fillStyle = "#222422";
  ctx.fillRect(-21, -64, 42, 20);
  ctx.fillStyle = "#c8a453";
  ctx.fillRect(-12, -32, 24, 21);
  ctx.fillStyle = "#742b24";
  ctx.fillRect(-66, -11, 25, 19);
  ctx.fillRect(41, -11, 25, 19);
  ctx.fillStyle = "#0d0e10";
  ctx.fillRect(-92, 6, 36, 19);
  ctx.fillRect(56, 6, 36, 19);
  ctx.fillStyle = "#e8d68a";
  ctx.fillRect(-5, -27, 10, 8);
  for (let i = -1; i <= 1; i += 2) {
    ctx.fillStyle = "#17181a";
    ctx.fillRect(i * 44 - 8, 22, 16, 34);
    ctx.fillStyle = "#ed6d3d";
    ctx.fillRect(i * 44 - 5, 54, 10, heat);
  }
}

function drawBullets() {
  for (const bullet of bullets) {
    ctx.save();
    ctx.translate(Math.round(bullet.x), Math.round(bullet.y));
    ctx.fillStyle = bullet.color;
    ctx.rotate(Math.atan2(bullet.vx, -bullet.vy));
    if (bullet.type === "arc") {
      ctx.fillStyle = "#ffb92248";
      ctx.fillRect(-5, -12, 10, 44);
      ctx.fillStyle = bullet.color;
      ctx.fillRect(-3, -14, 6, 30);
      ctx.fillStyle = "#fffbe1";
      ctx.fillRect(-2, -14, 4, 22);
    } else if (bullet.type === "laser") {
      if (!drawAtlasFrame("playerBullet", 0, -4, 18, 42)) {
        ctx.fillRect(-2, -18, 4, 26);
        ctx.fillStyle = "#efffff";
        ctx.fillRect(-1, -18, 2, 20);
      }
    } else if (bullet.type === "rocket") {
      if (!drawAtlasFrame("rocket", 0, 0, 20, 48)) {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "#ffb45e";
        ctx.fillRect(-2, 8, 4, 18);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#1a1714";
        ctx.fillRect(-4, -10, 8, 16);
        ctx.fillStyle = bullet.color;
        ctx.fillRect(-3, -13, 6, 8);
        ctx.fillStyle = "#ffd66b";
        ctx.fillRect(-2, 6, 4, 7);
      }
    } else {
      if (!drawAtlasFrame("playerBullet", 0, -2, 12, 28)) {
        ctx.globalAlpha = 0.35;
        ctx.fillRect(-1, 4, 2, 22);
        ctx.globalAlpha = 1;
        ctx.fillRect(-2, -10, 4, 16);
        ctx.fillStyle = "#fff2a6";
        ctx.fillRect(-1, -12, 2, 7);
      }
    }
    ctx.restore();
  }

  for (const bullet of enemyBullets) {
    ctx.save();
    ctx.translate(Math.round(bullet.x), Math.round(bullet.y));
    ctx.rotate(Math.atan2(bullet.vx, -bullet.vy));
    if (!drawAtlasFrame("enemyBullet", 0, 0, 13, 27)) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = bullet.color;
      ctx.fillRect(-2, -2, 4, 18);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#0c0908";
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = bullet.color;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = "#ffe2a0";
      ctx.fillRect(-1, -1, 2, 2);
    }
    ctx.restore();
  }
}

function drawPickups() {
  for (const pickup of pickups) {
    const power = POWERUPS[pickup.kind];
    const pulse = 1 + Math.sin(pickup.t * 8) * 0.08;
    const frame = {
      spread: "crate",
      laser: "playerBullet",
      rockets: "rocketPickup",
      shield: "shieldOrb",
      wingmen: "drone",
      bomb: "bombPickup",
      repair: "repair",
      magnet: "shieldOrb",
      score: "crate"
    }[pickup.kind] || "crate";
    const size = {
      playerBullet: [18, 42],
      rocketPickup: [26, 52],
      shieldOrb: [42, 40],
      drone: [32, 36],
      bombPickup: [30, 44],
      repair: [38, 34],
      crate: [36, 36]
    }[frame] || [36, 36];

    ctx.save();
    ctx.translate(Math.round(pickup.x), Math.round(pickup.y));
    ctx.scale(pulse, pulse);
    ctx.globalAlpha = pickup.life < 2 ? 0.45 + Math.sin(game.time * 20) * 0.35 : 1;
    ctx.fillStyle = "rgba(255, 236, 160, 0.16)";
    ctx.fillRect(-22, -22, 44, 44);
    if (pickup.kind === "overdrive") {
      drawCell();
    } else if (!drawAtlasFrame(frame, 0, 0, size[0], size[1])) {
      drawSprite("power", palettes[power.palette], -18, -18, 6);
    }
    ctx.strokeStyle = power.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(-22, -22, 44, 44);
    ctx.restore();
  }
}

function drawWrecks() {
  for (const item of wrecks) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.spin);
    ctx.globalAlpha = clamp(item.life, 0, 1);
    if (!drawAtlasFrame("smoke", 0, 0, 34, 28)) {
      ctx.fillStyle = "#111111";
      ctx.fillRect(-10, -8, 20, 16);
      ctx.fillStyle = item.color;
      ctx.fillRect(-8, -6, 16, 10);
      ctx.fillStyle = "#f08a3f";
      ctx.fillRect(-3, 6, 6, 8);
    }
    ctx.restore();
  }
}

function drawEffects() {
  for (const item of particles) {
    const alpha = clamp(item.life / item.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    if (!drawAtlasFrameAt("muzzle", Math.round(item.x), Math.round(item.y), item.size * 3, item.size * 3, { alpha: alpha * 0.75 })) {
      ctx.fillStyle = item.color;
      ctx.fillRect(Math.round(item.x), Math.round(item.y), item.size, item.size);
    }
    ctx.globalAlpha = 1;
  }

  for (const item of explosions) {
    const alpha = clamp(item.life / 0.5, 0, 1);
    const radius = (1 - alpha) * 46 + 8;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!drawAtlasFrame("explosion", item.x, item.y, radius * 2.2, radius * 2.2)) {
      ctx.fillStyle = item.color;
      ctx.fillRect(item.x - radius, item.y - radius * 0.45, radius * 2, radius * 0.9);
      ctx.fillStyle = "#fff0a6";
      ctx.fillRect(item.x - radius * 0.38, item.y - radius * 0.32, radius * 0.76, radius * 0.64);
    }
    ctx.restore();
  }

  for (const arc of arcs) {
    ctx.save();
    ctx.globalAlpha = arc.life / 0.18;
    ctx.beginPath();
    ctx.moveTo(arc.x, arc.y);
    for (let i = 1; i < 8; i++) {
      const bend = Math.sin(i * 4 + arc.life * 60) * 7;
      ctx.lineTo(arc.x + (arc.endX - arc.x) * i / 8 + bend, arc.y + (arc.endY - arc.y) * i / 8 - bend);
    }
    ctx.lineTo(arc.endX, arc.endY);
    ctx.strokeStyle = "#ffb22b";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#fff9dc";
    ctx.lineWidth = 2;
    ctx.stroke();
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
  const size = game.message.length > 14 ? 34 : 44;
  ctx.font = `${size}px Impact, sans-serif`;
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
  if (game.bossActive && game.state === "playing" && enemies.some(enemy => enemy.entering)) {
    const flash = Math.floor(game.time * 9) % 2 === 0;
    ctx.globalAlpha = flash ? 0.24 : 0.08;
    ctx.fillStyle = "#b73728";
    ctx.fillRect(0, 0, WIDTH, 22);
    ctx.fillRect(0, HEIGHT - 22, WIDTH, 22);
    ctx.fillStyle = "#ffdd8c";
    ctx.font = "18px Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WARNING", WIDTH / 2, 12);
    ctx.fillText("WARNING", WIDTH / 2, HEIGHT - 12);
  }
  if (game.rumbleTimer > 0) {
    ctx.globalAlpha = clamp(game.rumbleTimer / 2.2, 0, 0.26);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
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

function updatePointer(event) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  pointer.x = x / rect.width * WIDTH;
  pointer.y = y / rect.height * HEIGHT;
  touchReticle.style.left = `${x}px`;
  touchReticle.style.top = `${y}px`;
}

function stopSteering() {
  if (pointer.id !== null && canvas.hasPointerCapture(pointer.id)) {
    canvas.releasePointerCapture(pointer.id);
  }
  pointer.id = null;
  touchReticle.classList.remove("active");
}

function clearInput() {
  keys.clear();
  stopSteering();
}

// Keep combat at 60 steps per second regardless of the display refresh rate.
const tickAt = ms => Math.floor(ms * 60 / 1000);
let lastTick;
let frameId;

function startLoop() {
  cancelAnimationFrame(frameId);
  lastTick = tickAt(performance.now());
  frameId = requestAnimationFrame(frame);
}

function frame(now) {
  const tick = tickAt(now);
  // Catch up at most 100 ms after a stall.
  const steps = Math.min(tick - lastTick, 6);
  if (steps > 0) {
    lastTick = tick;
    for (let i = 0; i < steps; i++) update(1 / 60);
    draw();
  }
  if (game.state === "playing" || game.shake || game.flash ||
      explosions.length || particles.length || floatText.length || wrecks.length) {
    frameId = requestAnimationFrame(frame);
  }
}

window.addEventListener("keydown", event => {
  if (event.target instanceof HTMLAnchorElement) return;
  if (event.target instanceof HTMLInputElement && event.code !== "Enter") return;
  if (event.target instanceof HTMLButtonElement && (event.code === "Space" || event.code === "Enter")) {
    if (event.repeat) event.preventDefault();
    return;
  }
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (event.repeat) return;
  if (game.state === "playing") keys.add(event.code);
  if (event.code === "KeyP" || event.code === "Escape") setPaused();
  if (event.code === "KeyB" || event.code === "KeyX" || event.code === "Space") useBomb();
  if (event.code === "Enter" && (game.state === "menu" || game.state === "gameover")) {
    startAudio();
    resetGame();
  }
});

window.addEventListener("keyup", event => {
  keys.delete(event.code);
});

canvas.addEventListener("pointerdown", event => {
  if (game.state !== "playing" || pointer.id !== null) return;
  startAudio();
  pointer.id = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  updatePointer(event);
  touchReticle.classList.add("active");
});

canvas.addEventListener("pointermove", event => {
  if (event.pointerId === pointer.id) updatePointer(event);
});

for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(name, event => {
    if (event.pointerId === pointer.id) stopSteering();
  });
}

startButton.addEventListener("click", () => {
  startAudio();
  resetGame();
});

restartButton.addEventListener("click", () => {
  startAudio();
  resetGame();
});

pauseButton.addEventListener("click", () => {
  setPaused();
});

muteButton.addEventListener("click", () => {
  game.muted = !game.muted;
  muteButton.textContent = game.muted ? "OFF" : "SND";
  if (!game.muted) startAudio();
  if (game.master && game.audio) {
    game.master.gain.setTargetAtTime(game.muted ? 0 : 1, game.audio.currentTime, 0.02);
  }
});

bombButton.addEventListener("click", () => {
  startAudio();
  useBomb();
});

const launchParams = new URLSearchParams(window.location ? window.location.search : "");
if (launchParams.has("demo")) {
  window.setTimeout(() => {
    resetGame();
    if (launchParams.has("boss")) {
      spawnBoss();
      updateHud();
    }
  }, 120);
}

window.addEventListener("blur", () => {
  if (game.state === "playing") setPaused(true);
});

if (window.OfflineAudioContext) {
  const decoder = new OfflineAudioContext(1, 1, 44100);
  for (const sound of Object.values(sounds)) loadSound(decoder, sound);
}

updateGraphicsStatus();
updateHud();
frameId = requestAnimationFrame(draw);
