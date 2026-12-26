const Render = {
  canvas: document.getElementById("game"),
  ctx: null,
  cols: 230,
  rows: 105,
  cw: 8,
  ch: 11,
  camX: 130,
  camY: 75,
  subX: 0,
  subY: 0,
  buf: [],

  init() {
    this.ctx = this.canvas.getContext("2d", { alpha: false });
    this.resize();
    window.addEventListener("resize", () => this.resize());
  },

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.cw = Math.max(5.5, window.innerWidth / 225);
    this.ch = this.cw * 1.48;
    this.cols = Math.ceil(window.innerWidth / this.cw) + 2;
    this.rows = Math.ceil(window.innerHeight / this.ch) + 2;

    this.ctx.font = `bold ${Math.ceil(this.ch)}px 'Consolas', 'Courier New', monospace`;
    this.ctx.textBaseline = "top";
  },

  draw(dt, finalTimer) {
    this.camX += (Player.x - this.camX) * Math.min(1, dt * 12);
    this.camY += (Player.y - this.camY) * Math.min(1, dt * 12);

    this.buf = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols }, () => ({ ch: " ", col: "#06080d", bg: null }))
    );

    if (GameState.mode === "menu") {
      this.flush();
      return;
    }
    if (GameState.mode === "falling") {
      this.subX = 0; this.subY = 0;
      this.drawFalling(GameState.timer);
      this.flush();
      return;
    }
    if (GameState.mode === "hell_word") {
      this.subX = 0; this.subY = 0;
      this.drawHellWord(GameState.timer);
      this.flush();
      return;
    }


    if (World.floor === 21) {
      this.subX = 0; this.subY = 0;
      this.drawEnding(finalTimer);
      this.flush();
      return;
    }

    const rawStartX = this.camX - this.cols / 2;
    const rawStartY = this.camY - this.rows / 2;
    const startX = Math.floor(rawStartX);
    const startY = Math.floor(rawStartY);
    this.subX = -(rawStartX - startX) * this.cw;
    this.subY = -(rawStartY - startY) * this.ch;

    const b = World.biome;
    const flicker = Math.sin(performance.now() * 0.015) * 1.8;
    const lightRadius = 46 + flicker;

    for (let sy = 0; sy < this.rows; sy++) {
      const wy = startY + sy;
      for (let sx = 0; sx < this.cols; sx++) {
        const wx = startX + sx;
        if (wx < 0 || wx >= MW || wy < 0 || wy >= MH) continue;

        const dist = Math.hypot(wx - Player.x, (wy - Player.y) * 1.48);
        if (dist > lightRadius + 16) continue;

        const isW = World.grid[wy][wx] === 1;
        let light = Math.max(0.06, 1 - dist / lightRadius);

        if (!isW && dist > 6 && !World.hasLineOfSight(Player.x, Player.y, wx, wy)) {
          light *= 0.24;
        }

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
          const mult = edge ? Math.max(0.28, light * 1.25) : Math.max(0.12, light);
          this.buf[sy][sx] = {
            ch: edge ? edgeCh : b.wall[idx],
            col: `rgb(${Math.round(rgb[0] * mult)},${Math.round(rgb[1] * mult)},${Math.round(rgb[2] * mult)})`
          };
        } else {
          const fIdx = Math.min(b.floor.length - 1, Math.floor(dVal * b.floor.length));
          const mult = Math.max(0.14, light * 1.15);
          const torchBoost = Math.max(0, 1 - dist / 18) * 0.45;
          const r = Math.min(255, Math.round((b.floorRGB[0] + b.torchRGB[0] * torchBoost) * mult));
          const g = Math.min(255, Math.round((b.floorRGB[1] + b.torchRGB[1] * torchBoost) * mult));
          const bl = Math.min(255, Math.round((b.floorRGB[2] + b.torchRGB[2] * torchBoost) * mult));
          this.buf[sy][sx] = { ch: b.floor[fIdx], col: `rgb(${r},${g},${bl})` };
        }
      }
    }

    // Предупреждения: круги, линии и веерный сектор дробовика Зорга
    for (const w of Combat.warnings) {
      const blink = Math.floor(w.timer * 20) % 2 === 0 ? "#ff1744" : "#ff8a80";
      if (w.type === "circle") {
        for (let sy = 0; sy < this.rows; sy++) {
          for (let sx = 0; sx < this.cols; sx++) {
            const d = Math.hypot((startX + sx) - w.x, ((startY + sy) - w.y) * 1.48);
            if (d <= w.r) this.buf[sy][sx] = { ch: d > w.r - 1.2 ? "!" : "░", col: blink };
          }
        }
      } else if (w.type === "line") {
        for (let t = 0; t <= 1; t += 0.02) {
          const sx = Math.round(w.x1 + (w.x2 - w.x1) * t - startX);
          const sy = Math.round(w.y1 + (w.y2 - w.y1) * t - startY);
          if (sx >= 0 && sx < this.cols && sy >= 0 && sy < this.rows) this.buf[sy][sx] = { ch: "·", col: blink };
        }
      } else if (w.type === "cone") {
        for (let s = -2; s <= 2; s++) {
          const a = w.ang + s * 0.22;
          for (let r = 3; r <= w.r; r += 1.2) {
            const sx = Math.round(w.x + Math.cos(a) * r - startX);
            const sy = Math.round(w.y + Math.sin(a) * r * 0.65 - startY);
            if (sx >= 0 && sx < this.cols && sy >= 0 && sy < this.rows) this.buf[sy][sx] = { ch: r > w.r - 1.5 ? "!" : "·", col: blink };
          }
        }
      }
    }

    for (const o of Combat.orbs) {
      this.putChar(Math.round(o.x - startX), Math.round(o.y - startY), "✦", "#00e5ff");
    }
    for (const p of World.pickups) {
      const sx = Math.round(p.x - startX), sy = Math.round(p.y - startY);
      if (p.type === "portal") this.putSprite(sx, sy, ["╔══▼══╗", "║ (O) ║", "║  @  ║", "╚══▲══╝"], "#00e5ff");
      else if (p.type === "chest") this.putSprite(sx, sy, ["┌─────┐", "│ [■] │", "└─────┘"], "#ffd700");
      else if (p.type === "altar") this.putSprite(sx, sy, ["  /▲\\  ", " ◄(☠)► ", " ═════ "], "#ff1744");
      else if (p.type === "potion") this.putSprite(sx, sy, ["  ╦  ", " (♥) ", "  ╨  "], "#ff4081");
    }

    // Многоцветная отрисовка всех 8 типов врагов и боссов
    for (const e of Combat.enemies) {
      const sx = Math.round(e.x - startX), sy = Math.round(e.y - startY);
      this.drawEnemySprite(sx, sy, e);
    }





    const px = Math.round(Player.x - startX), py = Math.round(Player.y - startY);
    const hurtFlash = Player.invuln > 0 && Math.floor(Player.invuln * 22) % 2;
    const isSlow = Player.slowTimer > 0;
    const mainCol = hurtFlash ? "#ff1744" : (isSlow ? "#00e5ff" : "#4af626");
    const edgeCol = hurtFlash ? "#ff1744" : (isSlow ? "#0288d1" : "#00a152");
    const legs = Math.sin(Player.walkPhase) > 0 ? " /   \\ " : "  | |  ";

    this.putMultiSprite(px, py, [
      { t: "  (◉)  ", m: { "(": edgeCol, ")": edgeCol, "◉": "#ffd740" } },
      { t: " /|†|\\ ", m: { "/": "#cfd8dc", "\\": "#cfd8dc", "|": mainCol, "†": "FF0000" } },
      { t: " ▐███▌ ", m: { "▐": edgeCol, "▌": edgeCol, "█": mainCol } },
      { t: legs,      m: { "/": "#cfd8dc", "\\": "#cfd8dc", "|": "#cfd8dc" } }
    ], mainCol, hurtFlash);





    const ax = Math.round(Player.x + Math.cos(Player.angle) * 6 - startX);
    const ay = Math.round(Player.y + Math.sin(Player.angle) * 3.8 - startY);
    this.putChar(ax, ay, "+", "#00e5ff");

    if (Player.swingTimer > 0) {
      const progress = 1 - (Player.swingTimer / 0.17);
      const dir = (Player.swingCount % 2 === 1) ? 1 : -1;
      const arcHalf = 1.25;
      const curOffset = (-arcHalf + progress * arcHalf * 2) * dir;

      for (let step = 8; step >= 0; step--) {
        const trailAng = Player.angle + curOffset - (step * 0.14 * dir);
        const isBlade = (step === 0);
        const col = isBlade ? "#ffffff" : (step < 3 ? "#80deea" : (step < 6 ? "#0097a7" : "#263238"));

        for (let r = 2.8; r <= Player.reach; r += 0.85) {
          const sx = Math.round(Player.x + Math.cos(trailAng) * r - startX);
          const sy = Math.round(Player.y + Math.sin(trailAng) * r * 0.65 - startY);
          let ch = "·";
          if (isBlade) ch = r > Player.reach - 1.2 ? "*" : (Math.abs(Math.cos(trailAng)) > 0.6 ? "-" : "/");
          else if (step < 3) ch = r > Player.reach - 1.5 ? ")" : "~";
          else if (step < 6) ch = "~";
          this.putChar(sx, sy, ch, col);
        }
      }
    }

    if (Player.ultAnim > 0) {
      const r = (0.35 - Player.ultAnim) * 55;
      for (let a = 0; a < Math.PI * 2; a += 0.12) {
        const sx = Math.round(Player.x + Math.cos(a) * r - startX);
        const sy = Math.round(Player.y + Math.sin(a) * r * 0.65 - startY);
        this.putChar(sx, sy, "✦", "#ffd700");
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
          for (let a = -0.95; a <= 0.95; a += 0.14) {
            const curA = ang + a;
            const sx = Math.round(backX + Math.cos(curA) * r - Math.cos(ang) * r - startX);
            const sy = Math.round(backY + Math.sin(curA) * r * 0.65 - Math.sin(ang) * r * 0.65 - startY);
            let ch = ")";
            if (layer === 1) ch = "~";
            else if (Math.abs(a) > 0.65) ch = Math.sin(curA) > 0 ? "/" : "\\";
            else if (Math.abs(Math.cos(curA)) < 0.45) ch = "-";
            else ch = Math.cos(curA) >= 0 ? ")" : "(";
            this.putChar(sx, sy, ch, col);
          }
        }
      } else {
        this.putChar(Math.round(bl.x - startX), Math.round(bl.y - startY), bl.ch, bl.col || "#ff1744");
      }
    }

    for (const pt of Combat.particles) {
      this.putChar(Math.round(pt.x - startX), Math.round(pt.y - startY), pt.ch, pt.col);
    }

    this.flush();
  },

  drawEnemySprite(sx, sy, e) {
    const flash = e.hurt > 0 ? "#ffffff" : (e.burn > 0 ? "#ff9100" : null);

    if (e.isDemonNPC) {
      this.putMultiSprite(sx, sy, [
        { t: "  \\▲     ▲/  ", m: { "\\": "#ffd54f", "/": "#ffd54f", "▲": "#ff1744" } },
        { t: "   ( ◉_◉ )   ", m: { "◉": "#ff1744", "(": "#b71c1c", ")": "#b71c1c", "_": "#ff5252" } },
        { t: " ~/|█████|\\~ ", m: { "~": "#ff1744", "█": "#4a0e17", "/": "#d50000", "\\": "#d50000", "|": "#b71c1c" } },
        { t: "  ▐███████▌  ", m: { "▐": "#b71c1c", "▌": "#b71c1c", "█": "#31080e" } }
      ], "#ff1744", false);
      return;
    }



    if (e.isBoss) {
      const c1 = flash || "#ff1744", c2 = flash || "#ffd740", c3 = flash || "#e040fb";
      this.putMultiSprite(sx, sy, [
        { t: "   __/▲▲▲\\__   ", m: { "▲": c2, "_": c3, "/": c3, "\\": c3 } },
        { t: "  /  /   \\  \\  ", m: { "/": c1, "\\": c1 } },
        { t: "◄═══( ◉_◉ )═══►", m: { "◉": "#ffffff", "═": c2, "◄": c1, "►": c1 } },
        { t: "  \\  \\VVV/  /  ", m: { "V": c2, "/": c1, "\\": c1 } },
        { t: "   ¯¯\\███/¯¯   ", m: { "█": c3, "¯": c2 } }
      ], c1);
      return;
    }

    if (e.kind === "zorg") {
      const r = e.facing > 0;
      const lines = r ? [
        { t: " ▲▲[o_o] ", m: { "▲": "#e0f7fa", "o": "#ff1744", "[": "#0288d1", "]": "#0288d1", "_": "#ff9100" } },
        { t: "▲/|B|═══*", m: { "▲": "#e0f7fa", "B": "#ff9100", "═": "#90a4ae", "*": "#ff1744", "/": "#0288d1", "|": "#0288d1" } },
        { t: "  d   b  ", m: { "d": "#ff9100", "b": "#ff9100" } }
      ] : [
        { t: " [o_o]▲▲ ", m: { "▲": "#e0f7fa", "o": "#ff1744", "[": "#0288d1", "]": "#0288d1", "_": "#ff9100" } },
        { t: "*═══|B|\\▲", m: { "▲": "#e0f7fa", "B": "#ff9100", "═": "#90a4ae", "*": "#ff1744", "\\": "#0288d1", "|": "#0288d1" } },
        { t: "  d   b  ", m: { "d": "#ff9100", "b": "#ff9100" } }
      ];
      this.putMultiSprite(sx, sy, lines, flash || "#0288d1", !!flash);
    } else if (e.kind === "slower") {
      this.putMultiSprite(sx, sy, [
        { t: " ~(◉)~ ", m: { "~": "#0288d1", "(": "#00e5ff", ")": "#00e5ff", "◉": "#ffffff" } },
        { t: " ≈(❄)≈ ", m: { "≈": "#0288d1", "❄": "#ffffff", "(": "#00e5ff", ")": "#00e5ff" } }
      ], flash || "#00e5ff", !!flash);
    } else if (e.kind === "bomber") {
      const core = Math.floor(performance.now() * 0.02) % 2 ? "#ff1744" : "#ffffff";
      this.putMultiSprite(sx, sy, [
        { t: "  ( ! )  ", m: { "!": core, "(": "#ffea00", ")": "#ffea00" } },
        { t: " /|☼|\\ ", m: { "☼": "#ff6d00", "/": "#ffea00", "\\": "#ffea00", "|": "#ff9100" } }
      ], flash || "#ffea00", !!flash);
    } else if (e.kind === "shield") {
      const lines = e.facing > 0 ? [
        { t: " <o> ║", m: { "o": "#ffd740", "║": "#00e5ff", "<": "#90a4ae", ">": "#90a4ae" } },
        { t: "/|#|]║", m: { "#": "#64b5f6", "]": "#00e5ff", "║": "#00e5ff", "/": "#90a4ae" } },
        { t: " / \\ ║", m: { "║": "#00e5ff", "/": "#90a4ae", "\\": "#90a4ae" } }
      ] : [
        { t: "║ <o> ", m: { "o": "#ffd740", "║": "#00e5ff", "<": "#90a4ae", ">": "#90a4ae" } },
        { t: "║[|#|\\", m: { "#": "#64b5f6", "[": "#00e5ff", "║": "#00e5ff", "\\": "#90a4ae" } },
        { t: "║ / \\ ", m: { "║": "#00e5ff", "/": "#90a4ae", "\\": "#90a4ae" } }
      ];
      this.putMultiSprite(sx, sy, lines, flash || "#64b5f6", !!flash);
    } else if (e.kind === "assassin") {
      this.putMultiSprite(sx, sy, [
        { t: " /{?}\\ ", m: { "?": "#ff1744", "{": "#d1c4e9", "}": "#d1c4e9", "/": "#7c4dff", "\\": "#7c4dff" } },
        { t: " †|#|† ", m: { "†": "#ff1744", "#": "#7c4dff", "|": "#b388ff" } }
      ], flash || "#b388ff", !!flash);
    } else if (e.kind === "summoner") {
      this.putMultiSprite(sx, sy, [
        { t: " ^/M\\^ ", m: { "M": "#fff9c4", "^": "#e040fb", "/": "#64dd17", "\\": "#64dd17" } },
        { t: " (|✦|) ", m: { "✦": "#e040fb", "(": "#64dd17", ")": "#64dd17", "|": "#76ff03" } }
      ], flash || "#76ff03", !!flash);
    } else if (e.kind === "shooter") {
      this.putMultiSprite(sx, sy, [
        { t: "  {*}  ", m: { "*": "#ff1744", "{": "#ffd700", "}": "#ffd700" } },
        { t: " /|♦|\\ ", m: { "♦": "#ff1744", "/": "#e040fb", "\\": "#e040fb", "|": "#aa00ff" } },
        { t: "  / \\  ", m: { "/": "#aa00ff", "\\": "#aa00ff" } }
      ], flash || "#e040fb", !!flash);
    } else if (e.isMinion) {
      this.putSprite(sx, sy, [" v ", "/|\\"], flash || "#76ff03");
    } else {
      this.putMultiSprite(sx, sy, [
        { t: "  <o>  ", m: { "o": "#ffd740", "<": "#b71c1c", ">": "#b71c1c" } },
        { t: " /|#|\\ ", m: { "#": "#ff5252", "/": "#cfd8dc", "\\": "#cfd8dc", "|": "#d32f2f" } },
        { t: "  / \\  ", m: { "/": "#b71c1c", "\\": "#b71c1c" } }
      ], flash || (e.elite ? "#ffd700" : "#ff5252"), !!flash);
    }
  },
  putMultiSprite(cx, cy, lineObjs, defCol, overrideAll = false) {
    const sy0 = cy - Math.floor(lineObjs.length / 2);
    for (let r = 0; r < lineObjs.length; r++) {
      const str = lineObjs[r].t, map = lineObjs[r].m || {};
      const sx0 = cx - Math.floor(str.length / 2);
      for (let c = 0; c < str.length; c++) {
        const ch = str[c];
        if (ch !== " ") this.putChar(sx0 + c, sy0 + r, ch, overrideAll ? defCol : (map[ch] || defCol));
      }
    }
  },

  drawEnding(t) {
    document.getElementById("left-panel").style.display = "none"; document.getElementById("minimap-box").style.display = "none";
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




    const cliffY = horizon + 3;
    const cliffEdge = Math.floor(this.cols * 0.34);
    for (let y = cliffY; y < this.rows; y++) {
      const edge = cliffEdge - Math.floor((y - cliffY) * 0.45);
      for (let x = 0; x < edge; x++) this.buf[y][x] = { ch: "#", col: "#4e342e", bg: "#1c110e" };
    }

    this.putSprite(cliffEdge - 6, cliffY - 2, ["  (◉)  ", " /| |\\ ", " ▐███▌ ", "   └─┐ "], "#4af626");
    this.putSprite(cliffEdge - 13, cliffY - 2, ["  ┼  ", "  │  ", "  ▼  "], "#ffd700");

    if (t > 2.2) {
      this.putSprite(sunX, Math.floor(horizon * 0.28), [
        "★  П У Т Ь   З А В Е Р Ш Ё Н  ★",
        `ПОВЕРЖЕНО ВРАГОВ: ${Player.kills}  |  ДОСТИГНУТ УРОВЕНЬ: ${Player.lvl}`,
        "[ Нажмите R или кликните по экрану для нового забега ]"
      ], "#ffffff");
    }
  },

  drawFalling(t) {
    const cx = Math.floor(this.cols / 2);
    const halfW = Math.min(28, Math.floor(this.cols * 0.18));

    // Стены шахты и проносящиеся вверх потоки ветра
    for (let y = 0; y < this.rows; y++) {
      const wobble = Math.round(Math.sin((y + t * 48) * 0.14) * 2);
      const leftWall = cx - halfW + wobble;
      const rightWall = cx + halfW + wobble;

      for (let x = 0; x < this.cols; x++) {
        if (x <= leftWall || x >= rightWall) {
          const edge = (x === leftWall || x === rightWall);
          this.buf[y][x] = {
            ch: edge ? "|" : ((x + y + Math.floor(t * 45)) % 5 === 0 ? "▒" : "#"),
            col: edge ? "#ff5252" : "#2d1216"
          };
        } else {
          // Линии скорости ветра летящие снизу вверх
          const streak = ((x * 37 + Math.floor(y + t * 65)) % 43 === 0);
          const fast = ((x * 19 + Math.floor(y + t * 90)) % 71 === 0);
          if (fast) this.buf[y][x] = { ch: "¦", col: "#ffffff" };
          else if (streak) this.buf[y][x] = { ch: "|", col: "#64748b" };
        }
      }
    }

    // Падающий персонаж с развевающимся вверх плащом
    const py = Math.floor(this.rows * 0.36 + Math.sin(t * 5) * 2);
    const px = cx + Math.round(Math.sin(t * 2.5) * 3);
    const capeWave = Math.floor(t * 16) % 2 === 0;
    this.putMultiSprite(px, py, [
      { t: capeWave ? " \\ | / " : " / | \\ ", m: { "/": "#00a152", "\\": "#00a152", "|": "#4af626" } },
      { t: " ▐███▌ ", m: { "▐": "#00a152", "▌": "#00a152", "█": "#4af626" } },
      { t: " /|†|\\ ", m: { "/": "#cfd8dc", "\\": "#cfd8dc", "|": "#4af626", "†": "#FF0000" } },
      { t: "  (◉)  ", m: { "(": "#00a152", ")": "#00a152", "◉": "#ffd740" } }
    ], "#4af626", false);
  },

    drawHellWord(t) {
    const cx = Math.floor(this.cols / 2);
    const cy = Math.floor(this.rows / 2);
    if (t < 1.9) {
      const shakeX = t < 1.3 ? Math.round((Math.random() - 0.5) * 1.4) : 0;
      const shakeY = t < 1.3 ? Math.round((Math.random() - 0.5) * 1.0) : 0;
      // Плавное затухание из ярко-алого в тёмно-бордовый перед стартом 1-го этажа
      let col = "#ff1744";
      if (t > 1.65) col = "#3b050c";
      else if (t > 1.45) col = "#7f0b1b";
      else if (t > 1.25) col = "#c6112b";

      this.putSprite(cx + shakeX, cy + shakeY, [
        "    █████╗       ██████╗     ",
        "   ██╔══██╗     ██╔═══██╗    ",
        "   ███████║     ██║   ██║    ",
        "   ██╔══██║    ██████████╗   ",
        "   ██║  ██║    ██╔═════██║   ",
        "   ╚═╝  ╚═╝    ╚═╝     ╚═╝   "
      ], col);
    }
  },



  putChar(sx, sy, ch, col) {
    if (sx >= 0 && sx < this.cols && sy >= 0 && sy < this.rows) {
      this.buf[sy][sx].ch = ch;
      this.buf[sy][sx].col = col;
    }
  },

  putSprite(cx, cy, lines, col) {
    const sy0 = cy - Math.floor(lines.length / 2);
    for (let r = 0; r < lines.length; r++) {
      const sx0 = cx - Math.floor(lines[r].length / 2);
      for (let c = 0; c < lines[r].length; c++) {
        if (lines[r][c] !== " ") this.putChar(sx0 + c, sy0 + r, lines[r][c], col);
      }
    }
  },

  flush() {
    this.ctx.fillStyle = "#040508";
    this.ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    const batches = {};
    for (let y = 0; y < this.rows; y++) {
      const py = y * this.ch + (this.subY || 0);
      for (let x = 0; x < this.cols; x++) {
        const cell = this.buf[y][x];
        const px = x * this.cw + (this.subX || 0);
        if (cell.bg) {
          this.ctx.fillStyle = cell.bg;
          this.ctx.fillRect(px, py, this.cw + 0.6, this.ch + 0.6);
        }
        if (cell.ch !== " ") {
          if (!batches[cell.col]) batches[cell.col] = [];
          batches[cell.col].push({ ch: cell.ch, px, py });
        }
      }
    }

    for (const col in batches) {
      this.ctx.fillStyle = col;
      const list = batches[col];
      for (let i = 0; i < list.length; i++) {
        this.ctx.fillText(list[i].ch, list[i].px, list[i].py);
      }
    }
  }
};
