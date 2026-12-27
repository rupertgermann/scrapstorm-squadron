"use strict";

function spawnBoss() {
  const zone = combatZone();
  const bossDeck = [
    {
      bossKind: "dreadnought",
      name: "IRONCLAD ACE",
      hp: 650 + zone * 150,
      radius: 64,
      fireEvery: 0.72
    },
    {
      bossKind: "gunship",
      name: "CINDER GUNSHIP",
      hp: 570 + zone * 135,
      radius: 58,
      fireEvery: 0.48
    },
    {
      bossKind: "carrier",
      name: "MULE CARRIER",
      hp: 760 + zone * 170,
      radius: 68,
      fireEvery: 0.86
    }
  ];
  const spec = bossDeck[game.bosses % bossDeck.length];
  game.bossActive = true;
  game.bossTimer = 42 + zone * 2;
  game.message = spec.name;
  game.messageTimer = 2.6;
  game.shake = 0.75;
  game.rumbleTimer = 2.2;
  enemyBullets.length = 0;
  spawnEnemy("boss", WIDTH / 2, -120, { vx: 0, vy: 96, entering: true, ...spec });
  playSound("boss");
}

function moveBoss(enemy, dt) {
  enemy.y += enemy.vy * dt;
  const targetY = enemy.bossKind === "carrier" ? 148 : 132;
  if (enemy.entering && enemy.y >= targetY) {
    enemy.y = targetY;
    enemy.vy = 0;
    enemy.entering = false;
  }
  if (enemy.bossKind === "gunship") {
    enemy.x = WIDTH / 2 + Math.sin(enemy.t * 1.25) * 106;
    if (!enemy.entering) enemy.y += Math.sin(enemy.t * 2.2) * 8 * dt;
  } else if (enemy.bossKind === "carrier") {
    enemy.x = WIDTH / 2 + Math.sin(enemy.t * 0.62) * 78;
  } else {
    enemy.x = WIDTH / 2 + Math.sin(enemy.t * 0.9) * 98;
  }
}

// Lock the gun positions and bearings once. The warning and the shots use the same paths.
function bossLanes(enemy) {
  const { x, y, bossKind } = enemy;
  const down = Math.PI / 2;
  if (bossKind === "gunship") {
    // Both wing batteries fire across the nose at two different angles.
    return [-1, 1].flatMap(side => [0.23, 0.46].map(angle => ({
      x: x + side * 56, y: y + 38, angle: down + side * angle
    })));
  }
  if (bossKind === "carrier") {
    // Leave the flight deck's center line open between the two fans.
    return [-3, -2, -1, 1, 2, 3].map(i => ({
      x: x + i * 18, y: y + 46, angle: down - i * 0.2
    }));
  }
  const aim = Math.atan2(player.y - y - 50, player.x - x);
  return [-66, 0, 66].map(dx => ({ x: x + dx, y: y + 50, angle: aim }));
}

function fireBoss(enemy) {
  const { x, y, bossKind, volley } = enemy;
  const zone = combatZone();
  const pressure = 0.82 + earlyEase() * 0.18 + zone * 0.04;
  const base = Math.atan2(player.y - y, player.x - x);

  if (enemy.warning) {
    const speed = bossKind === "carrier" ? 155 : 215;
    for (const lane of enemy.warning) {
      addEnemyBullet(lane.x, lane.y, lane.angle, speed * pressure, 10, "#ff743e");
      if (bossKind === "dreadnought") {
        addEnemyBullet(lane.x, lane.y, lane.angle, 145 * pressure, 9, "#ffce63");
      }
    }
    enemy.warning = null;
    enemy.nextSalvo = volley + 5;
  } else if (enemy.hp <= enemy.maxHp / 2 && volley >= (enemy.nextSalvo ?? 0)) {
    enemy.warning = bossLanes(enemy);
    enemy.fireTimer = 1.05;
    playSound("boss");
    return;
  } else if (bossKind === "gunship") {
    const sweep = base + Math.sin(enemy.t * 2.8) * 0.35;
    addEnemyBullet(x - 36, y + 38, sweep - 0.18, 180 * pressure, 10, "#ff7f4f");
    addEnemyBullet(x, y + 44, sweep, 205 * pressure, 9, "#ffd368");
    addEnemyBullet(x + 36, y + 38, sweep + 0.18, 180 * pressure, 10, "#ff7f4f");
  } else {
    if (bossKind === "carrier" && volley % 4 === 0) {
      for (const side of [-1, 1]) {
        spawnEnemy("scout", x + side * 58, y + 18, {
          vx: side * 45, vy: 92 + zone * 5, fireTimer: 1.6, hp: 12 + zone * 2
        });
      }
    }
    if (volley % 4 === 0) {
      for (let i = -2; i <= 2; i += 1) {
        addEnemyBullet(x + i * 14, y + 46, base + i * 0.15, 145 * pressure, 11, "#ffce63");
      }
    } else if (volley % 4 === 2) {
      const spokes = bossKind === "dreadnought" ? 14 : 10;
      for (let i = 0; i < spokes; i += 1) {
        addEnemyBullet(x, y + 30, i / spokes * TAU + game.time * 0.35, 98 * pressure, 8, "#ee6045");
      }
    } else {
      addEnemyBullet(x - 48, y + 34, base - 0.1, 185 * pressure, 13, "#f06442");
      addEnemyBullet(x + 48, y + 34, base + 0.1, 185 * pressure, 13, "#f06442");
    }
  }
  enemy.volley += 1;
  playSound("enemyShot");
}

function drawBossWarning(enemy) {
  if (!enemy.warning) return;
  ctx.save();
  ctx.beginPath();
  for (const { x, y, angle } of enemy.warning) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * 1000, y + Math.sin(angle) * 1000);
  }
  ctx.lineWidth = 19;
  ctx.strokeStyle = "rgba(255,73,20,0.2)";
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = enemy.fireTimer < 0.25 ? "#fff3c2" : "#ffa447";
  ctx.setLineDash([11, 9]);
  ctx.lineDashOffset = enemy.fireTimer * 80;
  ctx.stroke();
  ctx.restore();
}

function drawBossArmor(enemy) {
  const hp = clamp(enemy.hp / enemy.maxHp, 0, 1);
  const y = enemy.radius + 10;
  ctx.save();
  ctx.globalAlpha = 1;
  if (enemy.warning) {
    const size = 14 + (1 - enemy.fireTimer) * 22;
    for (const lane of enemy.warning) {
      drawAtlasFrame("muzzle", lane.x - enemy.x, lane.y - enemy.y, size, size);
    }
  }
  ctx.fillStyle = "#100f0d";
  ctx.fillRect(-70, y - 3, 140, 13);
  ctx.fillStyle = "#504137";
  ctx.fillRect(-67, y, 114, 7);
  ctx.fillStyle = hp > 0.5 ? "#ea5838" : "#ffac3a";
  ctx.fillRect(-67, y, 114 * hp, 7);
  ctx.fillStyle = "#ffe1a3";
  ctx.fillRect(-11, y - 1, 2, 9);
  ctx.fillRect(56, y - 1, 3, 9);
  if (hp <= 0.5) ctx.fillRect(62, y - 1, 3, 9);
  ctx.restore();
}
