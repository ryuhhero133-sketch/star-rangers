"use strict";
// Shared drawing helpers + compatibility facade over the modular asset engine.
// Art comes from PNGs described in assets/manifest.json and assets/maps/*.json.

const IMG = {};
window.IMG = IMG;
window.assetsReady = window.SR.ready.then(() => {
  Object.assign(IMG, window.SR.images);
  return IMG;
});

// ---------- 5x7 console bitmap font ----------
const GLYPHS = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#",
  B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".###./#...#/#..../#..../#..../#...#/.###.",
  D: "####./#...#/#...#/#...#/#...#/#...#/####.",
  E: "#####/#..../#..../####./#..../#..../#####",
  F: "#####/#..../#..../####./#..../#..../#....",
  G: ".###./#...#/#..../#.###/#...#/#...#/.###.",
  H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: "#####/..#../..#../..#../..#../..#../#####",
  J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#",
  L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
  N: "#...#/##..#/#.#.#/#.#.#/#..##/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
  R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.",
  T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
  V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#",
  X: "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..",
  Z: "#####/....#/...#./..#../.#.../#..../#####",
  0: ".###./#...#/#..##/#.#.#/##..#/#...#/.###.",
  1: "..#../.##../..#../..#../..#../..#../.###.",
  2: ".###./#...#/....#/...#./..#../.#.../#####",
  3: "####./....#/....#/.###./....#/....#/####.",
  4: "...#./..##./.#.#./#..#./#####/...#./...#.",
  5: "#####/#..../####./....#/....#/#...#/.###.",
  6: ".###./#..../#..../####./#...#/#...#/.###.",
  7: "#####/....#/...#./..#../.#.../.#.../.#...",
  8: ".###./#...#/#...#/.###./#...#/#...#/.###.",
  9: ".###./#...#/#...#/.####/....#/....#/.###.",
  " ": "...../...../...../...../...../...../.....",
  "!": "..#../..#../..#../..#../..#../...../..#..",
  "?": ".###./#...#/....#/...#./..#../...../..#..",
  ".": "...../...../...../...../...../.##../.##..",
  ",": "...../...../...../...../.##../.##../.#...",
  ":": "...../.##../.##../...../.##../.##../.....",
  ";": "...../.##../.##../...../.##../.##../.#...",
  "-": "...../...../...../.###./...../...../.....",
  "+": "...../..#../..#../#####/..#../..#../.....",
  "/": "....#/....#/...#./..#../.#.../#..../#....",
  "(": "...#./..#../.#.../.#.../.#.../..#../...#.",
  ")": ".#.../..#../...#./...#./...#./..#../.#...",
  "'": "..#../..#../.#.../...../...../...../.....",
  '"': ".#.#./.#.#./.#.#./...../...../...../.....",
  ">": "#..../.#.../..#../...#./..#../.#.../#....",
  "<": "....#/...#./..#../.#.../..#../...#./....#",
  "=": "...../...../#####/...../#####/...../.....",
  "|": "..#../..#../..#../..#../..#../..#../..#..",
  "%": "##..#/##.#./...#./..#../.#.../.#.##/#..##",
  "*": "...../#.#.#/.###./#####/.###./#.#.#/.....",
  "#": ".#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.",
  _: "...../...../...../...../...../...../#####",
  "[": ".###./.#.../.#.../.#.../.#.../.#.../.###.",
  "]": ".###./...#./...#./...#./...#./...#./.###.",
  "\u0001": "..#../.###./#####/.###./..#../...../.....",
  "\u0002": "...../...../...../..#../...../...../.....",
};
const ACCENT = {
  Á: ["A", "acute"],
  À: ["A", "grave"],
  Â: ["A", "circ"],
  Ã: ["A", "tilde"],
  É: ["E", "acute"],
  Ê: ["E", "circ"],
  Í: ["I", "acute"],
  Ó: ["O", "acute"],
  Ô: ["O", "circ"],
  Õ: ["O", "tilde"],
  Ú: ["U", "acute"],
  Ü: ["U", "uml"],
  Ç: ["C", "cedil"],
  Ñ: ["N", "tilde"],
};
function textTokens(text) {
  let s = String(text ?? "")
    .replace(/—|–/g, "-")
    .replace(/…/g, "...")
    .replace(/[·•]/g, "\u0002")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/◆/g, "\u0001")
    .replace(/[▸→]/g, ">")
    .replace(/←/g, "<")
    .replace(/×/g, "x")
    .toUpperCase();
  const out = [];
  for (const ch of s) {
    if (ACCENT[ch]) out.push({ ch: ACCENT[ch][0], accent: ACCENT[ch][1] });
    else out.push({ ch: GLYPHS[ch] ? ch : "?" });
  }
  return out;
}
function textWidth(text, scale = 1) {
  return Math.max(0, textTokens(text).length * 6 * scale - scale);
}
function wrapLines(text, maxWidth, scale = 1) {
  const maxChars = Math.max(4, Math.floor((maxWidth + scale) / (6 * scale)));
  const out = [];
  for (const para of String(text ?? "").split("\n")) {
    let line = "";
    let n = 0;
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const w = textTokens(word).length;
      if (n + (n ? 1 : 0) + w <= maxChars) {
        line += (n ? " " : "") + word;
        n += (n ? 1 : 0) + w;
      } else {
        if (line) out.push(line);
        if (w > maxChars) {
          let chunk = "";
          let cn = 0;
          for (const ch of word) {
            if (cn >= maxChars) {
              out.push(chunk);
              chunk = "";
              cn = 0;
            }
            chunk += ch;
            cn++;
          }
          line = chunk;
          n = cn;
        } else {
          line = word;
          n = w;
        }
      }
    }
    out.push(line);
  }
  return out;
}
function drawText(c, text, x, y, color = "#fff1cd", opts = {}) {
  const scale = opts.scale || 1;
  const { shadow = true, shadowColor = "#091024", align = "left" } = opts;
  const tokens = textTokens(text);
  const width = tokens.length * 6 * scale - scale;
  let px =
    align === "center"
      ? Math.round(x - width / 2)
      : align === "right"
        ? Math.round(x - width)
        : Math.round(x);
  const py = Math.round(y);
  const paint = (ox, oy, col) => {
    let cx = px;
    for (const t of tokens) {
      const rows = GLYPHS[t.ch].split("/");
      for (let r = 0; r < 7; r++) {
        const row = rows[r];
        for (let k = 0; k < 5; k++) {
          if (row[k] === "#")
            ((c.fillStyle = col),
              c.fillRect(cx + k * scale + ox, py + r * scale + oy, scale, scale));
        }
      }
      const ax = cx + 2 * scale;
      if (t.accent === "acute")
        ((c.fillStyle = col),
          c.fillRect(ax, py - 2 * scale + oy, scale, scale),
          c.fillRect(ax + scale, py - 3 * scale + oy, scale, scale));
      else if (t.accent === "grave")
        ((c.fillStyle = col),
          c.fillRect(ax - scale, py - 3 * scale + oy, scale, scale),
          c.fillRect(ax, py - 2 * scale + oy, scale, scale));
      else if (t.accent === "circ") {
        c.fillStyle = col;
        c.fillRect(ax - scale, py - 2 * scale + oy, 3 * scale, scale);
        c.fillRect(ax - 2 * scale, py - 3 * scale + oy, scale, scale);
        c.fillRect(ax + 2 * scale, py - 3 * scale + oy, scale, scale);
      } else if (t.accent === "tilde") {
        c.fillStyle = col;
        c.fillRect(ax - 2 * scale, py - 2 * scale + oy, 2 * scale, scale);
        c.fillRect(ax, py - 3 * scale + oy, 2 * scale, scale);
        c.fillRect(ax + 2 * scale, py - 2 * scale + oy, scale, scale);
      } else if (t.accent === "uml") {
        c.fillStyle = col;
        c.fillRect(ax - scale, py - 2 * scale + oy, scale, scale);
        c.fillRect(ax + scale, py - 2 * scale + oy, scale, scale);
      } else if (t.accent === "cedil") {
        c.fillStyle = col;
        c.fillRect(ax, py + 7 * scale + oy, scale, scale);
        c.fillRect(ax - scale, py + 8 * scale + oy, scale, scale);
      }
      cx += 6 * scale;
    }
  };
  if (shadow) paint(scale, scale, shadowColor);
  paint(0, 0, color);
  return width;
}
// Large gold bevel lettering used only for the title logotype.
function drawLogoLine(c, text, x, y, scale) {
  const dx = textTokens(text);
  const paintPixel = (ix, iy, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x + ix), Math.round(y + iy), scale, scale);
  };
  const rows = dx.map((t) => GLYPHS[t.ch].split("/"));
  // dark extrusion + outline
  for (let pass = 0; pass < 2; pass++) {
    let cx = 0;
    rows.forEach((glyph, gi) => {
      for (let r = 0; r < 7; r++)
        for (let k = 0; k < 5; k++)
          if (glyph[r][k] === "#") {
            const px = k * scale,
              py = r * scale;
            if (pass === 0) {
              for (const [ox, oy] of [
                [-scale, 0],
                [scale, 0],
                [0, -scale],
                [0, scale],
                [scale, scale * 2],
                [0, scale * 2],
              ])
                ((c.fillStyle = "#0c1026"),
                  c.fillRect(Math.round(x + cx + px + ox), Math.round(y + py + oy), scale, scale));
            } else {
              const nx = glyph[r][k + 1] === "#",
                pxr = glyph[r][k - 1] === "#",
                dn = glyph[r + 1] && glyph[r + 1][k] === "#",
                up = glyph[r - 1] && glyph[r - 1][k] === "#";
              let col = r < 2 ? "#fff3cf" : r < 4 ? "#f0cd82" : r < 6 ? "#d6a259" : "#b67e45";
              if (!nx || !dn) col = r < 3 ? "#c99a58" : "#8d5f3e";
              if (!pxr && r > 1 && r < 5) col = "#fff0bf";
              if (!up && r < 2) col = "#fffbe8";
              paintPixel(cx + px, py, col);
            }
          }
      cx += 6 * scale;
    });
  }
  return rows.length * 6 * scale - scale;
}
// Packaged console frame: the supplied UI panel sliced into 5 columns x 3 rows so
// corners and the top star ornament keep their proportions at any window size.
function drawWindow(c, x, y, w, h, opts = {}) {
  const img = typeof IMG !== "undefined" ? IMG["pkg-ui-panel"] : null;
  if (img && img.width > 80 && img.height > 60) {
    const sw = img.width, sh = img.height;
    const dw = Math.round(w), dh = Math.round(h), dx = Math.round(x), dy = Math.round(y);
    const border = Math.min(44, Math.floor(sh / 4));
    const bd = Math.min(8, Math.max(2, Math.round(Math.min(dw, dh) / 10)));
    const sx = [0, border, Math.round(sw * 0.31), Math.round(sw * 0.64), sw - border, sw];
    const sy = [0, border, sh - border, sh];
    const tx = [0, bd, Math.round(dw * 0.31), Math.round(dw * 0.64), dw - bd, dw];
    const ty = [0, bd, dh - bd, dh];
    c.save();
    if (c.imageSmoothingEnabled !== false) SR.setPixelPerfect(c);
    for (let col = 0; col < 5; col++) {
      const cw = sx[col + 1] - sx[col], ctw = tx[col + 1] - tx[col];
      if (cw <= 0 || ctw <= 0) continue;
      for (let row = 0; row < 3; row++) {
        const ch = sy[row + 1] - sy[row], cth = ty[row + 1] - ty[row];
        if (ch <= 0 || cth <= 0) continue;
        c.drawImage(img, sx[col], sy[row], cw, ch, dx + tx[col], dy + ty[row], ctw, cth);
      }
    }
    c.restore();
    return;
  }
  const accent = opts.accent || "#c99f5f",
    hi = opts.hi || "#ffe9b4",
    low = opts.low || "#5e4c63",
    bg = opts.bg || "#0c1730",
    edge = opts.edge || "#070c1c";
  c.fillStyle = edge;
  c.fillRect(x + 2, y, w - 4, h);
  c.fillRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = accent;
  c.fillRect(x + 2, y + 2, w - 4, h - 4);
  c.fillStyle = hi;
  c.fillRect(x + 3, y + 3, w - 6, 1);
  c.fillStyle = low;
  c.fillRect(x + 2, y + h - 4, w - 4, 1);
  c.fillStyle = bg;
  c.fillRect(x + 4, y + 4, w - 8, h - 8);
}
// Contextual pixel icons from the supplied interface atlas, mapped to existing action labels only.
function choiceIcon(label) {
  const s = String(label || "");
  if (/supernova|combo|combinado|estrela|descansar/i.test(s)) return "star";
  if (/lâmina solar/i.test(s)) return "fire";
  if (/lança boreal/i.test(s)) return "ice";
  if (/raiz veloz/i.test(s)) return "leaf";
  if (/martelo de íons/i.test(s)) return "lightning";
  if (/aurora vital/i.test(s)) return "crystalOrbit";
  if (/atacar|lutar|girar/i.test(s)) return "sword";
  if (/defender/i.test(s)) return "shield";
  if (/tônico|comprar/i.test(s)) return "potionRed";
  if (/diário/i.test(s)) return "compass";
  if (/som/i.test(s)) return "planet";
  if (/tela inicial/i.test(s)) return "orb";
  if (/fechar/i.test(s)) return "chest";
  if (/fita|fita perfurada|ler a fita/i.test(s)) return "canister";
  if (/voltar|sair|avançar|concluir|entendi|agora não|deixar em paz/i.test(s)) return "key";
  if (/proteger/i.test(s)) return "shield";
  return null;
}
function drawDiamond(c, x, y, col = "#ffd98b", r = 2) {
  c.fillStyle = col;
  for (let i = -r; i <= r; i++)
    c.fillRect(x + i, y - (r - Math.abs(i)), 1, Math.max(1, 2 * (r - Math.abs(i)) + 1));
}
// Grounded, pixel-stepped penumbra. Draw before sprites, never into collision data.
function drawContactShadow(c, x, y, w, h) {
  x = Math.round(x);
  y = Math.round(y);
  const top = y - Math.ceil(h / 2);
  c.fillStyle = "rgba(24, 31, 40, 0.16)";
  for (let i = 0; i < h; i++) {
    const width = Math.round(w * Math.sqrt(1 - ((2 * i + 1) / h - 1) ** 2));
    c.fillRect(x - Math.floor(width / 2), top + i, width, 1);
  }
  c.fillStyle = "rgba(24, 27, 35, 0.22)";
  c.fillRect(x - Math.floor(w * 0.32), y - 1, Math.max(1, Math.floor(w * 0.64)), 2);
}

// ---------- full-screen helpers, HUD avatar, field mobs and battle backdrop ----------
const PORTRAIT_EXPR = { joy: 0, worry: 1, anger: 2, surprise: 3 };
function drawPortraitFrame(c, id, x, y, size = 48, expression = "joy") {
  const img = SR.images.portraits;
  if (!img) return false;
  const row = Math.max(0, Math.min(4, id | 0));
  const col = PORTRAIT_EXPR[expression] ?? 0;
  c.save();
  if (c.imageSmoothingEnabled !== false) SR.setPixelPerfect(c);
  c.drawImage(img, col * 48, row * 48, 48, 48, Math.round(x), Math.round(y), size, size);
  c.restore();
  return true;
}
/** Draw an image covering the whole canvas preserving aspect (crops overflow). */
function drawCoverImg(c, img, w, h, sw = img.width, sh = img.height, sx = 0, sy = 0) {
  if (!img) return false;
  const scale = Math.max(w / sw, h / sh);
  const dw = Math.round(sw * scale), dh = Math.round(sh * scale);
  const dx = Math.round((w - dw) / 2), dy = Math.round((h - dh) / 2);
  c.save();
  if (c.imageSmoothingEnabled !== false) SR.setPixelPerfect(c);
  c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  c.restore();
  return true;
}
/** Full-bleed arena backdrop for widescreen battles (the 320x240 stage is centred on top). */
function drawBattleBackdrop(c, mapIndex) {
  const rect = SR.resolveFrame("battle", mapIndex);
  const img = SR.imageOf("battle");
  if (!rect || !img) return false;
  return drawCoverImg(c, img, c.canvas.width, c.canvas.height, rect.sw, rect.sh, rect.sx, rect.sy);
}
/** Visible field monster in the overworld: feet on the map, soft ground shadow, level badge. */
function drawFieldMob(c, mob, camX, camY, time = 0) {
  const x = Math.round(mob.x - camX), y = Math.round(mob.y - camY);
  if (x < -32 || x > SR.screen.width + 32 || y < -4 || y > 299) return;
  const bob = Math.round(Math.sin(time * 2.6 + (mob.phase || 0)) * 1.6);
  // shadow
  c.fillStyle = "rgba(7,10,24,0.45)";
  c.fillRect(x - 15, y - 2, 30, 3);
  c.fillRect(x - 11, y + 1, 22, 2);
  // navy-red ground halo ring
  const pulse = 0.45 + 0.3 * Math.sin(time * 3.1 + (mob.phase || 0));
  c.globalAlpha = pulse;
  c.fillStyle = mob.aggro ? "#ff9b66" : mob.rank === "Chefe" ? "#ffad8d" : mob.rank === "Elite" ? "#e2a2ff" : mob.rank === "Raro" ? "#8fe2ff" : "#ff8fa3";
  c.fillRect(x - 19, y - 1, 6, 1); c.fillRect(x + 13, y - 1, 6, 1);
  c.fillRect(x - 23, y - 2, 3, 1); c.fillRect(x + 20, y - 2, 3, 1);
  c.globalAlpha = 1;
  const sprite = mob.sprite ?? "pkg.mob." + mob.kind;
  const ok = SR.drawSprite(c, sprite, x, y + bob, { time, scale: mob.bigSprite ? 0.55 : 1, queueOverhead: false });
  if (!ok) SR.drawSprite(c, "monster." + mob.kind, x, y + bob - 4, { time, scale: 0.55, queueOverhead: false });
  // level badge
  const badge = { Raro: ["R", "#93e0ff"], Elite: ["E", "#e2a2ff"], Chefe: ["!", "#ffad8d"] }[mob.rank];
  const label = (badge ? `${badge[0]} · ` : "") + "NV " + mob.lvl;
  const tw = textWidth(label, 1);
  const bw = tw + 10, bh = 11, bx = x - Math.floor(bw / 2), by = y - 49 + bob;
  if (mob.aggro || (mob.hp ?? mob.maxHp) < mob.maxHp) {
    const bwHp = 30, bxHp = x - bwHp / 2, byHp = by - 6;
    c.fillStyle = "#070d1e"; c.fillRect(bxHp - 1, byHp - 1, bwHp + 2, 4);
    c.fillStyle = "#27324c"; c.fillRect(bxHp, byHp, bwHp, 2);
    const fill = Math.max(0, Math.min(bwHp, Math.round(bwHp * (mob.hp ?? 0) / mob.maxHp)));
    c.fillStyle = mob.aggro ? "#ff8f79" : "#d7b16c"; c.fillRect(bxHp, byHp, fill, 2);
  }
  c.fillStyle = "#070d1e"; c.fillRect(bx, by, bw, bh);
  c.fillStyle = badge?.[1] ?? "#cda45f"; c.fillRect(bx, by, bw, 1); c.fillRect(bx, by + bh - 1, bw, 1);
  c.fillRect(bx, by, 1, bh); c.fillRect(bx + bw - 1, by, 1, bh);
  drawText(c, label, bx + 5, by + 2, badge?.[1] ?? "#ffe3a0", { shadow: false });
  // tiny alert marker
  const ay = by - 9 + Math.round(Math.sin(time * 4 + (mob.phase || 0)));
  drawDiamond(c, x, ay, "#ff7b8d", 2);
  c.fillStyle = "#fff3d0"; c.fillRect(x, ay, 1, 1);
  return ok;
}
// ---------- semantic drawing facade (asset-pack driven) ----------
function drawHeroSprite(c, id, form, dir, frame, x, y, opts = {}) {
  // In battle, transformed heroes use the supplied dedicated pose sheet:
  // stance / attack / hit / victory. Combat state is only read, never changed.
  if (
    typeof mode !== "undefined" && mode === "battle" &&
    typeof fight !== "undefined" && fight && state && state.team && form === 1 && dir === 2
  ) {
    const activeId = state.team[fight.turn % state.team.length];
    const elapsed = (typeof clock === "number" ? clock : 0) - (fight.stamp || 0);
    const dur = fight.anim === "nova" ? 1.42 : 0.58;
    let pose = 0;
    if (fight.hp <= 0) pose = 3;
    else if (fight.kind === 0 && elapsed < dur && fight.turn % 4 === 2 && activeId !== id) pose = 2;
    else if (activeId === id && elapsed >= 0 && elapsed < dur) pose = 1;
    const poseName = `pkg.pose.${id}.${pose}`;
    if (SR.hasSprite(poseName)) return SR.drawSprite(c, poseName, x, y, { queueOverhead: false, scale: 1.45 });
  }
  return SR.drawActor(c, {
    character: id,
    form,
    direction: dir,
    frame,
    x,
    y,
    ...opts,
  });
}
function drawHeroAnimated(c, id, form, dir, animation, time, x, y, opts = {}) {
  return SR.drawActor(c, {
    character: id,
    form,
    direction: dir,
    animation,
    time,
    x,
    y,
    ...opts,
  });
}
// Art cues for existing lines only: selection never drives dialogue or campaign state.
const portraitCues = new Map([
  ["Cinco luzes... e todas apontam para a mesma cidade.", "surprise"],
  ["Ninguém vai ficar para trás. Nem quem ainda não sabe lutar.", "worry"],
  ["E você chama de proteção um mundo onde ninguém pode acordar.", "anger"],
  ["Não foram cinco falhas. Foi um único chamado.", "surprise"],
  ["Ela não atacava os viajantes. Estava tentando proteger a cria.", "worry"],
  ["Gelo puro não conduz. Agora, Téo!", "surprise"],
  ["Com o chão firme, basta uma martelada!", "joy"],
  ["Não existe cura para o medo. Existe uma mão para segurar até ele passar.", "worry"],
  ["Ouçam. Pela primeira vez, o silêncio dele tem um coração.", "surprise"],
  ["Na praça agora há cinco sombras. E todas apontam para casa.", "joy"],
]);
function drawPortrait(c, id, x, y) {
  const base = "portrait." + id;
  const cue = typeof ui !== "undefined" && portraitCues.get(ui?.text);
  const sprite = cue && SR.hasSprite(base + "." + cue) ? base + "." + cue : base;
  return SR.drawSprite(c, sprite, x, y, { queueOverhead: false });
}
function drawProp(c, name, x, y, opts = {}) {
  return SR.drawSprite(c, "prop." + name, x, y, opts);
}
function drawMonsterSprite(c, kind, x, y, time = 0) {
  return SR.drawSprite(c, "monster." + kind, x, y, { time, queueOverhead: false });
}
function drawBossSprite(c, phase, x, y, time = 0) {
  return SR.drawSprite(c, "boss." + phase, x, y, { time, queueOverhead: false });
}
function drawScene(c, mapName, camX, camY, time = 0) {
  return SR.drawMap(c, mapName, "under", camX, camY, time);
}
function drawSceneForeground(c, mapName, camX, camY, time = 0) {
  return SR.drawMap(c, mapName, "over", camX, camY, time);
}
function drawBattleBg(c, mapIndex) {
  return SR.drawSprite(c, "battle." + mapIndex, 0, 0, { queueOverhead: false });
}
