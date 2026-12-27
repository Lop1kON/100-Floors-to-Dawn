const Render = {
  cvs: null, ctx: null, bloomCvs: null, bloomCtx: null,
  hd: 2,
  cols: 0, rows: 0, cw: 9, ch: 15, subX: 0, subY: 0,
  camX: 0, camY: 0, shake: 0, buf: [],

  init() {
    this.cvs = document.getElementById("game");
    this.ctx = this.cvs.getContext("2d");
    this.bloomCvs = document.createElement("canvas");
    this.bloomCtx = this.bloomCvs.getContext("2d");
    window.addEventListener("resize", () => this.resize());
    this.resize();
  },

  resize() {
    const isMob = document.body.classList.contains("mobile-mode");
    const baseScale = isMob ? 22 : Math.max(20, Math.round(window.innerHeight / 46));
    this.ch = Math.max(10, Math.round(baseScale / this.hd));
    this.cw = Math.max(6, Math.round(this.ch * 0.6));
    this.cvs.width = window.innerWidth;
    this.cvs.height = window.innerHeight;
    this.bloomCvs.width = Math.max(120, Math.floor(this.cvs.width / 8));
    this.bloomCvs.height = Math.max(68, Math.floor(this.cvs.height / 8));
    this.cols = Math.ceil(this.cvs.width / this.cw) + 2;
    this.rows = Math.ceil(this.cvs.height / this.ch) + 2;
    this.buf = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => ({ ch: " ", col: "#06080d", bg: null }))
    );
    this.ctx.font = `bold ${this.ch}px 'Consolas', 'Courier New', monospace`;
    this.ctx.textBaseline = "top";
  },

  draw(dt, finalTimer) {
    this.camX += (Player.x - this.camX) * Math.min(1, dt * 12);
    this.camY += (Player.y - this.camY) * Math.min(1, dt * 12);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 8.5);

    for (let y = 0; y < this.rows; y++) {
      const row = this.buf[y];
      for (let x = 0; x < this.cols; x++) { row[x].ch = " "; row[x].bg = null; }
    }

    if (GameState.mode === "menu") { this.flush(); return; }
    if (GameState.mode === "falling") {
      this.subX = 0; this.subY = 0;
      this.drawFalling(GameState.timer);
      this.flush(); return;
    }
    if (GameState.mode === "biome_banner") {
      this.subX = 0; this.subY = 0;
      this.drawBiomeBanner(GameState.timer);
      this.flush(); return;
    }
    if (World.floor > World.maxFloors) {
      this.subX = 0; this.subY = 0;
      this.drawEnding(finalTimer);
      this.flush(); return;
    }

    const S = this.hd;
    const rawStartX = this.camX * S - this.cols / 2;
    const rawStartY = this.camY * S - this.rows / 2;
    const startX = Math.floor(rawStartX);
    const startY = Math.floor(rawStartY);
    this.subX = -(rawStartX - startX) * this.cw;
    this.subY = -(rawStartY - startY) * this.ch;

    const b = World.biome;
    const flicker = Math.sin(performance.now() * 0.015) * 1.8;
    const lightRadius = 46 + flicker;

    let lastWy = -999, rowCache = null;
    for (let sy = 0; sy < this.rows; sy++) {
      const wy = Math.floor((startY + sy) / S);
      const bufRow = this.buf[sy];
      if (wy < 0 || wy >= MH) continue;
      if (wy === lastWy && rowCache) {
        for (let sx = 0; sx < this.cols; sx++) {
          const c = rowCache[sx];
          if (c) { bufRow[sx].ch = c.ch; bufRow[sx].col = c.col; }
        }
        continue;
      }
      lastWy = wy;
      rowCache = new Array(this.cols);
      let lastWx = -999, lastCell = null;

      for (let sx = 0; sx < this.cols; sx++) {
        const wx = Math.floor((startX + sx) / S);
        if (wx < 0 || wx >= MW) continue;
        if (wx === lastWx) {
          if (lastCell) { bufRow[sx].ch = lastCell.ch; bufRow[sx].col = lastCell.col; rowCache[sx] = lastCell; }
          continue;
        }
        lastWx = wx; lastCell = null;

        const dist = Math.hypot(wx - Player.x, (wy - Player.y) * 1.48);
        if (dist > lightRadius + 16) continue;

        const isW = World.grid[wy][wx] === 1;
        let light = Math.max(0.06, 1 - dist / lightRadius);
        if (!isW && dist > 6 && !World.hasLineOfSight(Player.x, Player.y, wx, wy)) light *= 0.24;

        const dVal = World.density[wy][wx];
        if (isW) {
          const up = wy > 0 && World.grid[wy - 1][wx] === 0;
          const dn = wy < MH - 1 && World.grid[wy + 1][wx] === 0;
          const lt = wx > 0 && World.grid[wy][wx - 1] === 0;
          const rt = wx < MW - 1 && World.grid[wy][wx + 1] === 0;
          const edge = up || dn || lt || rt;

          let edgeCh = "▓";
          if ((up && lt) || (dn && rt)) edgeCh = "/";
          else if ((up && rt) || (dn && lt)) edgeCh = "\\";
          else if (lt || rt) edgeCh = "|";
          else if (up) edgeCh = "-";
          else if (dn) edgeCh = "_";

          const idx = Math.min(b.wall.length - 1, Math.floor((1 - light * 0.7 + dVal * 0.3) * b.wall.length));
          const rgb = edge ? b.edgeRGB : b.wallRGB;
          const mult = edge ? Math.max(0.36, light * 1.1) : Math.max(0.14, light * 0.8);
          lastCell = {
            ch: edge ? edgeCh : b.wall[idx],
            col: `rgb(${Math.round(rgb[0] * mult)},${Math.round(rgb[1] * mult)},${Math.round(rgb[2] * mult)})`
          };
        } else {
          const fIdx = Math.min(b.floor.length - 1, Math.floor(dVal * b.floor.length));
          const mult = Math.max(0.16, light * 0.85);
          const torchBoost = Math.max(0, 1 - dist / 20) * 0.35;
          const r = Math.min(255, Math.round((b.floorRGB[0] + b.torchRGB[0] * torchBoost) * mult));
          const g = Math.min(255, Math.round((b.floorRGB[1] + b.torchRGB[1] * torchBoost) * mult));
          const bl = Math.min(255, Math.round((b.floorRGB[2] + b.torchRGB[2] * torchBoost) * mult));
          lastCell = { ch: b.floor[fIdx], col: `rgb(${r},${g},${bl})` };
        }
        bufRow[sx].ch = lastCell.ch; bufRow[sx].col = lastCell.col; rowCache[sx] = lastCell;
      }
    }

    for (const w of Combat.warnings) {
      const blink = Math.floor(w.timer * 18) % 2 === 0;
      const warnCol = blink ? "#ff1744" : "#ff8a80";
      if (w.type === "line") {
        const steps = Math.max(10, Math.round(Math.hypot(w.x2 - w.x1, w.y2 - w.y1) * 1.5 * S));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          this.putChar(Math.round((w.x1 + (w.x2 - w.x1) * t) * S - startX), Math.round((w.y1 + (w.y2 - w.y1) * t) * S - startY), k % 2 === 0 ? "═" : "!", warnCol);
        }
      } else if (w.type === "circle") {
        const steps = Math.max(16, Math.round(w.r * 7 * S));
        for (let k = 0; k < steps; k++) {
          const a = (Math.PI * 2 * k) / steps;
          this.putChar(Math.round((w.x + Math.cos(a) * w.r) * S - startX), Math.round((w.y + Math.sin(a) * w.r * 0.65) * S - startY), "◈", warnCol);
        }
      } else if (w.type === "cone") {
        for (let r = 3; r <= w.r; r += 2 / S) {
          for (let s = -2; s <= 2; s++) {
            const a = w.ang + s * 0.21;
            this.putChar(Math.round((w.x + Math.cos(a) * r) * S - startX), Math.round((w.y + Math.sin(a) * r * 0.65) * S - startY), "·", warnCol);
          }
        }
      }
    }

    if (Combat.waves) {
      for (const w of Combat.waves) {
        const ratio = 1 - (w.life / w.maxLife);
        const curR = w.r + (w.maxR - w.r) * ratio;
        const col = ratio < 0.25 ? "#ffffff" : (ratio < 0.65 ? w.col : "#ff1744");
        const steps = Math.max(16, Math.round(curR * 7 * S));
        for (let k = 0; k < steps; k++) {
          const a = (Math.PI * 2 * k) / steps;
          const ch = Math.abs(Math.cos(a)) > 0.7 ? (Math.cos(a) > 0 ? ")" : "(") : "~";
          this.putChar(Math.round((w.x + Math.cos(a) * curR) * S - startX), Math.round((w.y + Math.sin(a) * curR * 0.65) * S - startY), ch, col);
        }
      }
    }

    for (const o of Combat.orbs) this.putChar(Math.round(o.x * S - startX), Math.round(o.y * S - startY), "✦", "#00e5ff");
    if (Combat.coins) {
      for (const c of Combat.coins) this.putChar(Math.round(c.x * S - startX), Math.round(c.y * S - startY), "$", "#ffd700");
    }

    for (const p of World.pickups) {
      const sx = Math.round(p.x * S - startX), sy = Math.round(p.y * S - startY);
      if (p.type === "portal") this.putSprite(sx, sy, ["╔══▼══╗", "║ (O) ║", "║  @  ║", "╚══▲══╝"], "#00e5ff");
      else if (p.type === "chest") this.putSprite(sx, sy, ["┌─────┐", "│ [■] │", "└─────┘"], "#ffd700");
      else if (p.type === "altar") this.putSprite(sx, sy, ["  /▲\\  ", " ◄(☠)► ", " ═════ "], "#ff1744");
      else if (p.type === "potion") this.putSprite(sx, sy, ["  ╦  ", " (♥) ", "  ╨  "], "#ff4081");
      else if (p.type && p.type.startsWith("shop_")) {
        const icon = p.type === "shop_heal" ? "♥" : (p.type === "shop_dmg" ? "†" : (p.type === "shop_perk" ? "★" : "◈"));
        this.putSprite(sx, sy - 1, ["┌─────┐", `│ [${icon}] │`, "└─────┘"], "#ffd700");
        this.putSprite(sx, sy + 2, [p.label, `[ ${p.cost}$ ]`], Player.gold >= p.cost ? "#4af626" : "#ff5252");
      }
    }

    for (const e of Combat.enemies) {
      this.drawEnemySprite(Math.round(e.x * S - startX), Math.round(e.y * S - startY), e);
    }

    const px = Math.round(Player.x * S - startX), py = Math.round(Player.y * S - startY);
    const hurtFlash = Player.invuln > 0 && Math.floor(Player.invuln * 22) % 2;
    const isSlow = Player.slowTimer > 0;
    const clsInfo = (typeof CLASSES !== "undefined" && CLASSES.find(c => c.id === Player.classId)) || { col: "#4af626", edge: "#00a152" };
    const mainCol = hurtFlash ? "#ff1744" : (Player.parryBoost ? "#ffd700" : (isSlow ? "#00e5ff" : clsInfo.col));
    const edgeCol = hurtFlash ? "#ff1744" : (Player.parryBoost ? "#ffffff" : (isSlow ? "#0288d1" : clsInfo.edge));

    if (S === 2) {
      const step = Math.sin(Player.walkPhase) > 0;
      const l1 = step ? "   /     \\   " : "    │   │    ";
      const l2 = step ? "  ─┘     └─  " : "   ─┘   └─   ";
      const spr = clsInfo.sprite ? [...clsInfo.sprite] : [
        "    .───.    ", "   (  ◉  )   ", "  /││ † ││\\  ", " / │▐██▌│ \\  ", l1, l2
      ];
      spr[4] = l1; spr[5] = l2;
      this.putSprite(px, py, spr, mainCol);
    } else {
      const legs = Math.sin(Player.walkPhase) > 0 ? "  / \\  " : "  | |  ";
      this.putMultiSprite(px, py, [
        { t: "  (◉)  ", m: { "(": edgeCol, ")": edgeCol, "◉": "#ffd740" } },
        { t: " /|†|\\ ", m: { "/": "#cfd8dc", "\\": "#cfd8dc", "|": mainCol, "†": "#ff1744" } },
        { t: "  ▐█▌  ", m: { "▐": edgeCol, "▌": edgeCol, "█": mainCol } },
        { t: legs,      m: { "/": "#cfd8dc", "\\": "#cfd8dc", "|": "#cfd8dc" } }
      ], mainCol, hurtFlash);
    }

    const ax = Math.round((Player.x + Math.cos(Player.angle) * 6) * S - startX);
    const ay = Math.round((Player.y + Math.sin(Player.angle) * 3.8) * S - startY);
    this.putChar(ax, ay, "+", "#00e5ff");

    if (Player.swingTimer > 0) {
      const progress = 1 - (Player.swingTimer / 0.17);
      if (Player.classId === "lancer") {
        // Длинный пронзающий выпад копьём вперёд
        const thrust = Math.sin(progress * Math.PI) * (Player.reach + 2.5);
        for (let r = 2.2; r <= thrust; r += 0.7 / S) {
          const sx = Math.round((Player.x + Math.cos(Player.angle) * r) * S - startX);
          const sy = Math.round((Player.y + Math.sin(Player.angle) * r * 0.65) * S - startY);
          const isTip = r > thrust - 1.3;
          const ch = isTip ? "►" : (Math.abs(Math.cos(Player.angle)) > 0.6 ? "═" : "/");
          this.putChar(sx, sy, ch, isTip ? "#ffffff" : "#fbbf24");
        }
      } else if (Player.classId === "shadow") {
        // Двойной быстрый росчерк кинжалов
        for (const dir of [-1, 1]) {
          const ang = Player.angle + (-0.75 + progress * 1.5) * dir;
          for (let r = 2.4; r <= Player.reach; r += 0.85 / S) {
            const sx = Math.round((Player.x + Math.cos(ang) * r) * S - startX);
            const sy = Math.round((Player.y + Math.sin(ang) * r * 0.65) * S - startY);
            this.putChar(sx, sy, r > Player.reach - 1.1 ? "✦" : "~", r > Player.reach - 1.1 ? "#ffffff" : "#c084fc");
          }
        }
      } else {
        // Классическая дуга меча
        const dir = (Player.swingCount % 2 === 1) ? 1 : -1;
        const arcHalf = Player.arcHalf || 1.25;
        const curOffset = (-arcHalf + progress * arcHalf * 2) * dir;
        for (let step = 8 * S; step >= 0; step--) {
          const trailAng = Player.angle + curOffset - (step * (0.14 / S) * dir);
          const isBlade = (step === 0);
          const col = isBlade ? (Player.parryBoost ? "#ffd700" : "#ffffff") : (step < 3 * S ? "#80deea" : (step < 6 * S ? "#0097a7" : "#263238"));
          for (let r = 2.8; r <= Player.reach; r += 0.85 / S) {
            const sx = Math.round((Player.x + Math.cos(trailAng) * r) * S - startX);
            const sy = Math.round((Player.y + Math.sin(trailAng) * r * 0.65) * S - startY);
            let ch = "·";
            if (isBlade) ch = r > Player.reach - 1.2 ? "*" : (Math.abs(Math.cos(trailAng)) > 0.6 ? "-" : "/");
            else if (step < 3 * S) ch = r > Player.reach - 1.5 ? ")" : "~";
            else if (step < 6 * S) ch = "~";
            this.putChar(sx, sy, ch, col);
          }
        }
      }
    }
    if (Player.ultAnim > 0) {
      const r = (0.35 - Player.ultAnim) * 55;
      for (let a = 0; a < Math.PI * 2; a += 0.12 / S) {
        this.putChar(Math.round((Player.x + Math.cos(a) * r) * S - startX), Math.round((Player.y + Math.sin(a) * r * 0.65) * S - startY), "✦", "#ffd700");
      }
    }

    for (const bl of Combat.bullets) {
      if (bl.fromPlayer) {
        const ang = Math.atan2(bl.vy / 0.65, bl.vx);
        const waveR = 6.5;
        for (let layer = 0; layer < 2; layer++) {
          const r = waveR - layer * 1.1;
          const backX = bl.x - Math.cos(ang) * layer * 1.2;
          const backY = bl.y - Math.sin(ang) * layer * 0.8;
          const col = layer === 0 ? "#fff59d" : "#ff6d00";
          for (let a = -0.95; a <= 0.95; a += 0.14 / S) {
            const curA = ang + a;
            const sx = Math.round((backX + Math.cos(curA) * r - Math.cos(ang) * r) * S - startX);
            const sy = Math.round((backY + Math.sin(curA) * r * 0.65 - Math.sin(ang) * r * 0.65) * S - startY);
            let ch = ")";
            if (layer === 1) ch = "~";
            else if (Math.abs(a) > 0.65) ch = Math.sin(curA) > 0 ? "/" : "\\";
            else if (Math.abs(Math.cos(curA)) < 0.45) ch = "-";
            else ch = Math.cos(curA) >= 0 ? ")" : "(";
            this.putChar(sx, sy, ch, col);
          }
        }
      } else {
        this.putChar(Math.round(bl.x * S - startX), Math.round(bl.y * S - startY), bl.ch, bl.col || "#ff1744");
      }
    }

    for (const pt of Combat.particles) {
      const px = Math.round(pt.x * S - startX);
      const py = Math.round(pt.y * S - startY);
      if (pt.text) {
        const x0 = px - Math.floor(pt.text.length / 2);
        for (let k = 0; k < pt.text.length; k++) this.putChar(x0 + k, py, pt.text[k], pt.col);
      } else {
        this.putChar(px, py, pt.ch, pt.col);
      }
    }
    if (Player.invuln > 0.55) {
      for (let x = 0; x < this.cols; x += 2) { this.putChar(x, 0, "▒", "#ff1744"); this.putChar(x, this.rows - 2, "▒", "#ff1744"); }
      for (let y = 1; y < this.rows - 2; y++) { this.putChar(0, y, "!", "#ff1744"); this.putChar(this.cols - 2, y, "!", "#ff1744"); }
    }
    this.flush();
  },

  drawEnemySprite(sx, sy, e) {
    const flash = e.hurt > 0 ? "#ffffff" : (e.burn > 0 ? "#ff9100" : null);

    if (e.isShopkeeper) {
      this.putMultiSprite(sx, sy, [
        { t: "   .═════.   ", m: { "═": "#ffd700", ".": "#ffab00" } },
        { t: "  (  $ _ $ )  ", m: { "$": "#4af626", "(": "#ffd700", ")": "#ffd700" } },
        { t: " ┌─┤█████├─┐ ", m: { "█": "#7c2d12", "┌": "#ffd700", "┐": "#ffd700", "─": "#ffd700", "┤": "#ffd700", "├": "#ffd700" } },
        { t: " │ ▐█████▌ │ ", m: { "█": "#7c2d12", "▐": "#ffd700", "▌": "#ffd700", "│": "#ffd700" } },
        { t: "  ═════════  ", m: { "═": "#ffab00" } }
      ], "#ffd700", false);
      return;
    }

    if (this.hd === 2 && !e.isDemonNPC) {
      if (e.isBoss) {
        const c1 = flash || "#ff1744", c2 = flash || "#ffd740", c3 = flash || "#ff4081";
        this.putMultiSprite(sx, sy, [
          { t: "     ▲▲       ▲▲     ", m: { "▲": c2 } },
          { t: "    /██\\     /██\\    ", m: { "█": c1, "/": c3, "\\": c3 } },
          { t: "   /████\\═══/████\\   ", m: { "█": c1, "═": c2, "/": c3, "\\": c3 } },
          { t: "  (  (◉)  _  (◉)  )  ", m: { "◉": "#ffffff", "(": c1, ")": c1, "_": c2 } },
          { t: " ◄═╣█████████████╠═► ", m: { "█": c1, "◄": c2, "►": c2, "═": c3, "╣": c2, "╠": c2 } },
          { t: "  ~║█████████████║~  ", m: { "█": "#ffffff", "║": c2, "~": c3 } },
          { t: "   ╚═╬█████████╬═╝   ", m: { "█": c1, "╚": c3, "╝": c3, "═": c3, "╬": c2 } },
          { t: "     \\\\VVVVVVV//     ", m: { "V": c2, "/": c1, "\\": c1 } },
          { t: "      ║║     ║║      ", m: { "║": c3 } }
        ], c1, !!flash);
        return;
      }
      if (e.kind === "bomber") {
        const core = Math.floor(performance.now() * 0.02) % 2 ? "#ff1744" : "#ffffff";
        this.putMultiSprite(sx, sy, [
          { t: "      * ~    ", m: { "*": core, "~": "#ff9100" } },
          { t: "     .─┴─.   ", m: { "┴": "#ffd740", "─": "#90a4ae", ".": "#90a4ae" } },
          { t: "   .▀█████▀. ", m: { "█": "#37474f", "▀": "#607d8b", ".": "#607d8b" } },
          { t: "  ▐█ (◉)(◉) █▌", m: { "◉": core, "(": "#ffffff", ")": "#ffffff", "█": "#263238", "▐": "#607d8b", "▌": "#607d8b" } },
          { t: " ═╣██████████▌", m: { "═": "#ffd740", "╣": "#ffd740", "█": "#263238", "▌": "#607d8b" } },
          { t: "   ▀▄█████▄▀ ", m: { "█": "#37474f", "▀": "#607d8b", "▄": "#607d8b" } },
          { t: "    ▐▌   ▐▌  ", m: { "▐": "#ff9100", "▌": "#ff9100" } },
          { t: "   ▀▀     ▀▀ ", m: { "▀": "#ffd740" } }
        ], flash || "#ff9100", !!flash);
        return;
      }
      if (e.kind === "shooter") {
        this.putMultiSprite(sx, sy, [
          { t: "   _▲───▲_   ", m: { "▲": "#ffd700", "─": "#ff4081", "_": "#ff4081" } },
          { t: "   ( •_• )   ", m: { "•": "#ffffff", "(": "#ff4081", ")": "#ff4081" } },
          { t: "  ┌─┤███├─╦══╗", m: { "█": "#ff5252", "╦": "#cfd8dc", "═": "#ffffff", "╗": "#ff1744", "┌": "#ea80fc", "─": "#ea80fc", "┤": "#ea80fc", "├": "#ea80fc" } },
          { t: " /│ ▐███▌ ╚══╝", m: { "█": "#ff5252", "▐": "#ea80fc", "▌": "#ea80fc", "╚": "#cfd8dc", "═": "#cfd8dc", "╝": "#cfd8dc", "/": "#cfd8dc", "│": "#ea80fc" } },
          { t: "   /│   │\\   ", m: { "/": "#cfd8dc", "\\": "#cfd8dc", "│": "#ea80fc" } },
          { t: "  ─┘     └─  ", m: { "─": "#cfd8dc", "┘": "#cfd8dc", "└": "#cfd8dc" } }
        ], flash || "#ff4081", !!flash);
        return;
      }
      if (e.kind === "assassin") {
        this.putMultiSprite(sx, sy, [
          { t: "     _▲_     ", m: { "▲": "#ea80fc", "_": "#b388ff" } },
          { t: "    /░░░\\    ", m: { "░": "#7c4dff", "/": "#ea80fc", "\\": "#ea80fc" } },
          { t: "   /•   •\\   ", m: { "•": "#ff1744", "/": "#ea80fc", "\\": "#ea80fc" } },
          { t: " ▲~▐█████▌~▲ ", m: { "▲": "#ffffff", "█": "#4a148c", "▐": "#ea80fc", "▌": "#ea80fc", "~": "#b388ff" } },
          { t: " ║ /│   │\\ ║ ", m: { "║": "#cfd8dc", "/": "#ea80fc", "\\": "#ea80fc", "│": "#b388ff" } },
          { t: "  ~┘     └~  ", m: { "~": "#b388ff", "┘": "#ea80fc", "└": "#ea80fc" } }
        ], flash || "#ea80fc", !!flash);
        return;
      }




      if (e.kind === "zorg") {
        this.putMultiSprite(sx, sy, [
          { t: "   ▲▲  .───.  ", m: { "▲": "#ffff8d", ".": "#40c4ff", "─": "#40c4ff" } },
          { t: "   ██ [ o_o ] ", m: { "█": "#40c4ff", "o": "#ff5252", "_": "#ffab40", "[": "#40c4ff", "]": "#40c4ff" } },
          { t: "  ┌─┴─┤█████├─┐", m: { "█": "#ffff8d", "┌": "#40c4ff", "─": "#40c4ff", "┴": "#40c4ff", "┤": "#40c4ff", "├": "#40c4ff", "┐": "#40c4ff" } },
          { t: " /│ B ▐█████▌ ╠═", m: { "B": "#ffab40", "█": "#ffff8d", "▐": "#40c4ff", "▌": "#40c4ff", "╠": "#cfd8dc", "═": "#ff5252", "/": "#40c4ff", "│": "#40c4ff" } },
          { t: "  └───┬─────┬─┘", m: { "└": "#40c4ff", "─": "#40c4ff", "┬": "#40c4ff", "┘": "#40c4ff" } },
          { t: "    ▀▀       ▀▀", m: { "▀": "#ffab40" } }
        ], flash || "#40c4ff", !!flash);
        return;
      }
      if (e.kind === "shield") {
        this.putMultiSprite(sx, sy, [
          { t: "    .───.  ╔╗", m: { ".": "#b388ff", "─": "#b388ff", "╔": "#18ffff", "╗": "#18ffff" } },
          { t: "   ( <o> ) ║║", m: { "o": "#ffd740", "<": "#cfd8dc", ">": "#cfd8dc", "║": "#18ffff", "(": "#b388ff", ")": "#b388ff" } },
          { t: "  ┌─┤███├─┐║║", m: { "█": "#7c4dff", "║": "#18ffff", "┌": "#b388ff", "─": "#b388ff", "┤": "#b388ff", "├": "#b388ff", "┐": "#b388ff" } },
          { t: " /│ ▐███▌ │║║", m: { "█": "#7c4dff", "▐": "#b388ff", "▌": "#b388ff", "║": "#18ffff", "/": "#cfd8dc", "│": "#b388ff" } },
          { t: "   /│   │\\ ╚╝", m: { "╚": "#18ffff", "╝": "#18ffff", "/": "#cfd8dc", "\\": "#cfd8dc", "│": "#b388ff" } },
          { t: "  ─┘     └─  ", m: { "─": "#cfd8dc", "┘": "#cfd8dc", "└": "#cfd8dc" } }
        ], flash || "#b388ff", !!flash);
        return;
      }
      if (e.kind === "slower") {
        this.putMultiSprite(sx, sy, [
          { t: "   *  ▲  *   ", m: { "*": "#ffffff", "▲": "#18ffff" } },
          { t: "  ~ .(◉). ~  ", m: { "◉": "#ffffff", "~": "#40c4ff", "(": "#18ffff", ")": "#18ffff", ".": "#18ffff" } },
          { t: " ◄═(█████)═► ", m: { "█": "#00e5ff", "◄": "#ffffff", "►": "#ffffff", "═": "#40c4ff", "(": "#18ffff", ")": "#18ffff" } },
          { t: "   *  ▼  *   ", m: { "*": "#ffffff", "▼": "#18ffff" } }
        ], flash || "#18ffff", !!flash);
        return;
      }
      if (e.kind === "summoner") {
        this.putMultiSprite(sx, sy, [
          { t: "   ^ /M\\ ^   ", m: { "M": "#ffffff", "^": "#ff4081", "/": "#69f0ae", "\\": "#69f0ae" } },
          { t: "   ( ◈_◈ )   ", m: { "◈": "#ff4081", "(": "#69f0ae", ")": "#69f0ae", "_": "#69f0ae" } },
          { t: "  ┌─┤███├─┐▲ ", m: { "█": "#2e7d32", "▲": "#ffd740", "┌": "#69f0ae", "─": "#69f0ae", "┤": "#69f0ae", "├": "#69f0ae", "┐": "#69f0ae" } },
          { t: " /│ ▐+█+▌ │║ ", m: { "+": "#ff4081", "█": "#2e7d32", "║": "#ffd740", "▐": "#69f0ae", "▌": "#69f0ae", "/": "#69f0ae", "│": "#69f0ae" } },
          { t: "   ~│   │~ ║ ", m: { "║": "#ffd740", "~": "#76ff03", "│": "#69f0ae" } }
        ], flash || "#76ff03", !!flash);
        return;
      }
      if (e.kind === "obelisk") {
        this.putMultiSprite(sx, sy, [
          { t: "     /▲\\     ", m: { "▲": "#4af626", "/": "#69f0ae", "\\": "#69f0ae" } },
          { t: "    │(✦)│    ", m: { "✦": "#ffffff", "(": "#4af626", ")": "#4af626", "│": "#69f0ae" } },
          { t: "    │███│    ", m: { "█": "#1b5e20", "│": "#69f0ae" } },
          { t: "   ╔═╬█╬═╗   ", m: { "█": "#1b5e20", "╔": "#4af626", "╗": "#4af626", "═": "#4af626", "╬": "#ffd740" } },
          { t: "   ╚═════╝   ", m: { "╚": "#4af626", "╝": "#4af626", "═": "#4af626" } }
        ], flash || "#4af626", !!flash);
        return;
      }
      if (e.kind === "mirror") {
        const mc = e.reflecting ? "#ffffff" : "#18ffff";
        const ring = e.reflecting ? "((O))" : " (◈) ";
        this.putMultiSprite(sx, sy, [
          { t: "    ╔═══╗    ", m: { "╔": mc, "╗": mc, "═": mc } },
          { t: `   ║${ring}║   `, m: { "O": "#ffffff", "◈": "#00e5ff", "(": "#ffd740", ")": "#ffd740", "║": mc } },
          { t: "  ┌─┤░░░├─┐  ", m: { "░": "#00bcd4", "┌": mc, "┐": mc, "─": mc, "┤": mc, "├": mc } },
          { t: "   /│   │\\   ", m: { "/": "#cfd8dc", "\\": "#cfd8dc", "│": mc } },
          { t: "  ─┘     └─  ", m: { "─": "#cfd8dc", "┘": "#cfd8dc", "└": "#cfd8dc" } }
        ], flash || mc, !!flash);
        return;
      }
      if (e.kind === "pyro") {
        this.putMultiSprite(sx, sy, [
          { t: "    ~ ▲ ~    ", m: { "~": "#ff9100", "▲": "#ff1744" } },
          { t: "   ( ◉_◉ )   ", m: { "◉": "#ffd740", "(": "#ff5722", ")": "#ff5722" } },
          { t: "  ┌─┤███├─┐* ", m: { "█": "#bf360c", "*": "#ffd740", "┌": "#ff9100", "┐": "#ff9100", "─": "#ff9100", "┤": "#ff9100", "├": "#ff9100" } },
          { t: " /│ ▐███▌ │║ ", m: { "█": "#bf360c", "║": "#ffab40", "▐": "#ff9100", "▌": "#ff9100", "/": "#ff9100", "│": "#ff9100" } },
          { t: "  ─┘     └─  ", m: { "─": "#cfd8dc", "┘": "#cfd8dc", "└": "#cfd8dc" } }
        ], flash || "#ff5722", !!flash);
        return;
      }
      if (e.kind === "hooker") {
        this.putMultiSprite(sx, sy, [
          { t: "   ╔═════╗   ", m: { "╔": "#ff1744", "╗": "#ff1744", "═": "#ff1744" } },
          { t: "  ║ ( ×_× )  ", m: { "×": "#ffffff", "║": "#ff1744", "(": "#b71c1c", ")": "#b71c1c" } },
          { t: " ┌─┤█████├─╦═►", m: { "█": "#7f1d1d", "╦": "#cfd8dc", "═": "#94a3b8", "►": "#ffd740", "┌": "#ff5252", "─": "#ff5252", "┤": "#ff5252", "├": "#ff5252" } },
          { t: " /│ ▐█████▌ │ ", m: { "█": "#7f1d1d", "▐": "#ff5252", "▌": "#ff5252", "/": "#cfd8dc", "│": "#ff5252" } },
          { t: "  ─┘       └─ ", m: { "─": "#cfd8dc", "┘": "#cfd8dc", "└": "#cfd8dc" } }
        ], flash || "#ef4444", !!flash);
        return;
      }


      if (e.isMinion) {
        this.putSprite(sx, sy, ["  .─.  ", " (•_•) ", " /│█│\\ ", "  / \\  "], flash || "#76ff03");
        return;
      }
      const gCol = flash || (e.elite ? "#ffd700" : "#ff5252");
      this.putMultiSprite(sx, sy, [
        { t: "    ╔═══╗    ", m: { "╔": gCol, "═": gCol, "╗": gCol } },
        { t: "   ║[═══]║   ", m: { "═": "#ffd740", "[": gCol, "]": gCol, "║": gCol } },
        { t: "  ┌─┤███├─┐▲ ", m: { "█": "#d50000", "▲": "#ffffff", "┌": gCol, "─": gCol, "┤": gCol, "├": gCol, "┐": gCol } },
        { t: " /│ ▐███▌ ├╬╗", m: { "█": "#d50000", "▐": gCol, "▌": gCol, "╬": "#cfd8dc", "╗": "#ffffff", "/": "#cfd8dc", "│": gCol, "├": gCol } },
        { t: "   /│   │\\ ║ ", m: { "║": "#cfd8dc", "/": "#cfd8dc", "\\": "#cfd8dc", "│": gCol } },
        { t: "  ─┘     └─  ", m: { "─": "#cfd8dc", "┘": "#cfd8dc", "└": "#cfd8dc" } }
      ], gCol, !!flash);
      return;
    }

    if (e.isDemonNPC) {
      this.putMultiSprite(sx, sy, [
        { t: "  \\▲     ▲/  ", m: { "\\": "#ffd54f", "/": "#ffd54f", "▲": "#ff1744" } },
        { t: "   ( ◉_◉ )   ", m: { "◉": "#ff1744", "(": "#ff5252", ")": "#ff5252", "_": "#ff8a80" } },
        { t: " ~/|█████|\\~ ", m: { "~": "#ff1744", "█": "#b71c1c", "/": "#ff5252", "\\": "#ff5252", "|": "#ff5252" } },
        { t: "  ▐███████▌  ", m: { "▐": "#ff5252", "▌": "#ff5252", "█": "#880e4f" } }
      ], "#ff1744", false);
      return;
    }
    if (e.isBoss) {
      this.putSprite(sx, sy, [" _/▲▲▲\\_ ", "( ◉ _ ◉ )", "~(█████)~", "  \\\\V//  "], flash || "#ff1744");
      return;
    }
    const spr1x = {
      bomber:   { s: ["  *  ", " (◉) ", " ▀█▀ "], c: "#ff9100" },
      shooter:  { s: [" (•) ", "/|█═╗", " / \\ "], c: "#ff4081" },
      assassin: { s: [" _▲_ ", "~|█|~", " / \\ "], c: "#ea80fc" },
      zorg:     { s: ["[o_o]", "┤███╠", " ▀ ▀ "], c: "#40c4ff" },
      shield:   { s: [" (o)╗", "/|█|║", " / \\╝"], c: "#b388ff" },
      slower:   { s: [" *▲* ", "◄(♦)►", " *▼* "], c: "#18ffff" },
      summoner: { s: [" /M\\ ", "(◈_◈)", " ~|~ "], c: "#76ff03" },
      obelisk:  { s: [" /▲\\ ", "│(✦)│", "╚═══╝"], c: "#4af626" },
      mirror:   { s: [" ╔═╗ ", e.reflecting ? "║(O)║" : "║(◈)║", " ╚═╝ "], c: e.reflecting ? "#ffffff" : "#18ffff" },
      pyro:     { s: [" ~▲~ ", "(◉_◉)", " /█\\ "], c: "#ff5722" },
      hooker:   { s: ["(×_×)", "/|█╠►", " / \\ "], c: "#ef4444" },
      minion:   { s: [" .─. ", "(•_•)", " / \\ "], c: "#76ff03" }
    };
    const item = spr1x[e.kind] || { s: [" (o) ", "/|#|\\", " / \\ "], c: e.elite ? "#ffd700" : "#ff5252" };
    this.putSprite(sx, sy, item.s, flash || item.c);
  },


  putMultiSprite(cx, cy, lineObjs, defCol, overrideAll = false) {
    const sy0 = cy - Math.floor(lineObjs.length / 2);
    for (let r = 0; r < lineObjs.length; r++) {
      const obj = lineObjs[r];
      const sx0 = cx - Math.floor(obj.t.length / 2);
      for (let c = 0; c < obj.t.length; c++) {
        const ch = obj.t[c];
        if (ch !== " ") {
          const col = overrideAll ? defCol : ((obj.m && obj.m[ch]) || defCol);
          this.putChar(sx0 + c, sy0 + r, ch, col);
        }
      }
    }
  },

  drawBiomeBanner(t) {
    const cx = Math.floor(this.cols / 2), cy = Math.floor(this.rows / 2);
    const b = World.biome || BIOMES[0];
    const col = `rgb(${b.edgeRGB.join(",")})`;
    const subCol = `rgb(${b.torchRGB.join(",")})`;

    // Тематические фоновые частицы для каждого биома
    for (let i = 0; i < 36; i++) {
      const x = (i * 47 + Math.floor(t * (b.fx === "sand" ? 38 : 6))) % this.cols;
      const y = (i * 29 + Math.floor(t * (b.fx === "bubbles" || b.fx === "sparks" || b.fx === "fire" ? -16 : 14) + 1000)) % this.rows;
      const fxMap = { drops: "·", sand: "~", bubbles: "o", crystals: "✦", sparks: "*", snow: "❄", mist: "░", crosses: "†", fire: "^", void: "◈" };
      this.putChar(x, y, fxMap[b.fx] || "·", subCol);
    }

    const title = b.name.toUpperCase().split("").join(" ");
    const w = Math.max(46, title.length + 10);
    this.putSprite(cx, cy, [
      `╔${"═".repeat(w)}╗`,
      `║${b.chapter.padStart(Math.floor((w + b.chapter.length) / 2), " ").padEnd(w, " ")}║`,
      `╟${"─".repeat(w)}╢`,
      `║${title.padStart(Math.floor((w + title.length) / 2), " ").padEnd(w, " ")}║`,
      `╚${"═".repeat(w)}╝`,
      "",
      `« ${b.quote} »`
    ], col);
  },

  drawEnding(t) {
    document.getElementById("left-panel").style.display = "none";
    document.getElementById("minimap-box").style.display = "none";
    document.getElementById("toast").style.display = "none";
    const sky = ["#120724", "#240e45", "#3f1463", "#6b1b6b", "#9e2463", "#cf3c55", "#ed6842", "#f79636", "#ffca4b"];
    const horizon = Math.floor(this.rows * 0.56);
    const sunX = Math.floor(this.cols * 0.66), sunY = horizon - 9;

    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (y < horizon) {
          const c = sky[Math.min(sky.length - 1, Math.floor((y / horizon) * sky.length))];
          const d = Math.hypot((x - sunX) / 1.9, y - sunY);
          if (d < 13) this.buf[y][x] = { ch: d < 9 ? "@" : "░", col: "#fff9c4", bg: c };
          else this.buf[y][x] = { ch: (x * 13 + y * 7) % 97 === 0 ? "·" : " ", col: "#fff", bg: c };
        } else {
          const wave = Math.sin(x * 0.18 + t * 2.4 + y * 0.7) > 0.25;
          const sunGlare = Math.abs(x - sunX) < (y - horizon + 2) * 0.65 && (x + Math.floor(t * 7)) % 3 === 0;
          this.buf[y][x] = { ch: sunGlare ? "=" : (wave ? "~" : "-"), col: sunGlare ? "#ffe082" : "#0288d1", bg: "#061629" };
        }
      }
    }
    const cliffY = horizon + 3, cliffEdge = Math.floor(this.cols * 0.34);
    for (let y = cliffY; y < this.rows; y++) {
      const edge = cliffEdge - Math.floor((y - cliffY) * 0.45);
      for (let x = 0; x < edge; x++) this.buf[y][x] = { ch: "#", col: "#4e342e", bg: "#1c110e" };
    }
    this.putSprite(cliffEdge - 6, cliffY - 2, ["  (◉)  ", " /| |\\ ", " ▐██▌  ", "   └─┐ "], "#4af626");
    this.putSprite(cliffEdge - 13, cliffY - 2, ["  ┼  ", "  │  ", "  ▼  "], "#ffd700");

    if (t > 2.0) {
      this.putSprite(sunX, Math.floor(horizon * 0.28), [
        "★  П У Т Ь   З А В Е Р Ш Ё Н  ★",
        `ПОВЕРЖЕНО ВРАГОВ: ${Player.kills}  |  ДОСТИГНУТ УРОВЕНЬ: ${Player.lvl}`,
        "[ Нажмите R или кликните по экрану для возврата в меню ]"
      ], "#ffffff");
    }
  },

  drawFalling(t) {
    const cx = Math.floor(this.cols / 2), halfW = Math.min(28, Math.floor(this.cols * 0.18));
    for (let y = 0; y < this.rows; y++) {
      const wobble = Math.round(Math.sin((y + t * 48) * 0.14) * 2);
      const leftWall = cx - halfW + wobble, rightWall = cx + halfW + wobble;
      for (let x = 0; x < this.cols; x++) {
        if (x <= leftWall || x >= rightWall) {
          const edge = (x === leftWall || x === rightWall);
          this.buf[y][x] = { ch: edge ? "|" : ((x + y + Math.floor(t * 45)) % 5 === 0 ? "▒" : "#"), col: edge ? "#ff5252" : "#2d1216" };
        } else {
          const streak = ((x * 37 + Math.floor(y + t * 65)) % 43 === 0), fast = ((x * 19 + Math.floor(y + t * 90)) % 71 === 0);
          if (fast) this.buf[y][x] = { ch: "¦", col: "#ffffff" };
          else if (streak) this.buf[y][x] = { ch: "|", col: "#64748b" };
        }
      }
    }
    const py = Math.floor(this.rows * 0.36 + Math.sin(t * 5) * 2), px = cx + Math.round(Math.sin(t * 2.5) * 3);
    const capeWave = Math.floor(t * 16) % 2 === 0;
    this.putMultiSprite(px, py, [
      { t: capeWave ? " \\ | / " : " / | \\ ", m: { "/": "#00a152", "\\": "#00a152", "|": "#4af626" } },
      { t: " ▐██▌  ", m: { "▐": "#00a152", "▌": "#00a152", "█": "#4af626" } },
      { t: " /|†|\\ ", m: { "/": "#cfd8dc", "\\": "#cfd8dc", "|": "#4af626", "†": "#FF0000" } },
      { t: "  (◉)  ", m: { "(": "#00a152", ")": "#00a152", "◉": "#ffd740" } }
    ], "#4af626", false);
  },

  putChar(sx, sy, ch, col) {
    if (sx >= 0 && sx < this.cols && sy >= 0 && sy < this.rows) { this.buf[sy][sx].ch = ch; this.buf[sy][sx].col = col; }
  },
  putSprite(cx, cy, lines, col) {
    const sy0 = cy - Math.floor(lines.length / 2);
    for (let r = 0; r < lines.length; r++) {
      const sx0 = cx - Math.floor(lines[r].length / 2);
      for (let c = 0; c < lines[r].length; c++) if (lines[r][c] !== " ") this.putChar(sx0 + c, sy0 + r, lines[r][c], col);
    }
  },

  flush() {
    this.ctx.fillStyle = "#040508";
    this.ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    const batches = {};
    const shPxX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * this.cw * 1.4 : 0;
    const shPxY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * this.ch * 1.4 : 0;

    for (let y = 0; y < this.rows; y++) {
      const py = y * this.ch + (this.subY || 0) + shPxY;
      for (let x = 0; x < this.cols; x++) {
        const cell = this.buf[y][x], px = x * this.cw + (this.subX || 0) + shPxX;
        if (cell.bg) { this.ctx.fillStyle = cell.bg; this.ctx.fillRect(px, py, this.cw + 0.6, this.ch + 0.6); }
        if (cell.ch !== " ") { if (!batches[cell.col]) batches[cell.col] = []; batches[cell.col].push({ ch: cell.ch, px, py }); }
      }
    }
    for (const col in batches) {
      this.ctx.fillStyle = col;
      const list = batches[col];
      for (let i = 0; i < list.length; i++) this.ctx.fillText(list[i].ch, list[i].px, list[i].py);
    }
    if (this.bloomCtx) {
      const bw = this.bloomCvs.width, bh = this.bloomCvs.height;
      this.bloomCtx.clearRect(0, 0, bw, bh); this.bloomCtx.drawImage(this.cvs, 0, 0, bw, bh);
      this.ctx.save(); this.ctx.globalCompositeOperation = "lighter";
      this.ctx.filter = "blur(6px) brightness(1.25)"; this.ctx.globalAlpha = 0.34;
      this.ctx.drawImage(this.bloomCvs, 0, 0, this.cvs.width, this.cvs.height); this.ctx.restore();
    }
    const S = this.hd;
    if (typeof Combat !== "undefined" && Combat.hitstop > 0) {
      this.ctx.fillStyle = "rgba(150, 200, 255, 0.08)";
      this.ctx.fillRect(0, 0, this.cvs.width, this.cvs.height);
      const hx = ((Combat.hitstopX || Player.x) * S - this.camX * S + this.cols / 2) * this.cw;
      const hy = ((Combat.hitstopY || Player.y) * S - this.camY * S + this.rows / 2) * this.ch;
      const r = this.ch * 2.8 * S, grad = this.ctx.createRadialGradient(hx, hy, 2, hx, hy, r);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.55)"); grad.addColorStop(0.45, "rgba(255, 23, 68, 0.45)"); grad.addColorStop(1, "rgba(255, 23, 68, 0)");
      this.ctx.fillStyle = grad; this.ctx.beginPath(); this.ctx.arc(hx, hy, r, 0, Math.PI * 2); this.ctx.fill();
    }
    this.ctx.save(); this.ctx.globalCompositeOperation = "lighter";
    const cx = this.cvs.width / 2, cy = this.cvs.height / 2;
    const ghosts = [{ mult: -0.35, r: 0.45, a: 0.9 }, { mult: -0.85, r: 1.10, a: 0.65 }, { mult: 0.40, r: 0.35, a: 0.8 }, { mult: 1.15, r: 0.75, a: 0.5 }];
    const drawLensGhosts = (wx, wy, col, baseSize, alpha) => {
      const fx = (wx * S - this.camX * S + this.cols / 2) * this.cw, fy = (wy * S - this.camY * S + this.rows / 2) * this.ch;
      if (fx < -120 || fx > this.cvs.width + 120 || fy < -120 || fy > this.cvs.height + 120) return;
      const dx = cx - fx, dy = cy - fy;
      for (const g of ghosts) {
        const gx = cx + dx * g.mult, gy = cy + dy * g.mult, rad = this.ch * baseSize * g.r * S;
        const grad = this.ctx.createRadialGradient(gx, gy, rad * 0.1, gx, gy, rad);
        grad.addColorStop(0, "rgba(255,255,255,0.35)"); grad.addColorStop(0.55, col); grad.addColorStop(1, "rgba(0,0,0,0)");
        this.ctx.globalAlpha = alpha * g.a; this.ctx.fillStyle = grad; this.ctx.beginPath(); this.ctx.arc(gx, gy, rad, 0, Math.PI * 2); this.ctx.fill();
      }
    };
    if (typeof Player !== "undefined") drawLensGhosts(Player.x, Player.y, "#4af626", 1.1, 0.045);
    if (typeof World !== "undefined" && World.pickups) {
      for (const p of World.pickups) if (Math.hypot(p.x - this.camX, p.y - this.camY) <= 46) drawLensGhosts(p.x, p.y, p.type === "portal" ? "#00e5ff" : "#ffd700", 1.3, 0.06);
    }
    this.ctx.restore();
  }
};
