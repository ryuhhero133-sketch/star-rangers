"use strict";
const $ = (s) => document.querySelector(s),
  regions = [
    "Cidade Estelar",
    "Laboratório Secreto",
    "Floresta Cristalina",
    "Templo das Estrelas",
    "Fortaleza das Sombras",
  ],
  names = ["Ari", "Nilo", "Íris", "Téo", "Luma"],
  powers = ["Lâmina solar", "Lança boreal", "Raiz veloz", "Martelo de íons", "Aurora vital"],
  elements = ["Fogo", "Gelo", "Natureza", "Raio", "Luz"],
  key = "star-rangers.campaign.v1",
  keys = new Set(),
  canvas = document.querySelector("#world"),
  g = canvas.getContext("2d");
g.imageSmoothingEnabled = false;
const MAP_FILES = ["city", "lab", "forest", "temple", "fortress"];
const WORLD = window.SR_DATA?.manifest?.world ?? { regions: {}, routes: [] };
for (const [id, region] of Object.entries(WORLD.regions)) {
  if (!MAP_FILES.includes(id)) {
    MAP_FILES.push(id);
    regions.push(region.name);
  }
}
const legacyLinks = [["city", "lab", 1], ["lab", "forest", 3],
  ["forest", "temple", 6], ["temple", "fortress", 8]];
const ARMOR_COLORS = ["#e55042", "#4c9ee4", "#54c68b", "#ecba49", "#e481bc"];
const armor = ARMOR_COLORS;
// Doors and indoor rooms are data about the city; art and collision live in assets/maps/int_*.json.
const CITY_DOORS = [
  { room: "observatory", label: "Entrar no Observatório", x: 94, y: 113, backX: 94, backY: 123 },
  { room: "atelier", label: "Entrar no Ateliê de Orbe", x: 208, y: 109, backX: 208, backY: 119 },
  { room: "clock", label: "Entrar na Casa do Relojoeiro", x: 360, y: 109, backX: 360, backY: 119 },
  {
    room: "greenhouse",
    label: "Entrar na Estufa do Orvalho",
    x: 470,
    y: 117,
    backX: 470,
    backY: 127,
  },
  { room: "workshop", label: "Entrar na Oficina das Marés", x: 92, y: 255, backX: 92, backY: 265 },
  { room: "inn", label: "Entrar na Pousada da Estrela", x: 456, y: 259, backX: 456, backY: 269 },
];
const ROOM_INFO = {
  observatory: { name: "Observatório Estelar" },
  atelier: { name: "Ateliê de Orbe" },
  clock: { name: "Casa do Relojoeiro" },
  greenhouse: { name: "Estufa do Orvalho" },
  workshop: { name: "Oficina das Marés" },
  inn: { name: "Pousada da Estrela" },
};
const ROOM_OBJECTIVES = {
  observatory: "Observe o mapa celeste e converse com a aprendiz.",
  atelier: "Reabasteça tônicos com Orbe e conheça o ateliê.",
  clock: "Descubra o segredo do mecanismo da torre.",
  greenhouse: "Cuide das flores-lanterna e fale com a jardineira.",
  workshop: "Desafie o autômato do Mestre de Armas.",
  inn: "Descanse na Pousada da Estrela.",
};
// Presentation / full-screen layout and optional field monsters.
const SKILL_ICONS = ["fire", "ice", "leaf", "lightning", "star"];
const SKILL_COLORS = ["#e86152", "#5eaee8", "#65cc90", "#efc45d", "#e488bd"];
const FIELD_MOBS = [
  { id: "city-1", map: 0, kind: 0, x: 170, y: 140, lvl: 2, name: "Sentinela de cobre" },
  { id: "city-2", map: 0, kind: 0, x: 372, y: 286, lvl: 2, name: "Sucata animada" },
  { id: "city-3", map: 0, kind: 0, x: 486, y: 176, lvl: 3, name: "Sentinela de cobre" },
  { id: "lab-1", map: 1, kind: 0, x: 185, y: 160, lvl: 3, name: "Sentinela de cobre" },
  { id: "lab-2", map: 1, kind: 0, x: 345, y: 235, lvl: 4, name: "Autômato de patrulha" },
  { id: "lab-3", map: 1, kind: 0, x: 455, y: 140, lvl: 4, name: "Sentinela de cobre" },
  { id: "forest-1", map: 2, kind: 1, x: 232, y: 160, lvl: 4, name: "Mariposa de ônix" },
  { id: "forest-2", map: 2, kind: 1, x: 366, y: 168, lvl: 5, name: "Mariposa de ônix" },
  { id: "forest-3", map: 2, kind: 2, x: 250, y: 242, lvl: 6, name: "Vigia das raízes" },
  { id: "forest-4", map: 2, kind: 2, x: 456, y: 196, lvl: 6, name: "Vigia das raízes" },
  { id: "temple-1", map: 3, kind: 3, x: 228, y: 152, lvl: 8, name: "Lobo de cristal" },
  { id: "temple-2", map: 3, kind: 3, x: 332, y: 152, lvl: 8, name: "Lobo de cristal" },
  { id: "temple-3", map: 3, kind: 2, x: 194, y: 230, lvl: 7, name: "Vigia das raízes" },
  { id: "temple-4", map: 3, kind: 3, x: 438, y: 192, lvl: 9, name: "Lobo de cristal" },
  { id: "fortress-1", map: 4, kind: 1, x: 130, y: 170, lvl: 9, name: "Mariposa de ônix" },
  { id: "fortress-2", map: 4, kind: 2, x: 255, y: 155, lvl: 9, name: "Vigia das raízes" },
  { id: "fortress-3", map: 4, kind: 3, x: 405, y: 130, lvl: 10, name: "Lobo de cristal" },
  { id: "fortress-4", map: 4, kind: 3, x: 230, y: 248, lvl: 10, name: "Lobo de cristal" },
];
let VIEW_W = 320,
  VIEW_H = 240,
  HUD_H = 54,
  UI_OX = 0,
  UI_OY = 0,
  hudSkillHits = [],
  fieldMobs = [],
  promptMob = null;
function layoutViewport() {
  const vw = Math.max(1, window.innerWidth),
    vh = Math.max(1, window.innerHeight),
    aspect = vw / vh;
  // Wide windows use a compact single-row dock; 4:3/16:10 get a two-row dock.
  HUD_H = aspect >= 1.7 ? 54 : 76;
  const blockH = 240 + HUD_H,
    maxW = aspect >= 1.7 ? 760 : 640,
    minAspect = 320 / blockH,
    maxAspect = maxW / blockH;
  let contain = false,
    logicalW = Math.round(blockH * aspect);
  if (aspect < minAspect || aspect > maxAspect) {
    contain = true;
    logicalW = aspect < minAspect ? 320 : maxW;
  }
  logicalW = Math.max(320, Math.min(maxW, logicalW));
  VIEW_W = logicalW;
  VIEW_H = blockH;
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  UI_OX = Math.round((VIEW_W - 320) / 2);
  UI_OY = Math.round((VIEW_H - 240) / 2);
  let cssW = vw,
    cssH = vh;
  if (contain) {
    const sc = Math.min(vw / VIEW_W, vh / VIEW_H);
    cssW = Math.floor(VIEW_W * sc);
    cssH = Math.floor(VIEW_H * sc);
  }
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
  canvas.style.left = Math.floor((vw - cssW) / 2) + "px";
  canvas.style.top = Math.floor((vh - cssH) / 2) + "px";
  if (window.SR) {
    SR.screen.width = VIEW_W;
    SR.screen.height = VIEW_H;
  }
  if (g) g.imageSmoothingEnabled = false;
}
addEventListener("resize", layoutViewport);
addEventListener("orientationchange", layoutViewport);
document.addEventListener("fullscreenchange", layoutViewport);
let state,
  mode = "title",
  entry = [],
  blocks = [],
  prev = 0,
  clock = 0,
  lastSave = 0,
  dialogNext = null,
  fight = null,
  effect = null,
  locks = 0,
  promptObj = null,
  muted = true,
  audio,
  musicIndex = 0,
  ui = null,
  loaded = false,
  titleSel = 0,
  titleHit = [],
  heroDir = 0,
  heroMoving = false;
let fresh = () => ({
  v: 1,
  map: 0,
  room: null,
  roomReturn: null,
  x: 286,
  y: 184,
  team: [0],
  step: 0,
  hp: 85,
  en: 20,
  items: 3,
  coins: 8,
  xp: 0,
  flags: {},
  runes: [],
  phase: 0,
  won: false,
});
const maxHP = () => 85 + state.team.length * 8 + level() * 6,
  level = () => 1 + Math.floor(state.xp / 45);
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    $("#resume").disabled = false;
  } catch {}
}
function load() {
  try {
    let s = JSON.parse(localStorage.getItem(key));
    if (!(s?.v === 1 && Number.isInteger(s.map) && MAP_FILES[s.map] && s.team?.length && s.flags)) return null;
    if (s.room === undefined) s.room = null;
    return s;
  } catch {
    return null;
  }
}
function sceneMapId() {
  return state.room ? "int_" + state.room : MAP_FILES[state.map];
}
function sceneTitle() {
  return state.room ? ROOM_INFO[state.room]?.name || regions[state.map] : regions[state.map];
}
function expeditionData() {
  return (state.expedition ??= { visited: {}, loot: {}, ready: {} });
}
function expeditionArea() {
  return !state.room && WORLD.regions[MAP_FILES[state.map]]?.resource ? WORLD.regions[MAP_FILES[state.map]] : null;
}
const travelAnchors = { city: [286, 184], lab: [48, 158], forest: [44, 158],
  temple: [47, 159], fortress: [45, 157] };
let worldSelection;
function worldStatus(id) {
  if (expeditionData().visited[id]) return "Descoberta";
  const legacy = legacyLinks.find(([, to]) => to === id);
  const open = legacy ? state.step >= legacy[2] : WORLD.routes.some((route) =>
    !route.secret && state.step >= route.step &&
    ((route.a[0] === id && expeditionData().visited[route.b[0]]) ||
     (route.b[0] === id && expeditionData().visited[route.a[0]])));
  return open ? "Por descobrir" : "Bloqueada";
}
function canFastTravel(id) {
  return mode === "world" && !state.room && state.step >= 8 &&
    id !== MAP_FILES[state.map] && !!expeditionData().visited[id] &&
    !!(WORLD.regions[id]?.anchor ?? travelAnchors[id]);
}
function openWorldMap(request) {
  if (mode !== "world" || !Object.keys(WORLD.regions).length) return;
  const ids = Object.keys(WORLD.regions).filter((id) => id !== "temple_vault" || expeditionData().visited[id]);
  worldSelection = ids.includes(request) ? request : MAP_FILES[state.map];
  const n = ids.indexOf(worldSelection), id = worldSelection;
  modal("Mapa-múndi", "Escolha um marco para consultar a região.", [
    ["Anterior", () => openWorldMap(ids[(n + ids.length - 1) % ids.length])],
    ["Próxima", () => openWorldMap(ids[(n + 1) % ids.length])],
    ["Viajar", () => {
      if (!canFastTravel(id)) return;
      close();
      change(MAP_FILES.indexOf(id), ...(WORLD.regions[id].anchor ?? travelAnchors[id]));
    }, !canFastTravel(id)],
    ["Fechar", close],
  ]);
  ui.custom = { type: "worldMap", ids, markers: [] };
}
function drawWorldMapUI(c) {
  const id = worldSelection, current = MAP_FILES[state.map], region = WORLD.regions[id];
  const { ids } = ui.custom;
  const x = 9, y = 5, w = 302, h = 169, img = IMG["world-v3-map"];
  drawWindow(c, 4, 0, 312, 239);
  if (img) c.drawImage(img, x, y, w, h);
  const pos = (key) => {
    const p = WORLD.regions[key].marker;
    return [x + Math.round(w * p.x), y + Math.round(h * p.y)];
  };
  c.strokeStyle = "rgba(255,222,149,0.65)";
  for (const [a, b] of [...legacyLinks, ...WORLD.routes.map((r) => [r.a[0], r.b[0]])]) {
    if (!ids.includes(a) || !ids.includes(b) || ![a, b].some((key) => expeditionData().visited[key])) continue;
    c.beginPath(); c.moveTo(...pos(a)); c.lineTo(...pos(b)); c.stroke();
  }
  ui.custom.markers = ids.map((key) => {
    const [px, py] = pos(key);
    drawDiamond(c, px, py, "#101932", 6);
    drawDiamond(c, px, py, key === current ? "#53f5db" : key === id ? "#ffdf80" :
      { Descoberta: "#fff0bc", "Por descobrir": "#c4a86c", Bloqueada: "#92a1bc" }[worldStatus(key)], key === id ? 4 : 3);
    return { key, x: px - 7, y: py - 7, w: 14, h: 14 };
  });
  drawText(c, `${region.name} · ${worldStatus(id)}`, 12, 178, "#ffda92");
  drawText(c, `Nv. recomendado ${region.level}${id === current ? " · Você está aqui" : ""}`, 12, 188, "#8de3dc");
  const loot = expeditionData().loot;
  const text = region.resource
    ? `${region.resource}: ${loot[region.resource] ?? 0}  R ${loot[`${region.resource} · Raro`] ?? 0}  E ${loot[`${region.resource} · Elite`] ?? 0}  C ${loot[`${region.resource} · Chefe`] ?? 0}`
    : region.info;
  drawText(c, truncateText(text, 294), 12, 198, "#f6efd9");
  drawText(c, truncateText(region.resource ? region.info : "Viagem: destinos visitados após despertar o Templo.", 294), 12, 208, "#afc1e0");
  drawChoiceGrid(c, ui.choices, ui.sel, 12, 219, 296, 4, 14, 15, ui.hits, true);
}
function recordVisit() {
  const data = expeditionData();
  const id = MAP_FILES[state.map];
  data.visited[id] = true;
  // A pre-V3 save already passed these campaign regions.
  for (const [area, threshold] of [["city", 0], ["lab", 2], ["forest", 4], ["temple", 7], ["fortress", 9]])
    if (state.step >= threshold) data.visited[area] = true;
}
function bagMaterial(name, count = 1) {
  const { loot } = expeditionData();
  loot[name] = (loot[name] ?? 0) + count;
}
function tone(hz, d = 0.14, type = "triangle", vol = 0.035, delay = 0) {
  if (muted || !audio) return;
  let o = audio.createOscillator(),
    a = audio.createGain(),
    t = audio.currentTime + delay;
  o.type = type;
  o.frequency.value = hz;
  a.gain.setValueAtTime(0.001, t);
  a.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  a.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(a);
  a.connect(audio.destination);
  o.start(t);
  o.stop(t + d + 0.02);
}
function sound(on) {
  muted = !on;
  if (on) {
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
    } catch {
      muted = true;
    }
  }
  $("#sound span").textContent = muted ? "SOM: OFF" : "SOM: ON";
}
$("#sound").onclick = () => sound(muted);
setInterval(() => {
  if (muted) return;
  let chords = [
      [52, 59, 66, 71],
      [48, 55, 62, 64],
      [55, 62, 69, 71],
      [50, 57, 64, 66],
      [53, 60, 64, 69],
      [48, 55, 62, 67],
    ],
    n = musicIndex++,
    ch = chords[Math.floor(n / 8) % 6],
    seq = [0, 2, 1, 3, 2, 1, 3, 1],
    hz = (m) => 440 * 2 ** ((m - 69) / 12);
  tone(hz(ch[seq[n % 8]] + (fight ? 12 : 0)), 0.39, "triangle", 0.028);
  if (n % 4 === 0) tone(hz(ch[0] - 12), 0.65, "sine", 0.055);
}, 310);
function modal(title, text, choices, who) {
  keys.clear();
  $("#modal").hidden = false;
  let p = $("#panel");
  p.replaceChildren();
  let h = document.createElement("h2");
  h.textContent = title;
  p.append(h);
  let m = document.createElement("p");
  m.textContent = text;
  p.append(m);
  let row = document.createElement("div");
  row.className = "actions";
  p.append(row);
  let list = choices.map(([label, fn, disabled], i) => ({ label, fn, disabled: !!disabled, i }));
  list.forEach((c) => {
    let b = document.createElement("button");
    b.textContent = c.label;
    b.disabled = c.disabled;
    b.onclick = () => {
      if (b.disabled) return;
      tone(560, 0.07);
      c.fn();
    };
    row.append(b);
  });
  let sel = list.findIndex((c) => !c.disabled);
  ui = {
    type: "modal",
    title,
    text,
    choices: list,
    sel: sel < 0 ? 0 : sel,
    who,
    hits: [],
    custom: null,
  };
  dialogNext = list.length === 1 ? list[0].fn : null;
}
function close() {
  dialogNext = null;
  ui = null;
  $("#modal").hidden = true;
  $("#panel").replaceChildren();
  keys.clear();
  if (state) hud();
}
function choose(i) {
  if (!ui || ui.type !== "modal") return;
  let c = ui.choices[i];
  if (!c || c.disabled) return;
  tone(560, 0.07);
  c.fn();
}
function stepChoice(dir) {
  if (!ui || ui.type !== "modal") return;
  let n = ui.choices.length;
  for (let k = 1; k <= n; k++) {
    let i = (ui.sel + dir * k + n * 8) % n;
    if (!ui.choices[i].disabled) {
      ui.sel = i;
      tone(360, 0.035);
      return;
    }
  }
}
function confirmUI() {
  if (!ui || ui.type !== "modal") return;
  if (ui.choices.length === 1) {
    if (dialogNext) dialogNext();
  } else choose(ui.sel);
}
function lines(list, done = close) {
  let i = 0;
  function next() {
    if (i === list.length) {
      close();
      done();
      return;
    }
    let [title, text, who] = list[i++];
    modal(title, text, [[i === list.length ? "Concluir ▸" : "Avançar ▸", next]], who);
  }
  next();
}
function guide() {
  modal(
    "Manual do aventureiro",
    "Mova-se com WASD, setas ou o direcional na tela. Aproxime-se de alguém ou de um cristal e pressione E, Espaço ou A. Os losangos dourados marcam seu objetivo. Nas batalhas, defender recupera energia e protege o grupo. A mochila (I) guarda itens e o diário.",
    [["Entendi", close]],
  );
}
$("#guide").onclick = guide;
const tasks = [
  "Encontre a astrônoma junto à fonte.",
  "Procure o prisma ancestral no laboratório.",
  "Teste a armadura contra o sentinela.",
  "Encontre Íris no bosque oriental.",
  "Liberte Téo das raízes sombrias.",
  "Procure Luma na clareira.",
  "Abra o templo e afine os três cristais.",
  "Desperte o coração do templo.",
  "Atravesse a fortaleza e quebre os dois selos.",
  "Desafie o Imperador do Eclipse.",
  "Volte à fonte da Cidade Estelar.",
  "A cidade voltou a brilhar.",
];
function hud() {
  $("#region").textContent = sceneTitle();
  let objective = tasks[state.step];
  if (state.step === 0 && state.flags.survey)
    objective = state.flags.tape
      ? "Leve a fita do relógio a Celina."
      : "Examine o relógio a oeste da fonte.";
  if (state.step === 1 && state.map === 1 && !state.flags.lens)
    objective = "Ajuste a lente no banco de memória.";
  if (state.step === 5 && !state.flags.nest) objective = "Encontre a semente no ninho de âmbar.";
  $("#quest").textContent = "◆ " + objective;
}
function setstep(n) {
  state.step = n;
  hud();
  save();
}
function start(s) {
  state = s;
  recordVisit();
  mode = "world";
  document.body.className = "playing";
  $("#cover").hidden = true;
  $("#hud").hidden = false;
  $("#touch").hidden = false;
  close();
  buildMap();
  save();
  if (!state.flags.intro) {
    lines(
      [
        [
          "Prólogo · A noite sem norte",
          "A quinta estrela apagou durante a festa das lanternas. Depois vieram as outras, uma a uma.",
        ],
        [
          "Ari",
          "O relógio da torre ainda anda. Mas todas as sombras apontam para a mesma janela… a do laboratório.",
          0,
        ],
        [
          "Rádio de emergência",
          "A astrônoma Celina aguarda na fonte. Ela foi a última pessoa a ver os cristais acesos.",
        ],
      ],
      () => {
        state.flags.intro = true;
        save();
      },
    );
  }
}
function newGame() {
  sound(true);
  start(fresh());
}
$("#play").onclick = () =>
  load()
    ? modal("Nova aventura", "Começar de novo substituirá a jornada salva neste navegador.", [
        ["Começar", newGame],
        ["Voltar", close],
      ])
    : newGame();
$("#resume").disabled = !load();
$("#resume").onclick = () => {
  let s = load();
  if (s) {
    sound(true);
    start(s);
  }
};
function title() {
  save();
  fight = null;
  close();
  mode = "title";
  state = null;
  document.body.className = "title";
  $("#cover").hidden = false;
  $("#hud").hidden = true;
  $("#touch").hidden = true;
}
document.body.className = "title";
function bag() {
  if (!state || fight || (ui && ui.type === "modal" && !$("#modal").hidden)) return;
  modal(
    "Mochila de Ari",
    `Nível ${level()} · ${state.xp} EXP · ${state.coins} créditos · ${state.items} tônicos. Vitalidade: ${state.hp}/${maxHP()}. Energia: ${state.en}/30. Equipe: ${state.team.map((i) => names[i]).join(", ")}.`,
    [
      [
        "Usar tônico",
        () => {
          state.items--;
          state.hp = Math.min(maxHP(), state.hp + 48);
          save();
          bag();
        },
        state.items < 1 || state.hp >= maxHP(),
      ],
      [
        "Diário",
        () =>
          modal(
            "Diário estelar",
            `${regions[state.map]} — ${tasks[state.step]} Cristais afinados: ${state.runes.length}/3.`,
            [["Voltar", bag]],
          ),
      ],
      [
        "Som: " + (muted ? "off" : "on"),
        () => {
          sound(muted);
          bag();
        },
      ],
      ["Tela inicial", title],
      ["Mapa-múndi", openWorldMap],
      ["Fechar", close],
    ],
  );
}
$("#bag").onclick = bag;
function change(map, x, y) {
  state.map = map;
  state.room = null;
  state.roomReturn = null;
  state.x = x;
  state.y = y;
  recordVisit();
  buildMap();
  effect = { kind: "fade", at: clock };
  hud();
  save();
}
function enterRoom(room, back) {
  const door = back || CITY_DOORS.find((d) => d.room === room) || { backX: 280, backY: 190 };
  state.room = room;
  state.roomReturn = { x: door.backX, y: door.backY };
  state.x = 160;
  state.y = 172;
  buildMap();
  effect = { kind: "fade", at: clock };
  hud();
  save();
}
function leaveRoom() {
  const ret = state.roomReturn || { x: 280, y: 190 };
  state.room = null;
  state.roomReturn = null;
  state.x = ret.x;
  state.y = ret.y;
  buildMap();
  effect = { kind: "fade", at: clock };
  hud();
  save();
}
function object(x, y, type, label, use, id = 0, mark = () => false) {
  entry.push({ x, y, type, label, use, id, mark });
}
function portal(x, y, label, map, nx, ny, allow = () => true) {
  object(x, y, "gate", label, () =>
    allow()
      ? change(map, nx, ny)
      : modal("Passagem selada", tasks[state.step], [["Voltar", close]]),
  );
}
function npc(x, y, id, label, fn, mark) {
  object(x, y, "npc", label, fn, id, mark);
}
function tell(t, s, id) {
  lines([[t, s, id]]);
}
function chest(x, y, k) {
  object(
    x,
    y,
    "chest",
    "Baú de viagem",
    () => {
      if (state.flags[k]) return tell("Baú vazio", "Você já recolheu os suprimentos.");
      state.flags[k] = true;
      state.items += 2;
      state.coins += 5;
      save();
      tell(
        "Suprimentos encontrados",
        "Dois tônicos e cinco créditos, guardados para quem ousasse atravessar a noite.",
      );
    },
    k,
  );
}
function openOrbeShop() {
  modal(
    "Armazém de Orbe",
    `Tônico de amora: recupera 48 PV. Preço: 4 créditos. Saldo: ${state.coins}.`,
    [
      [
        "Comprar",
        () => {
          state.coins -= 4;
          state.items++;
          save();
          tell("Orbe", "Tônico guardado na mochila.", 3);
        },
        state.coins < 4,
      ],
      ["Sair", close],
    ],
    3,
  );
}
function buildRoomEntries() {
  const room = state.room;
  object(160, 203, "door", "Sair para a Cidade Estelar", () => leaveRoom());
  if (room === "atelier") {
    npc(160, 102, 3, "Loja de Orbe", openOrbeShop);
  } else if (room === "observatory") {
    npc(100, 132, 2, "Aprendiz Lia", () =>
      tell(
        "Aprendiz Lia",
        "O telescópio foi apontado para o eclipse antes de o céu escurecer. A luneta ainda guarda parte da luz.",
        2,
      ),
    );
    object(238, 134, "orb", "Mapa celeste", () => {
      lines(
        [
          [
            "Mapa celeste",
            "Cinco estrelas formam uma coroa sobre Orbe. Cada uma responde a um juramento diferente.",
          ],
          ["Ari", "Cinco luzes... e todas apontam para a mesma cidade.", 0],
        ],
        () => {
          if (!state.flags.observatory_gift) {
            state.flags.observatory_gift = true;
            state.items += 1;
            save();
            tell(
              "Reserva do observatório",
              "Entre as lentes há um tônico de reserva. Leve-o; a noite ainda é longa.",
            );
          }
        },
      );
    });
  } else if (room === "clock") {
    npc(126, 120, 3, "Mestra Relojoeira", () =>
      tell(
        "Mestra Relojoeira",
        "Os sinos não marcam horas: marcam lugares. Quando os cinco cristais cantarem juntos, a torre saberá voltar para casa.",
        3,
      ),
    );
    object(238, 152, "orb", "Mecanismo da torre", () =>
      lines([
        [
          "Mecanismo da torre",
          "Uma engrenagem de prata gira ao contrário das outras. No centro, um cristal minúsculo pulsa em azul.",
        ],
        ["Ari", "Mesmo roubada, a luz deixou um rastro.", 0],
      ]),
    );
  } else if (room === "greenhouse") {
    npc(112, 150, 2, "Jardineira", () => {
      if (state.flags.greenhouse_gift)
        return tell(
          "Jardineira",
          "As flores-lanterna abrem quando alguém conversa com elas. Boa viagem, aventureiro.",
          2,
        );
      lines(
        [
          [
            "Jardineira",
            "As flores-lanterna fecham quando o medo passa. Leve duas mudas; elas curam no escuro.",
            2,
          ],
          ["Ari", "Vou cuidar delas como se fossem brasas.", 0],
        ],
        () => {
          state.flags.greenhouse_gift = true;
          state.items += 2;
          save();
          tell("Mudas de orvalho", "Dois tônicos de orvalho foram guardados na mochila.");
        },
      );
    });
    object(160, 124, "orb", "Flor-lanterna", () =>
      lines([
        [
          "Flor-lanterna",
          "As pétalas viram para a fonte de cristal. Mesmo dentro de uma estufa, elas sabem onde está a luz.",
        ],
        ["Ari", "Então existe uma raiz entre a cidade e o templo.", 0],
      ]),
    );
  } else if (room === "workshop") {
    npc(160, 132, 3, "Mestre de Armas", () => {
      if (state.flags.training)
        return tell(
          "Mestre de Armas",
          "O autômato de treino voltou para a bancada. A sincronia da sua equipe está mais firme que ontem.",
          3,
        );
      modal(
        "Teste de sincronia",
        "Um autômato de madeira e cobre espera na bancada. Quer testar seus reflexos numa batalha de treino?",
        [
          [
            "Lutar",
            () =>
              battle("Autômato de treino", 0, () => {
                state.flags.training = true;
                state.coins += 8;
                save();
                tell(
                  "Mestre de Armas",
                  "Nada mal! O autômato nunca perdeu tão depressa. Leve estes oito créditos e pratique a defesa.",
                  3,
                );
              }),
          ],
          ["Agora não", close],
        ],
        3,
      );
    });
  } else if (room === "inn") {
    npc(130, 132, 4, "Estalajadeira", () =>
      modal(
        "Pousada da Estrela",
        "Quarto aquecido, caldo de ervas e uma janela voltada para a fonte. Deseja descansar?",
        [
          [
            "Descansar (grátis)",
            () => {
              state.hp = maxHP();
              state.en = 30;
              save();
              modal(
                "Amanhecer",
                "Você acordou com a respiração calma. Vitalidade e energia restauradas.",
                [["Agradecer", close]],
                4,
              );
            },
          ],
          ["Só passar", close],
        ],
        4,
      ),
    );
  }
}
function buildMap() {
  entry = [];
  blocks = [];
  let m = state.map;
  regionBlocks(m);
  if (m === 0 && !state.room) {
    npc(
      272,
      158,
      1,
      "Celina",
      () => {
        if (state.step === 10) return ending();
        if (state.step !== 0)
          return tell(
            "Celina",
            "Há um som que só se ouve quando as cinco pedras cantam juntas.",
            1,
          );
        lines(
          [
            [
              "Celina",
              "Não foi uma queda de energia, Ari. Alguém arrancou a luz dos cristais por dentro.",
              1,
            ],
            [
              "Ari",
              "Minha mãe desenhava esse símbolo. Dizia que era uma porta, nunca uma arma.",
              0,
            ],
            [
              "Celina",
              "Leve a chave ao laboratório, a leste. Se a porta ainda se lembrar dela, talvez escute você também.",
              1,
            ],
          ],
          () => setstep(1),
        );
      },
      () => [0, 10].includes(state.step),
    );
    npc(372, 246, 4, "Guardadora de lanternas", () =>
      tell(
        "Mina",
        "Quando alguém se perde, penduramos uma luz na janela. Hoje vou pendurar cinco.",
        4,
      ),
    );
    portal(526, 160, "Laboratório →", 1, 48, 158, () => state.step >= 1);
    chest(40, 142, "citybox");
    for (const door of CITY_DOORS)
      object(door.x, door.y, "door", door.label, () => enterRoom(door.room, door));
  }
  if (state.room) buildRoomEntries();
  if (m === 1 && !state.room) {
    portal(32, 156, "← Cidade", 0, 490, 155);
    portal(525, 156, "Bosque →", 2, 42, 160, () => state.step >= 3);
    object(
      268,
      114,
      "crystal",
      "Prisma ancestral",
      () => {
        if (state.step !== 1)
          return tell(
            "Arquivo do prisma",
            "Protocolo de ressonância: cinco frequências, uma equipe.",
          );
        lines(
          [
            [
              "Arquivo 07",
              "As armaduras não obedecem a ordens. Elas amplificam uma promessa. Qual é a sua?",
            ],
            ["Ari", "Ninguém vai ficar para trás. Nem quem ainda não sabe lutar.", 0],
          ],
          () => transform(0, () => setstep(2)),
        );
      },
      0,
      () => state.step === 1,
    );
    npc(
      365,
      200,
      1,
      "Nilo",
      () => {
        if (state.step !== 2)
          return tell(
            "Nilo",
            "O portão reconhece uma assinatura de gelo. Deixa essa parte comigo.",
            1,
          );
        lines(
          [
            [
              "Nilo",
              "Projetei este sentinela para deter intrusos. O Eclipse reescreveu a última linha do programa!",
              1,
            ],
          ],
          () => battle("Sentinela de cobre", 0, () => transform(1, () => setstep(3))),
        );
      },
      () => state.step === 2,
    );
    chest(143, 236, "labbox");
  }
  if (m === 2) {
    portal(27, 158, "← Laboratório", 1, 500, 156);
    portal(530, 158, "Templo →", 3, 45, 159, () => state.step >= 6);
    npc(
      166,
      102,
      2,
      "Íris",
      () => {
        if (state.step !== 3)
          return tell(
            "Íris",
            "O musgo cresce na face quente das pedras. Até no escuro ele sabe para onde ir.",
            2,
          );
        lines(
          [
            [
              "Íris",
              "Essas raízes não estão mortas. Estão assustadas. Posso abrir caminho se vocês distraírem a matriarca.",
              2,
            ],
          ],
          () => battle("Mariposa de obsidiana", 1, () => transform(2, () => setstep(4))),
        );
      },
      () => state.step === 3,
    );
    npc(
      394,
      232,
      3,
      "Téo",
      () => {
        if (state.step !== 4)
          return tell("Téo", "Eu segurava o teto da mina. Agora seguro a linha de frente.", 3);
        tellRescue();
      },
      () => state.step === 4,
    );
    npc(
      428,
      92,
      4,
      "Luma",
      () => {
        if (state.step !== 5)
          return tell("Luma", "Mesmo quebrado, um cristal ainda refrata luz.", 4);
        lines(
          [
            ["Luma", "Não existe cura para o medo. Existe uma mão para segurar até ele passar.", 4],
            ["Ari", "Então venha. Há cinco encaixes no prisma e um ainda espera por você.", 0],
          ],
          () => transform(4, () => setstep(6)),
        );
      },
      () => state.step === 5,
    );
    chest(101, 244, "forestbox");
  }
  if (m === 3) {
    portal(29, 158, "← Bosque", 2, 503, 158);
    portal(528, 158, "Fortaleza →", 4, 42, 157, () => state.step >= 8);
    [
      [158, 103, 1],
      [277, 222, 2],
      [396, 103, 0],
    ].forEach(([x, y, id]) =>
      object(
        x,
        y,
        "crystal",
        elements[id],
        () => rune(id),
        id,
        () => state.step === 6 && !state.runes.includes(id),
      ),
    );
    object(
      280,
      101,
      "orb",
      "Coração do templo",
      () => {
        if (state.step !== 7)
          return tell(
            "Inscrição",
            "Primeiro, o gelo guarda a semente. Depois, a folha respira. Por fim, a chama floresce.",
          );
        lines(
          [
            [
              "Memória do templo",
              "O Imperador foi um guardião. Tentou proteger todos os futuros apagando qualquer escolha. Agora chama o silêncio de paz.",
            ],
          ],
          () =>
            battle("Guardião dos futuros", 2, () => {
              setstep(8);
              tell(
                "Constelação desperta",
                "Os cinco cristais agora respondem uns aos outros. A formação estelar está pronta.",
              );
            }),
        );
      },
      0,
      () => state.step === 7,
    );
  }
  if (m === 4) {
    portal(27, 158, "← Templo", 3, 505, 158);
    [
      [173, 93, 0],
      [358, 235, 1],
    ].forEach(([x, y, id]) =>
      object(
        x,
        y,
        "seal",
        "Selo " + (id ? "lunar" : "solar"),
        () => {
          let k = "seal" + id;
          if (state.flags[k]) return tell("Selo livre", "A corrente já foi rompida.");
          battle(id ? "Arauto lunar" : "Carcereiro solar", 3, () => {
            state.flags[k] = true;
            if (state.flags.seal0 && state.flags.seal1) setstep(9);
            save();
            tell(
              "Corrente partida",
              state.step === 9
                ? "O trono do Imperador está ao alcance."
                : "O outro selo ainda alimenta o trono.",
            );
          });
        },
        id,
        () => state.step === 8 && !state.flags["seal" + id],
      ),
    );
    object(
      463,
      186,
      "boss",
      "Trono do Eclipse",
      () => {
        if (state.step !== 9)
          return tell("Campo de força", "Duas correntes ligam a armadura aos selos.");
        lines(
          [
            [
              "Imperador do Eclipse",
              "Vocês chamam de esperança aquilo que ainda não aprenderam a perder.",
            ],
            ["Ari", "E você chama de proteção um mundo onde ninguém pode acordar.", 0],
          ],
          () => bossPhase(),
        );
      },
      0,
      () => state.step === 9,
    );
  }
  if (!state.room) enrichRegion();
  if (!state.room) registerExpeditionEntries();
  initFieldMobs();
}
function registerExpeditionEntries() {
  const id = MAP_FILES[state.map];
  for (const route of WORLD.routes) {
    const endpoints = [route.a, route.b];
    const here = endpoints.findIndex(([key]) => key === id);
    if (here < 0) continue;
    const [, x, y] = endpoints[here];
    const [to, , , nx, ny] = endpoints[1 - here];
    const label = route.secret && !expeditionData().visited.temple_vault ? "Inscrição velada" : WORLD.regions[to].name;
    object(x, y, "gate", label, () => state.step >= route.step
      ? change(MAP_FILES.indexOf(to), nx, ny)
      : tell("Rota selada", "A rota responde quando o prisma avança na missão principal."));
  }
  const region = expeditionArea();
  if (!region) return;
  for (const [i, [x, y]] of region.nodes.entries()) {
    const key = `${id}:node:${i}`;
    object(x, y, "resource", region.resource, () => {
      const data = expeditionData(), now = Date.now();
      const wait = Math.ceil(((data.ready[key] ?? 0) - now) / 1000);
      if (wait > 0) return tell("Recurso esgotado", `O veio volta a brilhar em ${wait} s.`);
      const first = !data.loot[region.resource];
      bagMaterial(region.resource);
      data.ready[key] = now + 60000;
      save();
      tell("Coleta · " + region.resource, first ? `+1 ${region.resource}. Eco ancestral: ${region.info}` : `+1 ${region.resource}.`);
    }, key);
  }
}
// ---------- optional field monsters (visible roaming battles) ----------
function initFieldMobs() {
  promptMob = null;
  if (state.room) {
    fieldMobs = [];
    return;
  }
  fieldMobs = FIELD_MOBS.filter((m) => m.map === state.map).map((m) => ({
    ...m,
    active: true,
    respawnAt: 0,
    phase: m.x * 0.031 + m.y * 0.017,
  }));
  if (state.map === 2) {
    for (const [key, x, y, spare, kind, lvl, name, rank, respawn] of SR.getMap("forest").southMobs ?? []) {
      const id = `forest:south:${key}`;
      fieldMobs.push({ id, x, y, kind, lvl, name, rank, respawn,
        sprite: `pkg.monster.spare.${spare}`, resource: "Cristal da clareira",
        active: (expeditionData().ready[id] ?? 0) <= Date.now(), phase: x * 0.014 + y * 0.018 });
    }
  }
  const region = expeditionArea();
  if (!region) return;
  for (const [i, [x, y, kind, name, rank, respawn]] of region.mobs.entries()) {
    const id = `${MAP_FILES[state.map]}:mob:${i}`;
    fieldMobs.push({ id, x, y, kind, rank, respawn, name: `${name} · ${rank}`,
      lvl: region.level + Math.max(0, i - 1), active: (expeditionData().ready[id] ?? 0) <= Date.now(),
      phase: i * .7, resource: region.resource });
  }
}
function nearMob() {
  if (state.room || mode !== "world" || ui) return null;
  let best = null,
    bd = 27;
  for (const m of fieldMobs) {
    if (!m.active) continue;
    const d = Math.hypot(state.x - m.x, state.y - m.y);
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  return best;
}
function fightMob(mob) {
  if (!mob || !mob.active || mode !== "world") return;
  tone(392, 0.09, "square");
  battle(`${mob.name} · Nv.${mob.lvl}`, mob.kind, () => {
    mob.active = false;
    mob.respawnAt = clock + 45;
  });
  fight.sprite = mob.sprite;
  if (mob.rank) {
    const tier = ["Comum", "Raro", "Elite", "Chefe"].indexOf(mob.rank);
    fight.expedition = { mob, bonus: tier * 9, damage: tier * 2,
      material: tier ? `${mob.resource} · ${mob.rank}` : mob.resource };
    fight.hp = fight.max += tier * 21;
  }
}
function showSkillInfo(i) {
  const hero = state.team.includes(i) ? i : null;
  if (hero == null) return;
  const extra =
    hero === 4
      ? " Também recupera 30 PV do grupo."
      : hero === 2
        ? " Pode anular o contra-ataque do inimigo."
        : hero === 1
          ? " Reduz pela metade o dano de golpes pesados."
          : hero === 3
            ? " Acrescenta dano de Raio aos ataques."
            : " É o golpe concentrado do líder da equipe.";
  modal(
    `${names[hero]} · ${elements[hero]}`,
    `${powers[hero]}. Habilidade de ${elements[hero].toLowerCase()} usada em batalha; custa 4 de energia (EN).${extra}`,
    [["Entendi", close]],
    hero,
  );
}
function enrichRegion() {
  const replace = (label, fn) => {
    let o = entry.find((e) => e.label === label);
    let use = o.use;
    o.use = () => fn(use);
  };
  if (state.map === 0) {
    object(
      136,
      216,
      "orb",
      "Relógio astral",
      () => {
        modal(
          "O relógio sem norte",
          "No mostrador, a estrela vermelha está imóvel. As outras quatro giram ao contrário. Uma fita perfurada ainda sai do mecanismo.",
          [
            [
              "Ler a fita",
              () => {
                state.flags.tape = true;
                save();
                lines([
                  [
                    "Último registro · 23h58",
                    "Um pulso entrou pela rede subterrânea. Frequência de origem: laboratório. Destino: o antigo trono.",
                  ],
                  ["Ari", "Não foram cinco falhas. Foi um único chamado.", 0],
                ]);
              },
            ],
            ["Voltar", close],
          ],
        );
      },
      0,
      () => state.flags.survey && !state.flags.tape,
    );
    replace("Celina", (next) => {
      if (state.step === 0 && !state.flags.tape) {
        state.flags.survey = true;
        save();
        return lines([
          [
            "Celina",
            "Ari, o relógio no caminho oeste registra cada pulso de luz. Veja se existe uma fita na engrenagem.",
            1,
          ],
          ["Ari", "Se foi uma falha da rede, deve ter deixado um rastro.", 0],
        ]);
      }
      next();
    });
  }
  if (state.map === 1) {
    object(
      125,
      129,
      "orb",
      "Banco de memória",
      () => {
        if (state.flags.lens)
          return tell("Banco de memória", "O alinhamento polar está gravado no prisma.");
        mirrorRoom(() => {
          state.flags.lens = true;
          save();
          lines([
            [
              "Arquivo recuperado",
              "Um mapa em espelho estava enviando energia ao receptor errado. Nilo reverte a polaridade da lente.",
              1,
            ],
            [
              "Mensagem de Ema",
              "Se meu filho encontrar este arquivo, diga a ele: uma armadura não escolhe o mais forte. Escolhe alguém disposto a escutar.",
            ],
          ]);
        });
      },
      1,
      () => state.step === 1 && !state.flags.lens,
    );
    replace("Prisma ancestral", (next) => {
      if (state.step === 1 && !state.flags.lens)
        return tell(
          "Prisma adormecido",
          "O projetor não consegue focar a imagem. Corrija a lente no banco de memória, a oeste.",
        );
      next();
    });
  }
  if (state.map === 2) {
    object(
      273,
      183,
      "orb",
      "Ninho de âmbar",
      () => {
        if (state.flags.nest)
          return tell(
            "Ninho de âmbar",
            "Pequenas mariposas voltam ao ninho. A floresta não esquece um gesto gentil.",
          );
        modal(
          "Um ruído na casca",
          "Uma mariposa ainda está presa na resina. Atrás dela, algo grande se move na folhagem.",
          [
            [
              "Proteger o ninho",
              () =>
                battle("Vigia das raízes", 1, () => {
                  state.flags.nest = true;
                  state.items += 2;
                  save();
                  lines([
                    ["Íris", "Ela não atacava os viajantes. Estava tentando proteger a cria.", 2],
                    [
                      "Presente do bosque",
                      "Duas bagas de âmbar foram guardadas como tônicos. Entre as raízes há uma semente luminosa.",
                    ],
                  ]);
                }),
            ],
            ["Deixar em paz", close],
          ],
        );
      },
      2,
      () => state.step === 5 && !state.flags.nest,
    );
    replace("Luma", (next) => {
      if (state.step === 5 && !state.flags.nest)
        return tell(
          "Luma",
          "Preciso de uma semente de âmbar para curar esta clareira. Procure o ninho junto à trilha central.",
          4,
        );
      next();
    });
  }
  if (state.map === 3) {
    const trials = {
      1: [
        "O espelho de inverno",
        "O frio congela a passagem e o espelho só devolve uma das três vozes. Qual som atravessa o gelo sem derretê-lo?",
        ["O crepitar do fogo", "A vibração de uma nota", "O estrondo de um raio"],
        1,
        "Nilo encosta a lança no gelo. Uma nota pura viaja até o outro lado.",
      ],
      2: [
        "As duas raízes",
        "Uma raiz aperta a pedra enquanto outra busca água por baixo dela. Só é possível acelerar o crescimento de uma delas.",
        ["A que prende a pedra", "As duas de uma vez", "A que procura água"],
        2,
        "A raiz encontra a nascente. A pedra se ergue sem se partir.",
      ],
      0: [
        "O braseiro apagado",
        "O fogo ancestral não consome madeira: consome lembranças oferecidas livremente. O que Ari coloca no altar?",
        ["Uma lembrança sua", "A memória do Imperador", "A chave de Celina"],
        0,
        "Ari relembra a voz de sua mãe. A chama cresce, mas a lembrança permanece.",
      ],
    };
    for (let id of [1, 2, 0])
      replace(elements[id], (next) => {
        if (state.step !== 6 || [1, 2, 0][state.runes.length] !== id || state.flags["trial" + id])
          return next();
        let [t, q, opts, answer, out] = trials[id];
        modal(
          t,
          q,
          opts.map((o, i) => [
            o,
            () => {
              if (i !== answer)
                return tell(
                  "O templo aguarda",
                  "A luz vacila e volta a se fechar. Releia a inscrição e tente outra resposta.",
                );
              state.flags["trial" + id] = true;
              lines([[names[id], out, id]], next);
            },
          ]),
          id,
        );
      });
  }
}
// Four independently rotating mirrors route a visible beam through the laboratory.
function mirrorRoom(done) {
  const mirrors = [
    [2, 3, 1],
    [2, 1, 1],
    [5, 1, 0],
    [5, 4, 0],
  ];
  const dir = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  function render() {
    let x = 0,
      y = 3,
      d = 0,
      path = [[x, y]],
      solved = false,
      seen = new Set();
    while (!seen.has(`${x}:${y}:${d}`)) {
      seen.add(`${x}:${y}:${d}`);
      x += dir[d][0];
      y += dir[d][1];
      path.push([x, y]);
      if (x === 7 && y === 4) {
        solved = true;
        break;
      }
      if (x < 0 || x > 7 || y < 0 || y > 5) break;
      let mirror = mirrors.find((m) => m[0] === x && m[1] === y);
      if (mirror) d = (mirror[2] ? [1, 0, 3, 2] : [3, 2, 1, 0])[d];
    }
    modal(
      "Óptica do prisma",
      solved
        ? "Feixe estável. A memória de navegação voltou a responder."
        : "Gire os quatro espelhos para conduzir o feixe azul da entrada até o receptor dourado.",
      solved
        ? [["Recuperar arquivo", done]]
        : [
            ...mirrors.map((_, i) => [
              "Girar " + (i + 1),
              () => {
                mirrors[i][2] ^= 1;
                render();
              },
            ]),
            ["Voltar", close],
          ],
    );
    ui.custom = {
      type: "optic",
      cols: 8,
      rows: 6,
      mirrors,
      path,
      solved,
      grid: null,
      pick(col, row) {
        if (solved) return;
        const m = mirrors.find((v) => v[0] === col && v[1] === row);
        if (m) {
          m[2] ^= 1;
          tone(680, 0.08);
          render();
        }
      },
    };
  }
  render();
}
function tellRescue() {
  modal(
    "Téo · A mina silenciosa",
    "Uma teia condutora prende o mineiro. A descarga salta entre os fios molhados. Como interromper a corrente?",
    [
      [
        "Congelar os fios",
        () =>
          lines(
            [
              ["Nilo", "Gelo puro não conduz. Agora, Téo!", 1],
              ["Téo", "Com o chão firme, basta uma martelada!", 3],
            ],
            () => transform(3, () => setstep(5)),
          ),
      ],
      [
        "Cortar com metal",
        () =>
          tell(
            "Íris",
            "O metal esquenta antes de tocar na corrente. Precisamos isolar os fios.",
            2,
          ),
      ],
      ["Recuar", close],
    ],
    3,
  );
}
function transform(id, done) {
  if (!state.team.includes(id)) state.team.push(id);
  state.hp = maxHP();
  state.en = 30;
  effect = { kind: "transform", at: clock, id };
  [0, 4, 7, 12].forEach((n, i) => tone(330 * 2 ** (n / 12), 0.5, "triangle", 0.07, i * 0.12));
  modal(
    names[id] + " · Armadura de " + elements[id],
    `O prisma se abre em um arco de ${elements[id].toLowerCase()}. ${names[id]} despertou ${powers[id]}! Vitalidade e energia restauradas.`,
    [
      [
        "Seguir jornada",
        () => {
          close();
          done();
          save();
        },
      ],
    ],
    id,
  );
}
function rune(id) {
  if (state.step !== 6 || state.runes.includes(id))
    return tell("Cristal afinado", "A pedra mantém sua nota no acorde.");
  if (id !== [1, 2, 0][state.runes.length])
    return tell("Eco dissonante", "A pedra não responde. A inscrição do coração revela a ordem.");
  state.runes.push(id);
  tone(330 + 100 * state.runes.length, 0.5);
  if (state.runes.length === 3) setstep(7);
  save();
  tell(
    "Ressonância de " + elements[id],
    state.step === 7
      ? "As três notas se tornam um só acorde. Toque o coração do templo."
      : "Uma nota permanece no ar. Encontre a seguinte.",
  );
}
function ending() {
  lines(
    [
      [
        "Celina",
        "A primeira lanterna voltou a acender antes do amanhecer. Depois outra, e outra. Ninguém precisou pedir.",
        1,
      ],
      ["Ari", "Na praça agora há cinco sombras. E todas apontam para casa.", 0],
      [
        "Epílogo · Uma sexta estrela",
        "Muito além dos anéis de Orbe, uma pequena luz responde ao prisma. Luma sorri. Esta história terminou. O céu, não.",
      ],
    ],
    () => {
      state.won = true;
      setstep(11);
      modal(
        "Fim · Star Rangers: O Despertar",
        "Os cinco cristais voltaram a brilhar. Obrigado por proteger a Cidade Estelar.",
        [
          ["Explorar a cidade", close],
          ["Tela inicial", title],
        ],
      );
    },
  );
}
function battle(name, kind, onWin, boss = -1) {
  close();
  mode = "battle";
  keys.clear();
  let hp = boss < 0 ? [64, 86, 128, 146][kind] : [142, 168, 190][boss];
  fight = {
    name,
    kind,
    boss,
    hp,
    max: hp,
    turn: 0,
    charge: 0,
    onWin,
    msg: "Escolha a primeira ação.",
    dmg: 0,
    stamp: -9,
  };
  ui = null;
  $("#touch").hidden = true;
  $("#hud").hidden = true;
  battleMenu();
}
function battleMenu() {
  if (!fight) return;
  let f = fight,
    id = state.team[f.turn % state.team.length],
    nova = f.boss === 2 && f.hp <= 45;
  modal(
    `${names[id]} · ${elements[id]}   |   Nível ${level()}`,
    f.msg,
    [
      ["Atacar", () => strike("hit")],
      [powers[id] + " (4)", () => strike("skill"), state.en < 4],
      ["Defender", () => strike("guard")],
      [`Tônico (${state.items})`, () => strike("item"), !state.items],
      ...(state.team.length === 5 && state.step >= 8
        ? [
            [
              nova ? "Supernova estelar" : "Ataque combinado",
              () => strike("combo"),
              !nova && f.charge < 3,
            ],
          ]
        : []),
    ],
    id,
  );
  if (ui) ui.battleInfo = `PV ${state.hp}/${maxHP()}  EN ${state.en}/30  VÍNCULO ${f.charge}/3`;
}
function bossPhase() {
  let b = state.phase;
  battle(
    ["Imperador · Forma blindada", "Imperador · Forma corrompida", "Imperador · Eclipse supremo"][
      b
    ],
    4,
    () => {
      if (b < 2) {
        state.phase++;
        state.hp = Math.min(maxHP(), state.hp + 48);
        state.en = 30;
        save();
        lines(
          [
            [
              "Imperador do Eclipse",
              b === 0
                ? "A blindagem se parte. Os cristais roubados pulsam sob a carapaça."
                : "Cinco órbitas se fecham sobre o trono. O último núcleo só cederá à luz de toda a equipe.",
            ],
          ],
          bossPhase,
        );
      } else {
        setstep(10);
        lines(
          [
            ["Luma", "Ouçam. Pela primeira vez, o silêncio dele tem um coração.", 4],
            ["Ari", "Deixe a armadura aqui. A cidade tem lugar para mais um.", 0],
          ],
          () => {
            change(0, 286, 184);
            tell("Amanhecer", "As lanternas se acendem na praça. Celina espera na fonte.");
          },
        );
      }
    },
    b,
  );
}
function strike(action) {
  let f = fight;
  if (!f || locks) return;
  let id = state.team[f.turn % state.team.length],
    heavy = f.turn % 4 === 2,
    nova = f.boss === 2 && f.hp <= 45 && action === "combo",
    d = 0;
  if (action === "hit") {
    d = 12 + level() * 2 + (id === 3 ? 4 : 0);
    state.en = Math.min(30, state.en + 2);
  }
  if (action === "skill") {
    if (state.en < 4) return;
    state.en -= 4;
    d = 22 + level() * 3 + (id === 0 ? 4 : 0);
    if (id === 4) state.hp = Math.min(maxHP(), state.hp + 30);
  }
  if (action === "guard") state.en = Math.min(30, state.en + 8);
  if (action === "item") {
    if (!state.items) return;
    state.items--;
    state.hp = Math.min(maxHP(), state.hp + 48);
  }
  if (action === "combo") {
    if (state.step < 8) return;
    if (!nova && f.charge < 3) return;
    d = nova ? f.max : 44 + level() * 3;
    f.charge = 0;
  } else f.charge = Math.min(3, f.charge + 1);
  f.hp = Math.max(f.boss === 2 && !nova ? 1 : 0, f.hp - d);
  f.dmg = d;
  f.stamp = clock;
  f.color = armor[id];
  f.anim = nova ? "nova" : action;
  locks = 1;
  close();
  tone(d ? 160 : 490, 0.23, "sawtooth", 0.025);
  if (nova)
    [0, 4, 7, 12, 16].forEach((n, i) =>
      tone(220 * 2 ** (n / 12), 0.45, "triangle", 0.045, i * 0.12),
    );
  setTimeout(
    () => {
      locks = 0;
      if (!f.hp) {
        fight = null;
        mode = "world";
        $("#modal").style.background = "";
        $("#touch").hidden = false;
        $("#hud").hidden = false;
        const xp = 24 + f.kind * 9 + (f.expedition?.bonus ?? 0);
        state.xp += xp;
        state.coins += 5;
        state.hp = Math.min(maxHP(), state.hp + 19);
        if (f.expedition) {
          const { mob, material } = f.expedition;
          bagMaterial(material);
          mob.active = false;
          expeditionData().ready[mob.id] = Date.now() + mob.respawn * 1000;
          save();
        }
        let win = f.onWin;
        lines(
          [
            [
              "Vitória · " + f.name,
              `+${xp} EXP · +5 créditos. ${f.expedition ? `Drop: ${f.expedition.material}.` : "Os Rangers recuperam o fôlego."}`,
            ],
          ],
          () => {
            win();
            save();
          },
        );
        return;
      }
      let dmg = (heavy ? 18 : 8) + f.kind + (f.boss > 0 ? f.boss : 0) + (f.expedition?.damage ?? 0);
      if (action === "guard") dmg = Math.ceil(dmg * 0.2);
      if (id === 1 && action === "skill") dmg = Math.ceil(dmg * 0.5);
      if (id === 2 && action === "skill") dmg = 0;
      state.hp = Math.max(0, state.hp - dmg);
      f.turn++;
      f.msg = `${d ? "Impacto: " + d + ". " : ""}${dmg ? "Contra-ataque: −" + dmg + " PV." : "Íris esquivou!"} ${f.turn % 4 === 2 ? "O inimigo carrega um golpe pesado!" : ""}${f.boss === 2 && f.hp <= 45 ? " Supernova desbloqueada!" : ""}`;
      if (!state.hp) {
        fight = null;
        mode = "world";
        $("#modal").style.background = "";
        state.hp = maxHP();
        state.en = 30;
        state.items = Math.max(2, state.items);
        $("#touch").hidden = false;
        $("#hud").hidden = false;
        save();
        tell(
          "O prisma protegeu a equipe",
          "Você recuou antes do golpe final. A equipe se reagrupou; defenda antes dos ataques carregados.",
        );
      } else battleMenu();
    },
    nova ? 1450 : 540,
  );
}
// ============================================================
// REMASTERED 320x240 RENDERER, CONSOLE UI AND INPUT
// ============================================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Collision is data-driven: rectangles live in assets/maps/*.json, independently of the art layers.
function regionBlocks(m) {
  blocks.push(...SR.getCollision(sceneMapId()));
}
function hiddenNpc(o) {
  return !state.room && o.type === "npc" && state.step >= 10 && o.id !== 1;
}
function drawEntry(c, o, camX, camY) {
  if (hiddenNpc(o)) return;
  const x = o.x - camX,
    y = o.y - camY;
  if (x < -60 || x > (typeof VIEW_W === "number" ? VIEW_W : 320) + 60 || y < -30 || y > 310) return;
  if (o.type === "npc") {
    drawContactShadow(c, x, y + 2, 19, 5);
    drawHeroSprite(c, o.id, 0, 0, 0, x, y + 2);
  } else if (o.type === "gate") {
    drawProp(c, "gate", x, y + 4);
  } else if (o.type === "chest") {
    drawProp(c, state.flags[o.id] ? "chest.open" : "chest.closed", x, y + 4);
  } else if (o.type === "crystal") {
    const rune = ["rune.0", "rune.1", "rune.2"][o.id] || "prism";
    drawProp(c, o.label === "Prisma ancestral" ? "prism" : rune, x, y + 4);
  } else if (o.type === "orb") {
    const key =
      {
        "Relógio astral": "clock",
        "Mapa celeste": "map",
        "Mecanismo da torre": "astrolabe",
        "Flor-lanterna": "nest",
        "Banco de memória": "lens",
        "Ninho de âmbar": "nest",
        "Coração do templo": "heart",
      }[o.label] || "clock";
    drawProp(c, key, x, y + 4);
  } else if (o.type === "resource") {
    if ((expeditionData().ready[o.id] ?? 0) <= Date.now()) {
      const crystal = {
        grove: "pkg.nature.crystal.greenGlow", amethyst: "pkg.nature.crystal.violetGlow",
        glacial: "pkg.nature.crystal.azureGlow", solar: "pkg.nature.crystal.roseGlow",
      }[MAP_FILES[state.map]] ?? "pkg.lab.beaconGlow";
      SR.drawSprite(c, crystal, Math.round(x), Math.round(y), { time: clock, scale: .65 });
    }
  } else if (o.type === "seal") {
    drawProp(c, "seal." + o.id, x, y + 4);
  } else if (o.type === "boss") {
    drawBossSprite(c, state.phase, x, y + 6, clock);
  }
  // Doors are painted into the building or interior wall tile; only their floating objective marker is drawn here.
  if (o.mark?.()) {
    const yy = y - (o.type === "boss" ? 76 : o.type === "door" ? 58 : 52) + Math.sin(clock * 4) * 2;
    drawDiamond(c, Math.round(x), Math.round(yy), "#ffe39b", 3);
    c.fillStyle = "#fff7d2";
    c.fillRect(Math.round(x) - 1, Math.round(yy) - 1, 2, 2);
  }
}
function drawMotes(c, camX, camY) {
  const cols = [
    ["#ffd88c", "#86e8e2", "#fff2c0"],
    ["#75e2e0", "#ffe09a", "#b58ef0"],
    ["#c1f5df", "#f3e7a4", "#f5b7df"],
    ["#9ceeea", "#ffe6a1", "#d6bcff"],
    ["#ff9ab6", "#ffd19b", "#b887ec"],
  ][state.map % 5];
  for (let i = 0; i < 20; i++) {
    const x = Math.round((i * 53 + camX * 0.2 + clock * (3 + (i % 4))) % VIEW_W);
    const y = Math.round(
      ((i * 37 + camY * 0.2 + Math.sin(clock * 0.9 + i) * 9 + clock * (i % 3)) % 240 + 240) %
        240,
    );
    const col = cols[i % 3];
    c.fillStyle = col;
    c.globalAlpha = 0.35 + 0.35 * Math.sin(clock * 2.3 + i * 1.7);
    c.fillRect(x, y, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    c.globalAlpha = 1;
  }
}
function currentObjective() {
  if (expeditionArea()) return "Explore e colete. Abra o mapa-múndi com P.";
  if (state.room)
    return ROOM_OBJECTIVES[state.room] || "Explore o interior e converse com os moradores.";
  if (state.step === 0 && state.flags.survey)
    return state.flags.tape
      ? "Leve a fita do relógio a Celina."
      : "Examine o relógio a oeste da fonte.";
  if (state.step === 1 && state.map === 1 && !state.flags.lens)
    return "Ajuste a lente no banco de memória.";
  if (state.step === 5 && !state.flags.nest) return "Encontre a semente no ninho de âmbar.";
  return tasks[state.step];
}
function drawBar(c, x, y, w, h, pct, hi, lo) {
  c.fillStyle = "#060c1d";
  c.fillRect(x - 1, y - 1, w + 2, h + 2);
  c.fillStyle = "#22304c";
  c.fillRect(x, y, w, h);
  c.fillStyle = "#111a2e";
  c.fillRect(x, y + h - 1, w, 1);
  const fw = Math.max(0, Math.min(w, Math.round(w * Math.max(0, Math.min(1, pct)))));
  if (fw > 0) {
    c.fillStyle = lo;
    c.fillRect(x, y, fw, h);
    c.fillStyle = hi;
    c.fillRect(x, y, Math.max(1, fw - (fw > 2 ? 2 : 0)), 1);
    c.fillStyle = "rgba(255,255,255,0.22)";
    c.fillRect(x + 1, y + 1, Math.max(0, fw - 2), 1);
    c.fillStyle = "rgba(8,12,28,0.24)";
    c.fillRect(x, y + h - 1, fw, 1);
  }
  c.fillStyle = "#d2a960";
  c.fillRect(x - 1, y - 1, 1, 1);
  c.fillRect(x + w, y - 1, 1, 1);
  c.fillRect(x - 1, y + h, 1, 1);
  c.fillRect(x + w, y + h, 1, 1);
}
function truncateText(text, maxW) {
  let s = String(text ?? "");
  if (textWidth(s) <= maxW) return s;
  while (s.length > 4 && textWidth(s + "...") > maxW) s = s.slice(0, -1);
  return s + "...";
}
// Dock HUD below the 240px world viewport: profile portrait, level, HP/EN, coins/items,
// mission and a 5-slot skill bar. It never overlaps houses or characters.
function drawHud(c) {
  hudSkillHits = [];
  const top = 240,
    W = VIEW_W,
    HUD = HUD_H,
    twoRow = HUD >= 70;
  drawWindow(c, 0, top, W, HUD, { accent: "#d4ab67", bg: "#091428" });
  c.fillStyle = "#a77e50";
  c.fillRect(9, top + 3, W - 18, 1);
  c.fillStyle = "#264565";
  c.fillRect(9, top + 4, W - 18, 1);
  const x0 = 10,
    y0 = top + 7;
  const lead = state.team[0] ?? 0;
  const hpMax = maxHP(),
    hp = Math.max(0, Math.min(hpMax, state.hp)),
    en = Math.max(0, Math.min(30, state.en));
  // Profile portrait plate
  const av = 38,
    ax = x0 + 2,
    ay = y0 + 1;
  c.fillStyle = "#040915";
  c.fillRect(ax - 2, ay - 2, av + 4, av + 4);
  drawPortraitFrame(c, lead, ax, ay, av, hp / hpMax < 0.34 ? "worry" : "joy");
  c.fillStyle = "#e0b76f";
  c.fillRect(ax - 2, ay - 2, av + 4, 1);
  c.fillRect(ax - 2, ay + av + 1, av + 4, 1);
  c.fillRect(ax - 2, ay - 2, 1, av + 4);
  c.fillRect(ax + av + 1, ay - 2, 1, av + 4);
  c.fillStyle = "#223a60";
  c.fillRect(ax, ay, av, 1);
  c.fillRect(ax, ay + av - 1, av, 1);
  c.fillRect(ax, ay, 1, av);
  c.fillRect(ax + av - 1, ay, 1, av);
  // Name, level and status bars
  const sx = ax + av + 8;
  const heroName = names[lead].toUpperCase();
  drawText(c, heroName, sx, y0, "#ffe3a6");
  drawText(c, "NV " + level(), sx + textWidth(heroName) + 8, y0, "#8fe9e3");
  const barW = W < 430 ? 58 : 68,
    barX = sx + 18;
  drawText(c, "PV", sx, y0 + 10, "#ffc2b4");
  drawBar(c, barX, y0 + 11, barW, 6, hp / hpMax, "#ff9a82", "#c84657");
  drawText(c, `${hp}/${hpMax}`, barX + barW + 4, y0 + 10, "#f7e9d3");
  drawText(c, "EN", sx, y0 + 20, "#9ee3f2");
  drawBar(c, barX, y0 + 21, barW, 5, en / 30, "#86eef2", "#2d88c2");
  drawText(c, `${en}/30`, barX + barW + 4, y0 + 20, "#bfeef4");
  const cy = y0 + 34;
  SR.drawSprite(c, "pkg.icon.coin", sx + 6, cy, { scale: 0.72, queueOverhead: false });
  drawText(c, String(state.coins), sx + 14, cy - 3, "#ffe3a0");
  const coinEnd = sx + 14 + textWidth(String(state.coins)) + 13;
  SR.drawSprite(c, "pkg.icon.potionRed", coinEnd + 5, cy, { scale: 0.72, queueOverhead: false });
  drawText(c, String(state.items), coinEnd + 13, cy - 3, "#f4e8d5");
  // Skill bar on the right (5 elemental abilities; locked while the hero is not recruited)
  const slotW = W >= 490 ? 28 : 24,
    slotH = 36,
    gap = 3,
    skillsW = slotW * 5 + gap * 4,
    sx0 = W - skillsW - 9,
    sy0 = top + 8;
  for (let i = 0; i < 5; i++) {
    const has = state.team.includes(i),
      bx = sx0 + i * (slotW + gap);
    c.fillStyle = has ? "#0d1f3f" : "#081224";
    c.fillRect(bx, sy0, slotW, slotH);
    c.fillStyle = has ? SKILL_COLORS[i] : "#2c3852";
    c.fillRect(bx, sy0, slotW, 1);
    c.fillRect(bx, sy0 + slotH - 1, slotW, 1);
    c.fillRect(bx, sy0, 1, slotH);
    c.fillRect(bx + slotW - 1, sy0, 1, slotH);
    c.fillStyle = has ? "#1c3b61" : "#0f1a30";
    c.fillRect(bx + 2, sy0 + 2, slotW - 4, 1);
    SR.drawSprite(c, "pkg.icon." + SKILL_ICONS[i], bx + slotW / 2, sy0 + slotH / 2 - 2, {
      scale: 0.9,
      alpha: has ? 1 : 0.26,
      queueOverhead: false,
    });
    drawText(c, String(i + 1), bx + Math.floor(slotW / 2), sy0 + slotH - 10, has ? "#ffe3a0" : "#4c5d7d", {
      align: "center",
    });
    if (has) {
      if (i === lead) {
        c.fillStyle = "#fff1c2";
        c.fillRect(bx + 3, sy0 + slotH - 2, slotW - 6, 1);
      }
      hudSkillHits.push({ x: bx, y: sy0, w: slotW, h: slotH, i });
    }
  }
  // Mission / region block
  const valueRight =
    barX + barW + 4 + Math.max(textWidth(`${hpMax}/${hpMax}`), textWidth("30/30"));
  const midX = valueRight + 10,
    midW = sx0 - 12 - midX;
  if (!twoRow && midW >= 96) {
    drawDiamond(c, midX + 2, y0 + 3, "#ffd27a", 2);
    drawText(c, truncateText(sceneTitle(), midW - 9), midX + 9, y0, "#ffd88f");
    const lines = wrapLines(currentObjective(), midW - 2, 1);
    lines.slice(0, 2).forEach((ln, i) =>
      drawText(
        c,
        i === 1 && lines.length > 2 ? truncateText(ln + "...", midW - 2) : ln,
        midX + 2,
        y0 + 11 + i * 9,
        "#f1ecd9",
      ),
    );
  } else {
    if (midW >= 112) {
      drawDiamond(c, midX + 2, y0 + 3, "#ffd27a", 2);
      drawText(c, truncateText(sceneTitle(), midW - 9), midX + 9, y0, "#ffd88f");
      drawText(c, "EQUIPE " + state.team.length + "/5", midX + 2, y0 + 11, "#9fc6de");
      drawText(c, "DIÁRIO [I] · MAPA", midX + 2, y0 + 20, "#9fc6de");
    }
    const oy = top + HUD - 27;
    c.fillStyle = "#173253";
    c.fillRect(10, oy - 2, W - 20, 1);
    drawDiamond(c, 16, oy + 5, "#ffd27a", 2);
    const objective = wrapLines(currentObjective(), W - 48, 1);
    objective.slice(0, 2).forEach((ln, i) =>
      drawText(c, i === 1 && objective.length > 2 ? truncateText(ln + "...", W - 48) : ln,
        26, oy + i * 9, "#f1ecd9"),
    );
  }
}
function drawPrompt(c) {
  if (!promptObj || ui || mode !== "world") return;
  const text = "E  " + promptObj.label;
  const w = Math.min(280, textWidth(text) + 22);
  const x = Math.round((VIEW_W - w) / 2),
    y = 214;
  drawWindow(c, x, y, w, 18, { accent: "#d8b574", bg: "#0b1830" });
  drawText(c, text, x + 11, y + 6, "#ffe8b5");
}
function drawMobPrompt(c) {
  if (!promptMob || promptObj || ui || mode !== "world") return;
  const text = "E  Enfrentar " + promptMob.name + " · Nv." + promptMob.lvl;
  const w = Math.min(VIEW_W - 28, textWidth(text) + 24);
  const x = Math.round((VIEW_W - w) / 2),
    y = 214;
  drawWindow(c, x, y, w, 18, { accent: "#f0a37a", bg: "#1b1026" });
  drawText(c, text, x + 12, y + 6, "#ffdcb6");
}
let worldCamera;
function sampleWorldCamera(mapId, x, y, live) {
  if (!live) return { x, y };
  const previous = worldCamera;
  if (!previous || previous.mapId !== mapId || clock < previous.time ||
      Math.hypot(state.x - previous.playerX, state.y - previous.playerY) > 72) {
    worldCamera = { mapId, x, y };
  } else {
    const blend = 1 - Math.exp(-12 * Math.min(0.12, clock - previous.time));
    previous.x += (x - previous.x) * blend;
    previous.y += (y - previous.y) * blend;
  }
  Object.assign(worldCamera, { time: clock, playerX: state.x, playerY: state.y });
  return { x: Math.round(worldCamera.x), y: Math.round(worldCamera.y) };
}
const cityFootprints = {
  observatory: [86, 11], atelier: [94, 12], clockhouse: [78, 11],
  greenhouse: [86, 11], workshop: [88, 11], inn: [86, 11], fountain: [76, 8],
};
function drawWorld(c) {
  const mapId = sceneMapId();
  const mapDef = SR.getMap(mapId);
  const mapW = mapDef?.size?.w || 560;
  const mapH = mapDef?.size?.h || 320;
  const W = VIEW_W;
  // Widescreen camera: centres narrow interior maps, shows the full 240px world height above the dock.
  const targetX =
    mapW <= W
      ? -Math.floor((W - mapW) / 2)
      : Math.round(clamp(state.x - W / 2, 0, Math.max(0, mapW - W)));
  const cameraBias = state.map === 0 && !state.room ? 184 : 132;
  const targetY =
    mapH <= 240
      ? 0
      : Math.round(clamp(state.y - cameraBias, 0, Math.max(0, mapH - 240)));
  const { x: camX, y: camY } = sampleWorldCamera(`${mapId}:${W}`, targetX, targetY, c === g);
  c.fillStyle = "#060a19";
  c.fillRect(0, 0, W, VIEW_H);
  c.save();
  c.beginPath();
  c.rect(0, 0, W, 240);
  c.clip();
  if (mapW < W) {
    // subtle star-void margins around centred interior rooms
    for (let i = 0; i < Math.ceil(W / 15); i++) {
      const sx = (i * 53 + 7) % W,
        sy = (i * 31 + 13) % 236;
      c.fillStyle = i % 3 ? "#13203d" : "#26385c";
      c.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, 1);
    }
  }
  SR.beginScene();
  drawScene(c, mapId, camX, camY, clock);
  const objects = SR.getMapObjects(mapId);
  if (mapId === "city") {
    for (const o of objects) {
      const size = cityFootprints[o.id] ?? (o.id?.startsWith("tree-") ? [28, 7] :
        o.id?.startsWith("planter-") ? [39, 6] : null);
      if (size && o.x - camX >= -50 && o.x - camX <= W + 50)
        drawContactShadow(c, o.x - camX + 3, o.y - camY + 1, ...size);
    }
  }
  if (state.room) {
    const rx = -camX,
      rw = mapW;
    c.fillStyle = "#c79f60";
    c.fillRect(rx - 1, 0, 1, 240);
    c.fillRect(rx + rw, 0, 1, 240);
    c.fillStyle = "rgba(255,188,112,0.06)";
    c.fillRect(rx, 0, rw, 240);
  }
  if (state.map === 0 && !state.room && state.step >= 10) {
    // Dawn after the Eclipse: lanterns and the whole team gather by the fountain.
    c.fillStyle = "rgba(255,188,126,0.12)";
    c.fillRect(-camX, -camY, mapW, mapH);
    for (let i = 0; i < 8; i++) {
      const lx = 232 + i * 11 - camX,
        ly = 151 - ((clock * 7 + i * 13) % 55) - camY;
      c.fillStyle = i % 2 ? "#ffd88f" : "#fff0bd";
      c.fillRect(Math.round(lx), Math.round(ly), 3, 4);
    }
    for (let id = 1; id < 5; id++)
      drawHeroSprite(c, id, 1, 0, 0, 252 + (id - 1) * 16 - camX, 166 + (id % 2) * 8 - camY);
  }
  drawMotes(c, camX, camY);
  // Y-sorted render list: map decoration objects + interactive entries + field mobs + player.
  const mapObjects = SR.getMapObjects(mapId).map((o) => ({
    y: (o.y || 0) + (o.sortOffset || 0),
    mapObject: o,
  }));
  const mobObjects = state.room
    ? []
    : fieldMobs.filter((m) => m.active).map((m) => ({ y: m.y, mob: m }));
  const list = entry
    .map((o) => ({ y: o.y, o }))
    .concat(mapObjects, mobObjects, [{ y: state.y, hero: true }])
    .sort((a, b) => a.y - b.y);
  for (const item of list) {
    if (item.hero) {
      const form = state.step >= 2 ? 1 : 0;
      const frame = SR.actorFrameIndex(heroMoving ? "walk" : "idle", clock);
      drawContactShadow(c, state.x - camX, state.y - camY, 19, 5);
      drawHeroSprite(c, 0, form, heroDir, frame, state.x - camX, state.y - camY);
    } else if (item.mapObject) {
      SR.drawMapObject(c, item.mapObject, camX, camY, { time: clock });
    } else if (item.mob) {
      drawFieldMob(c, item.mob, camX, camY, clock);
    } else drawEntry(c, item.o, camX, camY);
  }
  // Pass-behind sprites and foreground layers are drawn after every Y-sorted entity.
  SR.flushOverhead(c);
  drawSceneForeground(c, mapId, camX, camY, clock);
  c.restore();
  if (!ui) {
    drawHud(c);
    drawPrompt(c);
    drawMobPrompt(c);
  }
  if (effect && effect.kind === "fade") {
    const a = clock - effect.at;
    if (a < 0.7) {
      c.fillStyle = `rgba(5,8,20,${Math.max(0, 1 - a / 0.55)})`;
      c.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}
function drawTransform(c) {
  if (!effect || effect.kind !== "transform") return;
  const a = clock - effect.at;
  if (a > 1.65) return;
  const id = effect.id;
  const W = VIEW_W,
    H = VIEW_H,
    midX = Math.round(W / 2);
  // External FX pack hook: a sheet can replace the whole transformation cinematic.
  if (SR.drawEffect(c, "transform", id, midX, Math.round(H / 2), a, { scale: 1 })) {
    drawText(
      c,
      names[id].toUpperCase() + " · ARMADURA DE " + elements[id].toUpperCase(),
      midX,
      16,
      "#ffe5a3",
      { align: "center" },
    );
    return;
  }
  const cx = midX,
    cy = Math.round(H / 2) - 12 - Math.sin(a * 2.4) * 3;
  c.fillStyle = "rgba(6,9,24,0.86)";
  c.fillRect(0, 0, W, H);
  // radial pixel beams
  for (let i = 0; i < 24; i++) {
    const ang = (i * Math.PI) / 12 + a * 0.7;
    c.globalAlpha = 0.2 + 0.14 * Math.sin(a * 7 + i);
    c.strokeStyle = i % 3 === 0 ? "#ffe3a1" : ARMOR_COLORS[id];
    c.beginPath();
    c.moveTo(cx + Math.cos(ang) * 52, cy - 10 + Math.sin(ang) * 42);
    c.lineTo(cx + Math.cos(ang) * (W * 0.62), cy - 10 + Math.sin(ang) * (H * 0.72));
    c.stroke();
  }
  c.globalAlpha = 1;
  // five crystal lights arranged as a star
  for (let i = 0; i < 5; i++) {
    const ang = a * 2.1 + i * Math.PI * 0.4;
    const px = cx + Math.cos(ang) * 62,
      py = cy - 12 + Math.sin(ang) * 44;
    drawDiamond(c, Math.round(px), Math.round(py), ARMOR_COLORS[i], 4);
    drawDiamond(c, Math.round(px), Math.round(py), "#ffffff", 1);
  }
  // expanding pixel ring
  for (let i = 0; i < 40; i++) {
    const ang = (i * Math.PI * 2) / 40;
    const rr = 26 + a * 48;
    c.fillStyle = i % 2 ? "#ffe8af" : ARMOR_COLORS[id];
    c.globalAlpha = Math.max(0.15, 0.9 - a * 0.45);
    c.fillRect(
      Math.round(cx + Math.cos(ang) * rr),
      Math.round(cy - 8 + Math.sin(ang) * rr * 0.7),
      2,
      2,
    );
  }
  c.globalAlpha = 1;
  // big hero reveal (4x nearest-neighbour enlargement)
  const ranger = a > 0.42;
  const sy = (id * 2 + (ranger ? 1 : 0)) * 32;
  c.fillStyle = "rgba(8,12,28,0.6)";
  c.fillRect(cx - 56, cy - 54, 112, 124);
  c.drawImage(IMG.heroes, 0, sy, 24, 32, cx - 48, cy - 54, 96, 128);
  if (a < 0.36) {
    c.fillStyle = `rgba(255,247,211,${0.7 * (1 - a / 0.36)})`;
    c.fillRect(0, 0, W, H);
  }
  const title = ranger
    ? names[id].toUpperCase() + " · ARMADURA DE " + elements[id].toUpperCase()
    : "O PRISMA DESPERTA...";
  drawText(c, title, midX, 16, "#ffe5a3", { align: "center", scale: 1 });
}
function titleItems() {
  return [
    { label: "JOGAR", sub: "NOVA AVENTURA", disabled: false, go: () => $("#play").click() },
    {
      label: "CONTINUAR",
      sub: "CARREGAR JORNADA",
      disabled: !load(),
      go: () => $("#resume").click(),
    },
    { label: "COMO JOGAR", sub: "CONTROLES", disabled: false, go: () => $("#guide").click() },
  ];
}
function moveTitle(dir) {
  const items = titleItems();
  for (let k = 1; k <= items.length; k++) {
    const i = (titleSel + dir * k + items.length * 4) % items.length;
    if (!items[i].disabled) {
      titleSel = i;
      tone(360, 0.04);
      return;
    }
  }
}
function activateTitle(i) {
  if (i === -1) {
    sound(muted);
    return;
  }
  const item = titleItems()[i];
  if (!item || item.disabled) return;
  titleSel = i;
  tone(620, 0.08);
  item.go();
}
function drawTitle(c) {
  titleHit = [];
  drawCoverImg(c, IMG.title, VIEW_W, VIEW_H);
  const oy = UI_OY;
  c.save();
  c.translate(0, oy);
  // living touches: water glints, lantern sparks, tiny hero glints
  for (let i = 0; i < 22; i++) {
    const x = 150 + Math.floor((i * 79 + clock * (5 + (i % 4))) % 164);
    const y = 168 + Math.floor((i * 23 + Math.sin(clock * 0.8 + i) * 4) % 32);
    c.fillStyle = i % 3 === 0 ? "#f6d699" : "#79c4cf";
    c.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(clock * 1.6 + i * 1.3));
    c.fillRect(x, y, 2 + (i % 3), 1);
  }
  for (let i = 0; i < 13; i++) {
    const x = 130 + Math.floor((i * 47 + clock * (4 + (i % 3))) % 178);
    const y = 150 + Math.floor(Math.sin(clock * 1.3 + i * 2) * 26 + 38);
    c.globalAlpha = 0.5 + 0.4 * Math.sin(clock * 3 + i);
    c.fillStyle = i % 2 ? "#ffe3a0" : "#a2ece5";
    c.fillRect(x, y, 2, 2);
  }
  c.globalAlpha = 1;
  // star crest
  drawDiamond(c, 28, 25, "#f1cf88", 4);
  drawDiamond(c, 28, 25, "#fff6d8", 1);
  // gold bevel logotype
  drawLogoLine(c, "STAR", 18, 34, 5);
  drawLogoLine(c, "RANGERS", 18, 72, 4);
  // subtitle with wide tracking
  let sx = 20;
  for (const ch of "O DESPERTAR") {
    drawText(c, ch, sx, 108, "#f6dba6", { shadowColor: "#251d3d" });
    sx += ch === " " ? 6 : 9;
  }
  drawDiamond(c, 20, 124, "#6fd6da", 2);
  ["#e86152", "#5eaee8", "#65cc90", "#efc45d", "#e488bd"].forEach((col, i) =>
    drawDiamond(c, 28 + i * 10, 128, col, 2),
  );
  // menu
  const items = titleItems();
  items.forEach((it, i) => {
    const x = 16,
      y = 140 + i * 22,
      w = 166,
      h = 20,
      sel = i === titleSel;
    if (sel) {
      c.fillStyle = "#f7e2ad";
      c.fillRect(x, y, w, h);
      c.fillStyle = "#fff5d4";
      c.fillRect(x + 1, y + 1, w - 2, 2);
      c.fillStyle = "#d5ab65";
      c.fillRect(x + 1, y + h - 3, w - 2, 2);
      c.fillStyle = "#8b654b";
      c.fillRect(x, y + h - 1, w, 1);
      drawDiamond(c, x + 9, y + 10, "#3e2d25", 2);
      drawText(c, it.label, x + 19, y + 4, "#2f242a", { scale: 2, shadow: false });
    } else {
      c.fillStyle = it.disabled ? "#0b1326dd" : "#0c1630dd";
      c.fillRect(x, y, w, h);
      c.fillStyle = it.disabled ? "#38425c" : "#9d865e";
      c.fillRect(x, y, w, 1);
      c.fillRect(x, y + h - 1, w, 1);
      drawText(c, it.label, x + 19, y + 4, it.disabled ? "#59657d" : "#e6d8ba", { scale: 2 });
    }
    titleHit.push({ x, y: y + oy, w, h, i });
  });
  drawText(
    c,
    items[titleSel].sub + (items[titleSel].disabled ? " · SEM REGISTRO" : ""),
    20,
    212,
    "#f1dcae",
    { shadowColor: "#141225" },
  );
  titleHit.push({ x: 10, y: 223 + oy, w: 150, h: 14, i: -1 });
  // bottom status strip
  drawText(c, muted ? "SOM: DESLIGADO  [M]" : "SOM: LIGADO  [M]", 18, 227, "#d9c398", {
    shadowColor: "#141225",
  });
  drawText(c, "F: TELA CHEIA · 16-BIT", VIEW_W - 14, 227, "#d9c398", {
    align: "right",
    shadowColor: "#141225",
  });
  c.restore();
}
function drawChoiceButton(c, x, y, w, h, label, selected, disabled, compact = false) {
  // Rendering only: gold/navy console buttons from the new UI language, with pixel icons for known labels.
  const icon = typeof choiceIcon === "function" ? choiceIcon(label) : null;
  const hasIcon =
    !!icon &&
    typeof SR !== "undefined" &&
    SR.hasSprite("pkg.icon." + icon) &&
    textWidth(label) <= w - (compact ? (icon ? 22 : 14) : (icon ? 30 : 20));
  const ty = y + Math.floor((h - 7) / 2);
  const tx = x + (compact ? (hasIcon ? 18 : 10) : (hasIcon ? 25 : 14));
  if (selected && !disabled) {
    c.fillStyle = "#f2d99e";
    c.fillRect(x, y, w, h);
    c.fillStyle = "#fff3c8";
    c.fillRect(x + 1, y, w - 2, 1);
    c.fillStyle = "#f0c777";
    c.fillRect(x + 1, y + 1, w - 2, 1);
    c.fillStyle = "#ae8049";
    c.fillRect(x, y + h - 1, w, 1);
    c.fillStyle = "#fff7d9";
    c.fillRect(x + (compact ? 3 : 5), y + Math.floor((h - 5) / 2), 1, 1);
    c.fillRect(x + w - (compact ? 3 : 5), y + Math.round(h / 2), 1, 1);
    if (hasIcon)
      SR.drawSprite(c, "pkg.icon." + icon, x + (compact ? 10 : 14), y + h / 2, {
        scale: 0.72,
        queueOverhead: false,
      });
    drawText(c, label, tx, ty, "#292338", { shadow: false });
  } else {
    c.fillStyle = disabled ? "#0c1327" : "#0b1a35";
    c.fillRect(x, y, w, h);
    c.fillStyle = disabled ? "#28324a" : "#d4ad69";
    c.fillRect(x + 1, y, w - 2, 1);
    c.fillStyle = disabled ? "#1d2740" : "#174366";
    c.fillRect(x + 1, y + 1, w - 2, 1);
    c.fillStyle = disabled ? "#070c1b" : "#070d1c";
    c.fillRect(x, y + h - 1, w, 1);
    c.fillStyle = disabled ? "#172038" : "#31405f";
    c.fillRect(x, y + 1, 1, h - 2);
    c.fillRect(x + w - 1, y + 1, 1, h - 2);
    if (hasIcon)
      SR.drawSprite(c, "pkg.icon." + icon, x + (compact ? 10 : 14), y + h / 2, {
        scale: 0.72,
        alpha: disabled ? 0.45 : 1,
        queueOverhead: false,
      });
    drawText(c, label, tx, ty, disabled ? "#51617d" : "#f2e8d0", { shadow: false });
  }
}
function drawChoiceGrid(c, choices, sel, x0, y0, totalW, cols, bh, step, hits, compact = false) {
  const gap = 4;
  const bw = Math.floor((totalW - gap * (cols - 1)) / cols);
  choices.forEach((ch, i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    const bx = x0 + col * (bw + gap),
      by = y0 + row * step;
    drawChoiceButton(c, bx, by, bw, bh, ch.label, i === sel, ch.disabled, compact);
    if (hits) hits.push({ x: bx, y: by, w: bw, h: bh, i });
  });
  return Math.ceil(choices.length / cols) * step - step + bh;
}
function drawOpticUI(c) {
  const x = 12,
    y = 14,
    w = 296,
    h = 210,
    custom = ui.custom;
  c.fillStyle = "rgba(5,8,20,0.5)";
  c.fillRect(0, 0, 320, 240);
  drawWindow(c, x, y, w, h);
  drawText(c, ui.title, x + 14, y + 10, "#ffd68b");
  wrapLines(ui.text, w - 28, 1)
    .slice(0, 2)
    .forEach((ln, i) => drawText(c, ln, x + 14, y + 22 + i * 9, "#f6efd9"));
  const cols = 8,
    rows = 6,
    cw = 20,
    ch = 16,
    gx = x + 68,
    gy = 58;
  c.fillStyle = "#080e20";
  c.fillRect(gx - 3, gy - 3, cols * cw + 6, rows * ch + 6);
  for (let r = 0; r < rows; r++)
    for (let col = 0; col < cols; col++) {
      c.fillStyle = (col + r) % 2 ? "#1d2f4b" : "#233754";
      c.fillRect(gx + col * cw + 1, gy + r * ch + 1, cw - 2, ch - 2);
      c.fillStyle = "#314969";
      c.fillRect(gx + col * cw + 1, gy + r * ch + 1, cw - 2, 1);
    }
  const cx = (col) => gx + col * cw + cw / 2 - 1,
    cy = (row) => gy + row * ch + ch / 2 - 1;
  // blueprint beam: translucent aura then bright core
  for (let pass = 0; pass < 2; pass++)
    for (let i = 1; i < custom.path.length; i++) {
      const [ac, ar] = custom.path[i - 1],
        [bc, br] = custom.path[i];
      c.fillStyle = pass === 0 ? "rgba(105,226,222,0.26)" : "#8ff4eb";
      const off = pass === 0 ? -2 : 0;
      if (ar === br)
        c.fillRect(
          cx(Math.min(ac, bc)) + off,
          cy(ar) + off,
          Math.abs(bc - ac) * cw + 2,
          pass === 0 ? 6 : 2,
        );
      else
        c.fillRect(
          cx(ac) + off,
          cy(Math.min(ar, br)) + off,
          pass === 0 ? 6 : 2,
          Math.abs(br - ar) * ch + 2,
        );
    }
  drawDiamond(c, cx(0), cy(3), "#66e7e2", 3);
  drawDiamond(c, cx(7), cy(4), custom.solved ? "#fff4b8" : "#d7a65f", 4);
  drawDiamond(c, cx(7), cy(4), "#ffffff", 1);
  custom.mirrors.forEach(([col, row, m], i) => {
    const bx = gx + col * cw,
      by = gy + row * ch;
    c.fillStyle = "#3d5779";
    c.fillRect(bx + 2, by + 2, cw - 4, ch - 4);
    for (let k = 3; k < 13; k++) {
      const px = bx + 3 + k,
        py = m ? by + 3 + k : by + 15 - k;
      c.fillStyle = "#dcebf5";
      c.fillRect(px, py, 2, 2);
      c.fillStyle = "#91b1cb";
      c.fillRect(px + 1, py + 1, 1, 1);
    }
    drawText(c, String(i + 1), bx + 2, by + 1, "#ffe0a4", { shadow: false });
  });
  ui.custom.grid = { x: gx, y: gy, cols, rows, cw, ch };
  const colsB = ui.choices.length > 1 ? 2 : 1;
  const startY = gy + rows * ch + 8;
  drawChoiceGrid(c, ui.choices, ui.sel, x + 14, startY, w - 28, colsB, 15, 17, ui.hits);
}
function drawBattleUI(c) {
  drawWindow(c, 6, 185, 308, 52);
  c.fillStyle = "#0a1228";
  c.fillRect(12, 191, 37, 38);
  drawPortraitFrame(c, ui.who ?? 0, 13, 192, 35);
  const tx = 55;
  const msgLines = wrapLines(ui.text, 249, 1).slice(0, 2);
  msgLines.forEach((ln, i) => drawText(c, ln, tx, 190 + i * 8, "#f4edd8"));
  drawChoiceGrid(c, ui.choices, ui.sel, tx, 206, 253, 2, 9, 9, ui.hits, true);
}
function drawModalUI(c) {
  if (!ui || ui.type !== "modal") return;
  ui.hits = [];
  if (mode === "battle" && fight) return drawBattleUI(c);
  if (ui.custom?.type === "worldMap") return drawWorldMapUI(c);
  if (ui.custom?.type === "optic") return drawOpticUI(c);
  const ch = ui.choices;
  // Classic bottom dialogue plate for linear dialogue
  if (ch.length === 1 && ui.text.length <= 225) {
    const x = 6,
      w = 308,
      portrait = ui.who != null,
      tx = x + (portrait ? 64 : 12),
      tw = w - (portrait ? 76 : 26),
      lines = wrapLines(ui.text, tw - 6, 1),
      h = Math.max(portrait ? 64 : 40, 29 + lines.length * 9),
      y = 236 - h;
    drawWindow(c, x, y, w, h);
    if (portrait) {
      c.fillStyle = "#0a1228";
      c.fillRect(x + 7, y + 7, 50, 50);
      drawPortrait(c, ui.who, x + 8, y + 8);
      c.fillStyle = "#d3ae72";
      c.fillRect(x + 7, y + 7, 50, 1);
      c.fillRect(x + 7, y + 56, 50, 1);
      c.fillRect(x + 7, y + 7, 1, 50);
      c.fillRect(x + 56, y + 7, 1, 50);
    }
    drawText(c, ui.title, tx, y + 8, "#ffd68b");
    lines.forEach((ln, i) => drawText(c, ln, tx, y + 20 + i * 9, "#f6efd9"));
    // blinking advance cursor
    if (Math.floor(clock * 2.5) % 2 === 0) drawDiamond(c, x + w - 18, y + h - 12, "#ffd68b", 2);
    ui.hits.push({ x, y, w, h, i: 0 });
    return;
  }
  // Large console panel for menus, puzzles and narration
  c.fillStyle = "rgba(5,8,20,0.46)";
  c.fillRect(0, 0, 320, 240);
  const x = 12,
    y = 14,
    w = 296,
    h = 210;
  drawWindow(c, x, y, w, h);
  drawText(c, ui.title, x + 14, y + 10, "#ffd68b");
  let tx = x + 14,
    tw = w - 28,
    bodyY = y + 24;
  if (ui.who != null) {
    c.fillStyle = "#0a1228";
    c.fillRect(tx - 2, bodyY - 2, 52, 52);
    drawPortrait(c, ui.who, tx, bodyY);
    c.fillStyle = "#d3ae72";
    c.fillRect(tx - 2, bodyY - 2, 52, 1);
    c.fillRect(tx - 2, bodyY + 49, 52, 1);
    c.fillRect(tx - 2, bodyY - 2, 1, 52);
    c.fillRect(tx + 49, bodyY - 2, 1, 52);
    tx += 60;
    tw -= 60;
  }
  const lines = wrapLines(ui.text, tw, 1).slice(0, 7);
  lines.forEach((ln, i) => drawText(c, ln, tx, bodyY + i * 9, "#f6efd9"));
  c.fillStyle = "#3e4d6c";
  c.fillRect(x + 14, y + 88, w - 28, 1);
  const n = ch.length;
  const cols = n > 1 && Math.max(...ch.map((o) => o.label.length)) <= 14 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const bh = 15,
    step = 18;
  const totalH = rows * step - 3;
  const startY = y + h - 8 - totalH;
  drawChoiceGrid(c, ch, ui.sel, x + 14, startY, w - 28, cols, bh, step, ui.hits);
}
// ----- battles -----
function drawBattleTop(c) {
  const f = fight,
    activeId = state.team[f.turn % state.team.length];
  const nextId = state.team[(f.turn + 1) % state.team.length];
  drawWindow(c, 5, 5, 150, 34, { accent: "#cbb27e", bg: "#0b1730" });
  drawText(
    c,
    `Vez: ${names[activeId]} · ${elements[activeId]}`,
    12,
    10,
    "#ffd68b",
  );
  for (let i = 0; i < 3; i++)
    drawDiamond(c, 136 + i * 6, 13, i < f.charge ? ARMOR_COLORS[i] : "#3b4965", 2);
  drawText(c, `PV ${state.hp}/${maxHP()}  EN ${state.en}/30`, 12, 19, "#b7efe1");
  drawText(c, `Próximo: ${names[nextId]}`, 12, 28, "#b6bedb");
  drawWindow(c, 164, 5, 150, 24, { accent: "#cbb27e", bg: "#0b1730" });
  const nm = f.boss >= 0 ? "IMPERADOR DO ECLIPSE" : f.name;
  drawText(c, truncateText(nm, f.boss >= 0 ? 115 : 134), 171, 10, "#ffd68b");
  c.fillStyle = "#0a1124";
  c.fillRect(171, 20, 136, 5);
  c.fillStyle = "#3b3650";
  c.fillRect(172, 21, 134, 3);
  const hpw = Math.round((134 * Math.max(0, f.hp)) / f.max);
  c.fillStyle = f.boss >= 0 ? "#e06f9d" : "#d78075";
  c.fillRect(172, 21, hpw, 3);
  c.fillStyle = "#ffd3c1";
  c.fillRect(172, 21, hpw, 1);
  if (f.boss >= 0)
    for (let i = 0; i < 3; i++)
      drawDiamond(c, 304 - i * 6, 13, i >= 2 - f.boss ? "#ffe09d" : "#433f61", 2);
}
function battleArena() {
  return WORLD.regions[MAP_FILES[state.map]]?.arena ?? state.map;
}
function drawBattleFx(c, mx, my, elapsed) {
  const f = fight,
    activeId = state.team[f.turn % state.team.length];
  const col = ARMOR_COLORS[activeId];
  const dur = f.anim === "nova" ? 1.42 : 0.58;
  if (elapsed > dur) return;
  const t = elapsed / dur;
  // External FX pack hook. If a matching clip exists in the pack, it replaces
  // the procedural fallback; damage numbers and battle labels still come from gameplay.
  let externalFx = false;
  if (SR.effectSpriteName(f.anim, activeId)) {
    const fxX = f.anim === "nova" ? 160 : f.anim === "guard" || f.anim === "item" ? 72 : mx;
    const fxY = f.anim === "nova" ? 120 : f.anim === "guard" || f.anim === "item" ? 148 : my - 30;
    externalFx = SR.drawEffect(c, f.anim, activeId, fxX, fxY, elapsed, { scale: 1 });
  }
  if (!externalFx) {
    if (f.anim === "combo" || f.anim === "nova") {
      const n = f.anim === "nova" ? 5 : state.team.length;
      for (let i = 0; i < n; i++) {
        const p = [48, 73, 98, 60, 86][i % 5],
          py = [143, 152, 143, 162, 164][i % 5] - 12;
        const ccol =
          f.anim === "nova" ? ARMOR_COLORS[i % 5] : ARMOR_COLORS[state.team[i % state.team.length]];
        c.globalAlpha = 0.35 + 0.55 * Math.sin(Math.min(1, t * 2.2) * Math.PI);
        c.strokeStyle = ccol;
        c.lineWidth = f.anim === "nova" ? 3 : 2;
        c.beginPath();
        c.moveTo(p + 8, py);
        c.lineTo(mx - 8, my - 28 + (i - 2) * 4);
        c.stroke();
        if (f.anim === "nova" && i === 0) {
          c.strokeStyle = "#fff6cf";
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(p + 8, py);
          c.lineTo(mx - 8, my - 28);
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    }
    // radial pixel burst
    const rad = t * 54;
    for (let i = 0; i < 22; i++) {
      const ang = i * 1.7 + 0.4,
        px = mx + Math.cos(ang) * rad,
        py = my - 30 + Math.sin(ang) * rad * 0.72;
      c.fillStyle =
        f.anim === "nova"
          ? i % 2
            ? "#fff6d2"
            : ARMOR_COLORS[i % 5]
          : i % 3 === 0
            ? "#fff7da"
            : col;
      c.globalAlpha = 1 - t * 0.7;
      c.fillRect(Math.round(px), Math.round(py), i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }
    c.globalAlpha = 1;
    // slash streaks
    if (t < 0.5) {
      c.fillStyle = "#fff5d6";
      const ox = (1 - t * 2) * 18;
      for (let k = 0; k < 3; k++)
        c.fillRect(mx - 34 + k * 12 + ox, my - 54 + k * 11, 34 - k * 5, 2);
    }
    if (f.anim === "nova") {
      c.fillStyle = `rgba(255,245,205,${Math.max(0, 0.58 - t * 0.5)})`;
      c.fillRect(0, 0, 320, 240);
    }
  }
  if (f.dmg) {
    const rise = Math.min(42, elapsed * 58);
    drawText(c, "-" + f.dmg, mx + 2, 68 - rise, "#fff3c0", {
      scale: 2,
      align: "center",
      shadowColor: "#5d2635",
    });
  }
  if (Math.floor(clock * 8) % 2 === 0) {
    const label =
      f.anim === "nova" ? "SUPERNOVA ESTELAR!" : f.anim === "combo" ? "ATAQUE COMBINADO!" : "";
    if (label) drawText(c, label, 156, 34, "#fff1c3", { align: "center", shadowColor: "#4c2a52" });
  }
}
function drawBattle(c, skipBg = false) {
  const f = fight;
  if (!f) return;
  const elapsed = clock - f.stamp;
  const hit = elapsed < (f.anim === "nova" ? 1.42 : 0.58);
  const activeId = state.team[f.turn % state.team.length];
  // gentle screen shake on the first frames of an attack
  c.save();
  const shake = hit && elapsed < 0.28 ? Math.round(Math.sin(elapsed * 100) * 1.5) : 0;
  c.translate(shake, Math.round(shake / 2));
  if (!skipBg) {
    drawBattleBg(c, battleArena());
    c.fillStyle = "rgba(6,12,27,.22)";
    c.fillRect(0, 0, 320, 240);
  }
  // enemy sprite
  let mx = f.boss >= 0 ? 226 : 222,
    my = f.boss >= 0 ? 150 : 150;
  mx += Math.round(Math.sin(clock * 1.7) * 2);
  my += Math.round(Math.sin(clock * 2.4) * 1.4);
  drawContactShadow(c, mx, my, 71, 9);
  if (f.boss >= 0) drawBossSprite(c, f.boss, mx, my + 2, clock);
  else if (!f.sprite || !SR.drawSprite(c, f.sprite, mx, my, { time: clock, queueOverhead: false }))
    drawMonsterSprite(c, f.kind, mx, my, clock);
  // party formation
  const pos = [
    [42, 121],
    [87, 113],
    [131, 121],
    [64, 155],
    [111, 154],
  ];
  state.team.forEach((id, i) => {
    const p = pos[i];
    const active = id === activeId && hit;
    const lunge = active
      ? Math.round(
          Math.min(1, elapsed / 0.16) * (f.anim === "combo" || f.anim === "nova" ? 10 : 14),
        )
      : 0;
    drawContactShadow(c, p[0] + lunge, p[1], 28, 5);
    drawHeroSprite(
      c,
      id,
      1,
      2,
      active ? SR.actorFrameIndex("attack", elapsed) : SR.actorFrameIndex("idle", clock),
      p[0] + lunge,
      p[1],
    );
    if (id === activeId) drawDiamond(c, p[0] + lunge, p[1] - 43, "#ffe294", 3);
  });
  drawBattleFx(c, mx, my, elapsed);
  c.restore();
  drawBattleTop(c);
  drawWindow(c, 6, 164, 308, 19);
  const hp = state.hp / maxHP();
  const nextId = state.team[(f.turn + 1) % state.team.length];
  state.team.forEach((id, i) => {
    const x = 13 + 60 * i;
    drawDiamond(c, x + 2, 172, ARMOR_COLORS[id], 2);
    drawText(c, names[id], x + 7, 168, id === activeId ? "#ffe098" : id === nextId ? "#8fe4df" : "#c1cbe0");
    drawBar(c, x + 7, 177, 41, 2, hp, "#fbb7a3", "#d65d67");
  });
}
// ----- input / interaction -----
function near() {
  let a = entry
    .filter((o) => !hiddenNpc(o))
    .map((o) => [Math.hypot(state.x - o.x, state.y - o.y), o])
    .sort((a, b) => a[0] - b[0]);
  return a[0] && a[0][0] < 28 ? a[0][1] : null;
}
function solid(x, y) {
  const bounds = SR.getBounds(sceneMapId()) || { minX: 10, minY: 50, maxX: 550, maxY: 299 };
  return (
    x < bounds.minX ||
    y < bounds.minY ||
    x > bounds.maxX ||
    y > bounds.maxY ||
    blocks.some((b) => x + 3 > b.x && x - 3 < b.x + b.w && y > b.y && y - 2 < b.y + b.h) ||
    entry.some(
      (o) =>
        o.type !== "gate" &&
        o.type !== "door" &&
        !hiddenNpc(o) &&
        Math.abs(x - o.x) < 8 &&
        Math.abs(y - o.y) < 5,
    )
  );
}
function move(dx, dy) {
  let x = state.x + dx,
    y = state.y + dy;
  if (!solid(x, state.y)) state.x = x;
  if (!solid(state.x, y)) state.y = y;
}
function interact() {
  if (mode !== "world" || !$("#modal").hidden) return;
  const target = near();
  if (target) return target.use();
  if (promptMob) fightMob(promptMob);
}
function actionPress() {
  if (ui && ui.type === "modal") return confirmUI();
  if (mode === "title") return activateTitle(titleSel);
  interact();
}
const keyMap = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
};
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * VIEW_W,
    y: ((e.clientY - r.top) / r.height) * VIEW_H,
  };
}
function inRect(p, r) {
  return p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;
}
function handleCanvasPress(p) {
  if (!loaded) return;
  if (ui && ui.type === "modal") {
    const q = { x: p.x - UI_OX, y: p.y - modalStageY() };
    const custom = ui.custom;
    if (custom?.type === "worldMap") {
      const marker = custom.markers.find((m) => inRect(q, m));
      if (marker) return openWorldMap(marker.key);
    }
    if (custom?.type === "optic" && custom.grid && !custom.solved) {
      const gr = custom.grid;
      if (
        q.x >= gr.x &&
        q.y >= gr.y &&
        q.x < gr.x + gr.cols * gr.cw &&
        q.y < gr.y + gr.rows * gr.ch
      ) {
        return custom.pick(Math.floor((q.x - gr.x) / gr.cw), Math.floor((q.y - gr.y) / gr.ch));
      }
    }
    const hit = (ui.hits || []).find((h) => inRect(q, h));
    if (hit) {
      if (ui.choices.length === 1) return confirmUI();
      ui.sel = hit.i;
      return choose(hit.i);
    }
    if (ui.choices.length === 1) confirmUI();
    return;
  }
  if (mode === "title") {
    const hit = titleHit.find((h) => inRect(p, h));
    if (hit) activateTitle(hit.i);
    return;
  }
  if (mode === "world" && !ui) {
    const hit = hudSkillHits.find((h) => inRect(p, h));
    if (hit) showSkillInfo(hit.i);
  }
}
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  try {
    canvas.setPointerCapture?.(e.pointerId);
  } catch {}
  handleCanvasPress(canvasPoint(e));
});
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ([" ", "enter", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k))
    e.preventDefault();
  if (k === "m" && !e.repeat) {
    sound(muted);
    return;
  }
  if (k === "p" && !e.repeat && mode === "world") {
    if (ui?.custom?.type === "worldMap") close();
    else if (!ui) openWorldMap();
    return;
  }
  if (k === "f" && !e.repeat) {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
    return;
  }
  if (ui && ui.type === "modal") {
    if (e.repeat) return;
    if (["arrowup", "w", "arrowleft", "a"].includes(k)) stepChoice(-1);
    else if (["arrowdown", "s", "arrowright", "d"].includes(k)) stepChoice(1);
    else if (["e", " ", "enter"].includes(k)) confirmUI();
    return;
  }
  if (mode === "title") {
    if (e.repeat) return;
    if (["arrowup", "w", "arrowleft", "a"].includes(k)) moveTitle(-1);
    else if (["arrowdown", "s", "arrowright", "d"].includes(k)) moveTitle(1);
    else if (["enter", " ", "e"].includes(k)) activateTitle(titleSel);
    return;
  }
  if (keyMap[k]) keys.add(keyMap[k]);
  if (!e.repeat) {
    if ([" ", "enter", "e"].includes(k)) interact();
    if (k === "i" && mode === "world") bag();
  }
});
addEventListener("keyup", (e) => keys.delete(keyMap[e.key.toLowerCase()]));
addEventListener("blur", () => keys.clear());
addEventListener("pagehide", () => {
  if (state && !fight) save();
});
document.querySelectorAll("[data-k]").forEach((b) => {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    if (ui && ui.type === "modal") {
      const d = b.dataset.k;
      if (d === "up" || d === "left") stepChoice(-1);
      else if (d === "down" || d === "right") stepChoice(1);
      return;
    }
    if (mode === "title") {
      const d = b.dataset.k;
      if (d === "up" || d === "left") moveTitle(-1);
      else if (d === "down" || d === "right") moveTitle(1);
      return;
    }
    keys.add(b.dataset.k);
  };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => keys.delete(b.dataset.k);
});
function touchAct() {
  if (ui && ui.type === "modal") return confirmUI();
  if (mode === "title") return activateTitle(titleSel);
  interact();
}
$("#act").onclick = touchAct;
$("#bagTouch").onclick = () => {
  if (!ui && mode === "world") bag();
};
function modalStageY() {
  // Linear dialogue sits on the bottom edge; menus/puzzles stay centred.
  const linear =
    mode !== "battle" && ui && ui.type === "modal" && ui.choices.length === 1 && ui.text.length <= 225;
  return linear ? VIEW_H - 240 : UI_OY;
}
function drawModalStage(c) {
  if (!ui) return;
  const linear = mode !== "battle" && ui.choices.length === 1 && ui.text.length <= 225;
  if (!linear) {
    c.fillStyle = "rgba(5,8,20,0.5)";
    c.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  c.save();
  c.translate(UI_OX, modalStageY());
  drawModalUI(c);
  c.restore();
}
function frame(ms) {
  requestAnimationFrame(frame);
  if (!loaded) return;
  clock = ms / 1000;
  const dt = Math.min(0.05, clock - prev || 0.016);
  prev = clock;
  g.imageSmoothingEnabled = false;
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  if (mode === "title") {
    drawTitle(g);
    if (ui) drawModalStage(g);
  } else if (mode === "world") {
    let dx = 0,
      dy = 0;
    if (!ui) {
      dx = +keys.has("right") - +keys.has("left");
      dy = +keys.has("down") - +keys.has("up");
      if (dx || dy) {
        const l = Math.hypot(dx, dy);
        move((dx / l) * dt * 68, (dy / l) * dt * 68);
        heroMoving = true;
        if (Math.abs(dx) >= Math.abs(dy)) heroDir = dx < 0 ? 1 : 2;
        else heroDir = dy < 0 ? 3 : 0;
        if (clock - lastSave > 2) {
          save();
          lastSave = clock;
        }
      } else heroMoving = false;
    } else heroMoving = false;
    // defeated field monsters respawn after their cooldown
    for (const m of fieldMobs) {
      const ready = m.rank ? (expeditionData().ready[m.id] ?? 0) <= Date.now() :
        m.respawnAt && clock >= m.respawnAt;
      if (!m.active && ready) {
        m.active = true;
        m.respawnAt = 0;
      }
    }
    promptObj = near();
    promptMob = promptObj ? null : nearMob();
    drawWorld(g);
    if (effect && effect.kind === "transform") drawTransform(g);
    if (ui) drawModalStage(g);
  } else if (mode === "battle" && fight) {
    // full-bleed arena backdrop, with the classic 320x240 battle stage centred above it
    drawBattleBackdrop(g, battleArena());
    g.fillStyle = "rgba(6,12,27,.22)";
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.save();
    g.translate(UI_OX, UI_OY);
    drawBattle(g, true);
    if (ui) drawModalUI(g);
    g.restore();
  } else {
    drawTitle(g);
  }
}
layoutViewport();
window.assetsReady
  .then(() => {
    layoutViewport();
    loaded = true;
    prev = performance.now() / 1000;
    requestAnimationFrame(frame);
  })
  .catch((err) => {
    console.error(err);
    g.fillStyle = "#0b1027";
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    drawText(g, "NÃO FOI POSSÍVEL CARREGAR OS ASSETS", VIEW_W / 2, VIEW_H / 2 - 12, "#ffd68b", { align: "center" });
    drawText(g, "VERIFIQUE A PASTA ASSETS AO LADO DO JOGO", VIEW_W / 2, VIEW_H / 2 + 2, "#e6ecf7", {
      align: "center",
    });
  });
