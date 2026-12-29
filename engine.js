"use strict";
/*
 * Star Rangers asset engine.
 * Data-driven renderer for replaceable PNG art packs:
 * sheets/spritesheets, tile layers, independent collision, Y-sorted objects,
 * overhead (pass-behind) sprites, portraits and optional FX animations.
 * The gameplay code only calls semantic helpers (SR.drawActor, SR.drawSprite,
 * SR.drawMap, SR.getCollision, SR.drawEffect...).
 */
(function () {
  const OVER_ROLES = new Set(["over", "front", "foreground", "overlay"]);
  const DEFAULT_SCREEN = { width: 320, height: 240 };

  class AssetEngine {
    constructor(data = {}) {
      this.data = data;
      this.manifest = data.manifest || {};
      this.sheets = this.manifest.sheets || {};
      this.tilesets = this.manifest.tilesets || {};
      this.sprites = this.manifest.sprites || {};
      this.effects = this.manifest.effects || {};
      this.actors = this.manifest.actors || {};
      this.screen = Object.assign({}, DEFAULT_SCREEN, this.manifest.screen || {});
      this.pixelArt = this.manifest.pixelArt !== false;
      this.images = {}; // sheet id -> Image
      this.extraImages = {}; // raw layer src -> Image
      this.maps = {};
      this.tileData = data.tileData || {};
      this.overheadQueue = [];
      this.activeEffects = [];
      const maps = data.maps || {};
      for (const [id, map] of Object.entries(maps)) {
        if (map) this.registerMap(id, map);
      }
      this.ready = this.loadImages();
    }

    registerMap(id, map) {
      this.maps[id] = Object.assign({ id, layers: [], objects: [], collision: [] }, map);
      return this.maps[id];
    }

    getMap(id) {
      return this.maps[id] || null;
    }

    assetUrl(src) {
      return (window.ASSET_DATA && window.ASSET_DATA[src]) || src;
    }

    loadImage(src, optional = false) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
          if (optional) resolve(null);
          else reject(new Error("Falha ao carregar asset: " + src));
        };
        img.src = this.assetUrl(src);
      });
    }

    async loadImages() {
      const jobs = [];
      for (const [name, def] of Object.entries(this.sheets)) {
        if (!def || !def.src) continue;
        jobs.push(
          this.loadImage(def.src, !!def.optional).then((img) => {
            if (img) this.images[name] = img;
          }),
        );
      }
      // Raw image layers (not referenced through a sheet) are also preloaded.
      const extra = new Set();
      for (const map of Object.values(this.maps)) {
        for (const layer of map.layers || []) {
          if (layer.type === "image" && layer.src && !layer.src.startsWith("sheet:"))
            extra.add(layer.src);
        }
      }
      for (const src of extra) {
        jobs.push(
          this.loadImage(src, true).then((img) => {
            if (img) this.extraImages[src] = img;
          }),
        );
      }
      await Promise.all(jobs);
      return true;
    }

    // ---------- pixel-perfect primitives ----------
    setPixelPerfect(ctx) {
      ctx.imageSmoothingEnabled = !this.pixelArt ? true : false;
      if ("mozImageSmoothingEnabled" in ctx)
        ctx.mozImageSmoothingEnabled = ctx.imageSmoothingEnabled;
      if ("webkitImageSmoothingEnabled" in ctx)
        ctx.webkitImageSmoothingEnabled = ctx.imageSmoothingEnabled;
      if ("msImageSmoothingEnabled" in ctx) ctx.msImageSmoothingEnabled = ctx.imageSmoothingEnabled;
      return ctx;
    }

    sheet(name) {
      return this.sheets[name] || null;
    }

    imageOf(name) {
      return this.images[name] || null;
    }

    sheetColumns(name) {
      const sh = this.sheets[name] || {};
      if (sh.columns) return sh.columns;
      const img = this.images[name];
      const fw = sh.frame && sh.frame.w;
      return img && fw ? Math.max(1, Math.floor(img.width / fw)) : 1;
    }

    /**
     * Resolve a frame reference into a source rectangle.
     * Accepted refs: grid index (number), [sx,sy,sw,sh], {x,y,w,h}, {col,row}, {index}.
     */
    resolveFrame(sheetName, ref, columnsOverride) {
      const sh = this.sheets[sheetName];
      if (!sh) return null;
      const fw = (sh.frame && sh.frame.w) || 1;
      const fh = (sh.frame && sh.frame.h) || 1;
      const cols = columnsOverride || this.sheetColumns(sheetName);
      const margin = sh.margin || 0;
      const spacing = sh.spacing || 0;
      const grid = (col, row) => ({
        sheet: sheetName,
        sx: margin + col * (fw + spacing),
        sy: margin + row * (fh + spacing),
        sw: fw,
        sh: fh,
      });
      if (Array.isArray(ref)) {
        if (ref.length === 4)
          return { sheet: sheetName, sx: ref[0], sy: ref[1], sw: ref[2], sh: ref[3] };
        if (ref.length === 2) return grid(ref[0], ref[1]);
        ref = ref[0] || 0;
      }
      if (ref && typeof ref === "object") {
        if (ref.sheet) {
          const nested = this.resolveFrame(ref.sheet, ref.frame ?? ref.index ?? 0);
          if (!nested) return null;
          return Object.assign(nested, ref);
        }
        if ("x" in ref && "y" in ref) {
          return { sheet: sheetName, sx: ref.x, sy: ref.y, sw: ref.w || fw, sh: ref.h || fh };
        }
        if ("col" in ref) return grid(ref.col, ref.row || 0);
        if ("index" in ref) ref = ref.index;
      }
      const idx = typeof ref === "number" ? ref : 0;
      return grid(((idx % cols) + cols) % cols, Math.floor(idx / cols));
    }

    /**
     * Draw one source rectangle anchored at (x,y). Origin is measured in
     * unscaled source pixels. Destination coordinates are always integers.
     */
    drawFrame(ctx, sheetName, rect, x, y, opts = {}) {
      if (!rect) return false;
      const img = this.images[rect.sheet || sheetName];
      if (!img) return false;
      const sh = this.sheets[sheetName] || {};
      const origin = opts.origin || sh.origin || rect.origin || { x: 0, y: 0 };
      const ox = Array.isArray(origin) ? origin[0] : origin.x || 0;
      const oy = Array.isArray(origin) ? origin[1] : origin.y || 0;
      const scale = opts.scale == null ? 1 : opts.scale;
      const dw = Math.round(rect.sw * scale);
      const dh = Math.round(rect.sh * scale);
      const destX = Math.round(x - ox * scale);
      const destY = Math.round(y - oy * scale);
      const alpha = opts.alpha == null ? 1 : opts.alpha;
      ctx.save();
      this.setPixelPerfect(ctx);
      if (alpha < 1) ctx.globalAlpha = alpha;
      if (opts.flipX) {
        ctx.translate(destX + dw, destY);
        ctx.scale(-1, 1);
        ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, dw, dh);
      } else {
        ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, destX, destY, dw, dh);
      }
      ctx.restore();
      return true;
    }

    // ---------- semantic sprite clips (props, monsters, bosses, FX...) ----------
    hasSprite(name) {
      const def = this.sprites[name];
      return !!(def && this.images[def.sheet]);
    }

    frameIndexFor(def, time = 0, forced) {
      const frames = def.frames && def.frames.length ? def.frames : [0];
      if (forced != null) return frames[Math.max(0, Math.min(frames.length - 1, forced))];
      const fps = def.fps || 1;
      let i = Math.floor(Math.max(0, time) * fps);
      if (def.loop === false) i = Math.min(i, frames.length - 1);
      else i = ((i % frames.length) + frames.length) % frames.length;
      return frames[i];
    }

    drawSprite(ctx, name, x, y, opts = {}) {
      const def = this.sprites[name];
      if (!def) return false;
      return this.drawSpriteDef(ctx, def, x, y, opts);
    }

    drawSpriteDef(ctx, def, x, y, opts = {}, sheetHint) {
      const sheetName = def.sheet || sheetHint;
      if (!sheetName || !this.images[sheetName]) return false;
      const frameRef = this.frameIndexFor(def, opts.time || 0, opts.frameIndex);
      const rect = this.resolveFrame(sheetName, frameRef);
      if (!rect) return false;
      const sh = this.sheets[sheetName] || {};
      const origin = def.origin || rect.origin || opts.origin || sh.origin || { x: 0, y: 0 };
      const ok = this.drawFrame(
        ctx,
        sheetName,
        rect,
        x,
        y,
        Object.assign({}, opts, {
          origin,
          scale: (def.scale == null ? 1 : def.scale) * (opts.scale == null ? 1 : opts.scale),
        }),
      );
      if (ok && def.overhead && opts.queueOverhead !== false) {
        this.queueOverhead(def.overhead, x, y, Object.assign({}, opts, { queueOverhead: false }));
      }
      return ok;
    }

    /** Queue a foreground sprite that must be drawn after all Y-sorted entities. */
    queueOverhead(overhead, x, y, opts = {}) {
      if (!overhead) return;
      this.overheadQueue.push({
        overhead,
        x,
        y,
        opts: Object.assign({}, opts, { queueOverhead: false }),
      });
    }

    flushOverhead(ctx) {
      // Draw in insertion order; each entry can be a sprite name or an inline sprite definition.
      for (const item of this.overheadQueue) {
        const { overhead, x, y, opts } = item;
        if (typeof overhead === "string") this.drawSprite(ctx, overhead, x, y, opts);
        else if (overhead && overhead.sprite) this.drawSprite(ctx, overhead.sprite, x, y, opts);
        else if (overhead && overhead.sheet) this.drawSpriteDef(ctx, overhead, x, y, opts);
        else if (overhead && overhead.frames)
          this.drawSpriteDef(ctx, overhead, x, y, opts, overhead.sheet || "props");
      }
      this.overheadQueue.length = 0;
    }

    beginScene() {
      this.overheadQueue.length = 0;
    }

    // ---------- actors (4-direction animated character sheets) ----------
    actorInfo(character, form = 0, direction = 0) {
      const a = this.actors;
      const sheet = a.sheet || "heroes";
      let charIndex =
        typeof character === "number"
          ? character
          : (a.characters || []).indexOf(String(character).toLowerCase());
      if (charIndex < 0) return null;
      const forms = a.forms || [{ name: "base", rowOffset: 0 }];
      let formIndex = typeof form === "number" ? form : forms.findIndex((f) => f.name === form);
      if (formIndex < 0) formIndex = 0;
      const formDef = forms[formIndex] || { rowOffset: 0 };
      const dirs = a.directions || ["down", "left", "right", "up"];
      let dirIndex = typeof direction === "number" ? direction : dirs.indexOf(direction);
      if (dirIndex < 0) dirIndex = 0;
      const rowsPerCharacter = a.rowsPerCharacter || forms.length;
      const row = charIndex * rowsPerCharacter + (formDef.rowOffset || 0);
      return { sheet, charIndex, formIndex, formDef, dirIndex, row, rowsPerCharacter };
    }

    actorFrameIndex(animation, time = 0) {
      const anim = (this.actors.animations || {})[animation] || { frames: [0], fps: 1, loop: true };
      const list = anim.frames && anim.frames.length ? anim.frames : [0];
      let i = Math.floor(Math.max(0, time) * (anim.fps || 1));
      if (anim.loop === false) i = Math.min(i, list.length - 1);
      else i = ((i % list.length) + list.length) % list.length;
      return list[i];
    }

    drawActor(ctx, opts = {}) {
      const a = this.actors;
      const info = this.actorInfo(
        opts.character,
        opts.form == null ? 0 : opts.form,
        opts.direction == null ? 0 : opts.direction,
      );
      if (!info) return false;
      const img = this.images[info.sheet];
      if (!img) return false;
      const sh = this.sheets[info.sheet] || {};
      const fw = (a.frame && a.frame.w) || (sh.frame && sh.frame.w) || 24;
      const fh = (a.frame && a.frame.h) || (sh.frame && sh.frame.h) || 32;
      const columns = a.columns || this.sheetColumns(info.sheet);
      const framesPerDirection = a.framesPerDirection || 4;
      let frame = opts.frame;
      if (frame == null) frame = this.actorFrameIndex(opts.animation || "idle", opts.time || 0);
      frame = Math.max(0, Math.min(framesPerDirection - 1, frame | 0));
      const margin = a.margin || 0;
      const spacing = a.spacing || 0;
      const col = info.dirIndex * framesPerDirection + frame;
      if (col >= columns) return false;
      const sx = margin + col * (fw + spacing);
      const sy = margin + info.row * (fh + spacing);
      const origin = opts.origin || a.origin || sh.origin || { x: fw / 2, y: fh - 2 };
      return this.drawFrame(
        ctx,
        info.sheet,
        { sheet: info.sheet, sx, sy, sw: fw, sh: fh },
        opts.x,
        opts.y,
        Object.assign({}, opts, { origin }),
      );
    }

    // ---------- layered maps ----------
    layerRole(layer) {
      const role = String(layer.role || "under").toLowerCase();
      return OVER_ROLES.has(role) ? "over" : "under";
    }

    parseTileRows(layer) {
      let data = layer.tiles;
      if (!data && layer.data != null)
        data = typeof layer.data === "string" ? this.tileData[layer.data] : layer.data;
      if (!data) return [];
      const decodeChar = (ch) => {
        if (ch === "." || ch === " " || ch === "-") return -1;
        const v = parseInt(ch, 36);
        return Number.isFinite(v) ? v : -1;
      };
      if (typeof data === "string") {
        const lines = data.split(/\r?\n/).filter((r) => r.trim().length);
        if (lines.some((row) => row.includes(","))) {
          // CSV numérico (ex.: camada exportada do Tiled). Configure layer.empty e tileset.firstId.
          return lines.map((row) =>
            row
              .split(",")
              .map((cell) => {
                const t = cell.trim();
                if (!t) return -1;
                const n = Number(t);
                return Number.isFinite(n) ? n : -1;
              })
              .filter((n, i, a) => !(i === a.length - 1 && n === -1)),
          );
        }
        return lines.map((row) => [...row.trim()].map(decodeChar));
      }
      if (Array.isArray(data) && data.length && typeof data[0] === "string") {
        return data.map((row) => [...row].map(decodeChar));
      }
      if (Array.isArray(data) && Array.isArray(data[0])) return data;
      if (Array.isArray(data) && layer.width && layer.height) {
        // Tiled-style flat numeric data array
        const rows = [];
        for (let y = 0; y < layer.height; y++)
          rows.push(data.slice(y * layer.width, (y + 1) * layer.width));
        return rows;
      }
      return [];
    }

    tileRect(tilesetId, id) {
      const ts = this.tilesets[tilesetId];
      if (!ts) return null;
      const sh = this.sheets[ts.sheet] || {};
      const img = this.images[ts.sheet];
      if (!img) return null;
      const tw = (ts.tile && ts.tile.w) || (sh.frame && sh.frame.w) || 16;
      const th = (ts.tile && ts.tile.h) || (sh.frame && sh.frame.h) || 16;
      const cols = ts.columns || Math.max(1, Math.floor(img.width / tw));
      const local = id - (ts.firstId || 0);
      if (local < 0) return null;
      const margin = ts.margin || 0;
      const spacing = ts.spacing == null ? 0 : ts.spacing;
      const col = local % cols,
        row = Math.floor(local / cols);
      const sx = margin + col * (tw + spacing),
        sy = margin + row * (th + spacing);
      if (sx + tw > img.width || sy + th > img.height) return null;
      return { sheet: ts.sheet, sx, sy, sw: tw, sh: th };
    }

    animatedTileId(ts, id, time = 0, row = 0, col = 0) {
      const anims = ts.animations || {};
      const anim = anims[id] != null ? anims[id] : anims[String(id)];
      if (!anim) return id;
      const frames = Array.isArray(anim) ? anim : anim.frames;
      if (!frames || !frames.length) return id;
      const fps = Array.isArray(anim) ? ts.animationFps || 4 : anim.fps || ts.animationFps || 4;
      // Tiny per-cell phase offsets break the grid rhythm without desynchronising palettes.
      const step = Math.floor(Math.max(0, time) * fps + col * 0.17 + row * 0.09);
      return frames[((step % frames.length) + frames.length) % frames.length];
    }

    drawTileLayer(ctx, layer, camX, camY, time = 0) {
      const ts = this.tilesets[layer.tileset];
      if (!ts || !this.images[ts.sheet]) return false;
      const rows = this.parseTileRows(layer);
      if (!rows.length) return false;
      const sheet = this.sheets[ts.sheet] || {};
      const tw = (ts.tile && ts.tile.w) || (sheet.frame && sheet.frame.w) || 16;
      const th = (ts.tile && ts.tile.h) || (sheet.frame && sheet.frame.h) || 16;
      const ox = layer.x || 0,
        oy = layer.y || 0;
      const alpha = layer.alpha == null ? 1 : layer.alpha;
      const prevAlpha = ctx.globalAlpha;
      ctx.save();
      this.setPixelPerfect(ctx);
      if (alpha < 1) ctx.globalAlpha = alpha;
      const rawEmpty = layer.empty == null ? [-1] : layer.empty;
      const empty = Array.isArray(rawEmpty) ? rawEmpty : [rawEmpty];
      for (let row = 0; row < rows.length; row++) {
        const y = oy + row * th - camY;
        if (y + th < 0 || y >= this.screen.height) continue;
        const line = rows[row];
        const n = line.length;
        // `repeatX` extends the first/last terrain column past the map edges for wide full-screen views.
        const startCol = layer.repeatX ? Math.floor((camX - ox) / tw) : 0;
        const endCol = layer.repeatX ? Math.ceil((camX + this.screen.width - ox) / tw) : n - 1;
        for (let col = startCol; col <= endCol; col++) {
          const srcCol = col < 0 ? 0 : col >= n ? n - 1 : col;
          const id = this.animatedTileId(ts, line[srcCol], time, row, srcCol);
          if (id == null || empty.includes(id)) continue;
          const x = ox + col * tw - camX;
          if (x + tw < 0 || x >= this.screen.width) continue;
          const rect = this.tileRect(layer.tileset, id);
          if (!rect) continue;
          ctx.drawImage(
            this.images[ts.sheet],
            rect.sx,
            rect.sy,
            rect.sw,
            rect.sh,
            Math.round(x),
            Math.round(y),
            rect.sw,
            rect.sh,
          );
        }
      }
      ctx.restore();
      ctx.globalAlpha = prevAlpha;
      return true;
    }

    drawImageLayer(ctx, layer, camX, camY) {
      let img = null,
        rect = null;
      if (layer.sheet) {
        img = this.images[layer.sheet];
        if (img && layer.srcRect) rect = this.resolveFrame(layer.sheet, layer.srcRect);
      } else if (layer.src) {
        img = this.extraImages[layer.src] || this.images[layer.src];
      }
      if (!img) return false;
      const sx = rect ? rect.sx : layer.sx || 0;
      const sy = rect ? rect.sy : layer.sy || 0;
      const sw = rect ? rect.sw : layer.sw || img.width;
      const sh = rect ? rect.sh : layer.sh || img.height;
      const parallax = layer.parallax == null ? 1 : layer.parallax;
      const dx = Math.round((layer.x || 0) - camX * parallax);
      const dy = Math.round((layer.y || 0) - camY * parallax);
      ctx.save();
      this.setPixelPerfect(ctx);
      if (layer.alpha != null) ctx.globalAlpha = layer.alpha;
      if (layer.flipX) {
        ctx.translate(dx + sw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      } else {
        ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
      }
      ctx.restore();
      return true;
    }

    /**
     * Draw all layers of one role ("under" below entities, "over" above them).
     * Layers are ordered by z, then declaration order. Unknown layer types are skipped.
     */
    drawMap(ctx, mapId, role, camX, camY, time = 0) {
      const map = this.maps[mapId];
      if (!map) return false;
      const layers = (map.layers || [])
        .map((layer, index) => ({ layer, index }))
        .filter(({ layer }) => this.layerRole(layer) === role)
        .sort((a, b) => (a.layer.z || 0) - (b.layer.z || 0) || a.index - b.index);
      for (const { layer } of layers) {
        if (layer.type === "tilelayer" || layer.tiles || layer.data != null)
          this.drawTileLayer(ctx, layer, camX, camY, time);
        else if (layer.type === "image" || layer.sheet || layer.src)
          this.drawImageLayer(ctx, layer, camX, camY);
      }
      return true;
    }

    /** Decorative map objects participate in the same Y sort as actors. */
    getMapObjects(mapId) {
      const map = this.maps[mapId];
      return (map && Array.isArray(map.objects) && map.objects) || [];
    }

    drawMapObject(ctx, object, camX, camY, opts = {}) {
      if (!object || object.visible === false) return false;
      const name = object.sprite || object.clip;
      if (!name) return false;
      const x = (object.x || 0) + (object.offsetX || 0) - camX;
      const y = (object.y || 0) + (object.offsetY || 0) - camY;
      const drawOpts = Object.assign({ queueOverhead: true }, opts, {
        scale: object.scale == null ? 1 : object.scale,
        time: opts.time == null ? 0 : opts.time,
      });
      if (object.alpha != null) drawOpts.alpha = object.alpha;
      if (object.flipX != null) drawOpts.flipX = object.flipX;
      const ok = this.drawSprite(ctx, name, x, y, drawOpts);
      if (ok && object.overhead) {
        this.queueOverhead(
          object.overhead,
          x + (object.overheadOffsetX || 0),
          y + (object.overheadOffsetY || 0),
          Object.assign({}, drawOpts, { queueOverhead: false }),
        );
      }
      return ok;
    }

    /** Collision rectangles in logical map pixels; completely independent from art layers. */
    getCollision(mapId) {
      const map = this.maps[mapId];
      return (map && Array.isArray(map.collision) ? map.collision : []).map((r) =>
        Array.isArray(r)
          ? { x: r[0], y: r[1], w: r[2], h: r[3] }
          : { x: r.x || 0, y: r.y || 0, w: r.w || 0, h: r.h || 0 },
      );
    }

    getBounds(mapId) {
      const map = this.maps[mapId];
      return (map && map.bounds) || null;
    }

    // ---------- optional external FX clips ----------
    effectSpriteName(kind, variant = 0) {
      const fx = this.effects[kind];
      if (!fx) return null;
      let list = Array.isArray(fx.sprites) ? fx.sprites : [fx.sprites];
      list = list.filter(Boolean);
      if (!list.length) return null;
      const name =
        list.length > 1 && typeof variant === "number"
          ? list[Math.min(list.length - 1, Math.max(0, variant))]
          : list[0];
      return this.hasSprite(name) ? name : null;
    }

    /** Returns true only when a real external FX clip was drawn; otherwise the game keeps its fallback. */
    drawEffect(ctx, kind, variant, x, y, time, opts = {}) {
      const name = this.effectSpriteName(kind, variant);
      if (!name) return false;
      return this.drawSprite(
        ctx,
        name,
        x,
        y,
        Object.assign({}, opts, { time, queueOverhead: false }),
      );
    }

    spawnEffect(kind, x, y, opts = {}) {
      const fx = this.effects[kind] || {};
      const entry = {
        kind,
        variant: opts.variant || 0,
        x,
        y,
        age: 0,
        duration: opts.duration == null ? 1 : opts.duration,
        anchor: opts.anchor || fx.anchor || "enemy",
        layer: opts.layer || "over",
        scale: opts.scale,
      };
      this.activeEffects.push(entry);
      return entry;
    }

    updateEffects(dt) {
      for (const e of this.activeEffects) e.age += dt;
      this.activeEffects = this.activeEffects.filter((e) => e.age < e.duration);
    }

    drawEffects(ctx, layer = "over") {
      for (const e of this.activeEffects) {
        if (e.layer !== layer) continue;
        this.drawEffect(ctx, e.kind, e.variant, e.x, e.y, e.age, { scale: e.scale });
      }
    }
  }

  window.AssetEngine = AssetEngine;
  window.SR = new AssetEngine(window.SR_DATA || { manifest: {}, maps: {}, tileData: {} });
})();
