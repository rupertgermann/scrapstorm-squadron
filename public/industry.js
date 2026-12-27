"use strict";

const industryTiles = [];

// The old district stays below the gantry as the next one scrolls into view.
function drawIndustry() {
  const district = districtIndex();
  const boundary = game.zone === 1 ? HEIGHT + 20 : Math.floor((game.distance % ZONE_LENGTH) * 2) - 20;
  if (boundary < HEIGHT) drawDistrict((game.zone - 2) % DISTRICTS.length, Math.max(0, boundary), HEIGHT);
  if (boundary > 0) drawDistrict(district, 0, Math.min(HEIGHT, boundary));
  if (boundary < HEIGHT + 20) {
    ctx.save();
    ctx.fillStyle = "#0e0e0fd9";
    ctx.fillRect(0, boundary - 9, WIDTH, 22);
    ctx.fillStyle = "#514435";
    ctx.fillRect(0, boundary - 7, WIDTH, 12);
    ctx.fillStyle = "#181919";
    ctx.fillRect(0, boundary - 5, WIDTH, 8);
    ctx.fillStyle = "#896332";
    for (let x = 0; x < WIDTH; x += 24) ctx.fillRect(x, boundary - 4, 12, 6);
    ctx.restore();
  }
}

function drawDistrict(district, top, bottom) {
  const ground = industryTiles[district] ??= makeIndustryTile(district);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, WIDTH, bottom - top);
  ctx.clip();
  ctx.fillStyle = ["#2315080a", "#9c300c22", "#14406047"][district];
  ctx.fillRect(0, top, WIDTH, bottom - top);
  for (const right of [false, true]) {
    ctx.save();
    if (right) {
      ctx.translate(WIDTH, 0);
      ctx.scale(-1, 1);
    }
    const offset = right ? 347 : 0;
    const scroll = Math.floor(game.scroll + offset);
    const sway = Math.round((player.x / WIDTH - 0.5) * (right ? 10 : -10));
    ctx.translate(sway, 0);
    for (let y = scroll % ground.height - ground.height; y < bottom; y += ground.height) {
      if (y + ground.height <= top) continue;
      ctx.drawImage(ground, -8, y);
      if (district === 1) {
        for (let i = 0; i < 4; i++) {
          const age = (game.time * 0.42 + i / 4) % 1;
          const size = 40 + age * 76;
          drawAtlasFrame("smoke", 76 + age * 45, y + 267 - age * 112, size, size * 0.8, { alpha: (1 - age) * 0.38 });
        }
        ctx.fillStyle = "#fda941ab";
        for (let i = 0; i < 10; i++) {
          const age = (game.time * 0.87 + i * 0.37) % 1;
          const x = 55 + Math.sin(i * 5 + age) * 25 + age * 32;
          ctx.fillRect(Math.round(x), y + 268 - Math.round(age * 96), 1, 3 - age * 2);
        }
      }
    }
    if (district === 2) {
      const train = industryTiles[3] ??= makeIndustryTile(3);
      const travel = Math.floor(scroll + game.time * (right ? 88 : -67));
      for (let y = travel % train.height - train.height; y < bottom; y += train.height) {
        if (y + train.height > top) ctx.drawImage(train, -8, y);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

// The static metalwork is painted once per district at game-pixel resolution.
function makeIndustryTile(kind) {
  const tile = document.createElement("canvas");
  tile.width = [220, 152, 108, 108][kind];
  tile.height = 720;
  const brush = tile.getContext("2d");
  const dark = "#100f0e";
  function rect(x, y, w, h, color) {
    brush.fillStyle = color;
    brush.fillRect(x, y, w, h);
  }
  function panel(x, y, w, h, color) {
    rect(x - 1, y - 1, w + 3, h + 4, dark);
    rect(x, y, w, h, color);
    rect(x, y, w, 2, "#ffe8a237");
    rect(x, y, 2, h, "#fff5c322");
    rect(x + w - 3, y, 3, h, "#00000066");
    rect(x, y + h - 3, w, 3, "#00000066");
    if (w >= 18 && h >= 16) {
      for (const dx of [3, w - 6]) {
        for (const dy of [3, h - 6]) {
          rect(x + dx, y + dy, 3, 3, "#100d0bbb");
          rect(x + dx, y + dy, 2, 1, "#b89d70");
        }
      }
    }
  }
  function disc(x, y, r, color) {
    brush.fillStyle = color;
    brush.beginPath();
    brush.arc(x, y, r, 0, 2 * Math.PI);
    brush.fill();
  }
  function stripes(x, y, n) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 5; j++) rect(x + 10 * i - j, y + j, 5, 1, "#b88634");
    }
  }

  if (kind === 0) {
    // Breaker Yard. A riveted lattice boom carries a salvage magnet.
    for (const x of [18, 68]) {
      rect(x, 0, 9, 720, "#18140fd1");
      rect(x + 3, 0, 3, 720, "#514334");
      for (let y = 0; y < 720; y += 24) rect(x, y, 9, 4, "#352c22");
    }
    panel(4, 142, 84, 134, "#4e3924");
    for (let i = 0; i < 8; i++) panel(16, 236 + i * 4, 58, 3, "#302d28");
    disc(48, 196, 46, dark);
    disc(48, 196, 42, "#73502a");
    disc(48, 196, 36, "#30281e");
    rect(46, 187, 157, 36, "#0606068f");
    for (const y of [177, 209]) panel(40, y, 158, 7, "#90551f");
    for (let x = 65; x < 165; x += 24) {
      for (let i = 0; i < 24; i++) {
        rect(x + i, 185 + i, 4, 1, "#704222");
        rect(x + i, 207 - i, 4, 1, "#976329");
      }
      rect(x, 178, 2, 36, "#453020");
      rect(x, 179, 2, 2, "#c89958");
    }
    panel(16, 165, 49, 61, "#775329");
    panel(21, 171, 37, 20, "#27343a");
    stripes(24, 215, 4);
    panel(165, 175, 30, 43, "#6a411e");
    for (const x of [172, 186]) {
      rect(x - 1, 188, 4, 86, "#141210");
      rect(x, 188, 1, 86, "#776949");
    }
    disc(180, 277, 26, "#0807059e");
    disc(180, 272, 23, dark);
    disc(180, 272, 20, "#78603d");
    disc(180, 272, 16, "#342c21");
    panel(170, 261, 20, 20, "#734529");
    stripes(175, 268, 1);
  } else if (kind === 1) {
    // Smelter Row. A refractory trench feeds a blast furnace under the catwalks.
    const heat = brush.createLinearGradient(0, 0, 138, 0);
    heat.addColorStop(0, "#db53136b");
    heat.addColorStop(0.35, "#ee51069c");
    heat.addColorStop(1, "#a8320000");
    rect(0, 0, 138, 720, heat);
    rect(18, 0, 52, 720, dark);
    rect(21, 0, 46, 720, "#75301b");
    rect(28, 0, 32, 720, "#b0380d");
    for (let i = 0; i < 230; i++) {
      rect(28 + i * 137 % 23, i * 157 % 720, 5 + i % 8, 3 + i % 14, i % 3 ? "#802407ab" : "#fc781784");
    }
    for (let y = 0; y < 720; y += 40) {
      for (const x of [9, 64]) panel(x, y, 12, 38, "#553327");
    }
    panel(2, 200, 125, 141, "#43291d");
    for (const [radius, color] of [[55, dark], [51, "#75503d"], [45, "#30221b"], [36, "#853217"], [30, "#cc4612"], [21, "#e9711a"]]) {
      disc(74, 269, radius, color);
    }
    for (let a = 0; a < 12; a++) {
      panel(68 + Math.round(47 * Math.cos(a * Math.PI / 6)), 263 + Math.round(47 * Math.sin(a * Math.PI / 6)), 11, 11, "#584638");
    }
    for (const y of [68, 474, 550]) {
      panel(1, y, 97, 30, "#463c35");
      for (let i = 6; i < 94; i += 5) rect(i, y + 4, 3, 15, "#1c1817");
      stripes(11, y + 21, 8);
    }
  } else if (kind === 2) {
    // Freight Line. Sleepers stay fixed to the ground as cars move past.
    rect(12, 0, 82, 720, "#111617b3");
    for (let y = 0; y < 720; y += 12) panel(18, y, 70, 5, "#4c4033");
    for (const x of [30, 70]) {
      rect(x, 0, 6, 720, "#1e2426");
      rect(x, 0, 3, 720, "#737473");
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const y = i * 142;
      const color = ["#485860", "#6f3926", "#374a52", "#4d5342"][i];
      rect(22, y + 9, 78, 136, "#060809a1");
      if (i) rect(46, y - 11, 14, 20, "#1d2323");
      panel(15, y + 4, 76, 128, "#24292b");
      panel(21, y + 9, 64, 118, color);
      for (let j = 0; j < 13; j++) {
        rect(26, y + 16 + j * 8, 54, 2, "#08131985");
        rect(26, y + 18 + j * 8, 54, 1, "#b7bcb738");
      }
      stripes(31, y + 116, 5);
      rect(27, y + 20, 19, 9, "#a69f80");
      rect(29, y + 22, 14, 2, "#463626");
    }
  }

  // Repeatable flecks of oil, bare steel and rust. Leave the open ground clear.
  brush.globalCompositeOperation = "source-atop";
  const flecks = ["#00000066", "#fcce8231", "#5f210d57"];
  let grain = 17;
  for (let i = 0; i < 5200; i++) {
    grain = Math.imul(grain, 1664525) + 1013904223;
    const x = (grain >>> 16) % tile.width;
    const y = (grain & 65535) % tile.height;
    rect(x, y, 1 + i % 3, 1 + i % 2, flecks[i % 3]);
  }
  return tile;
}
