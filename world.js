const MW = 460, MH = 260;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const BIOMES = [
  {
    name: "Песчаный Храм",
    wall: ["@", "%", "#", "░", ":"], floor: [".", "·", "~", "≈", " "],
    wallRGB: hexToRgb("#b8861b"), edgeRGB: hexToRgb("#ffd54f"),
    floorRGB: hexToRgb("#5c471c"), torchRGB: hexToRgb("#ffab00"),
    boss10: "ПЕСЧАНЫЙ СФИНКС", boss20: "ФАРАОН ЗАТМЕНИЯ"
  },
  {
    name: "Мрачные Пещеры",
    wall: ["@", "#", "%", "*", ":"], floor: [".", "·", ",", "`", " "],
    wallRGB: hexToRgb("#455a64"), edgeRGB: hexToRgb("#80deea"),
    floorRGB: hexToRgb("#263238"), torchRGB: hexToRgb("#ff9100"),
    boss10: "КРИСТАЛЬНЫЙ ВИРМ", boss20: "ВЛАДЫКА БЕЗДНЫ"
  },
  {
    name: "Древние Заросли",
    wall: ["&", "@", "%", "#", "*"], floor: ["w", "v", "Y", ".", " "],
    wallRGB: hexToRgb("#2e7d32"), edgeRGB: hexToRgb("#76ff03"),
    floorRGB: hexToRgb("#1b4332"), torchRGB: hexToRgb("#ffd740"),
    boss10: "ДРЕВО-СТРАЖ ЭНТ", boss20: "СЕРДЦЕ ДЖУНГЛЕЙ"
  },
  {
    name: "Обсидиановый Разлом",
    wall: ["#", "%", "@", "+", ":"], floor: [".", "~", "·", "^", " "],
    wallRGB: hexToRgb("#4a148c"), edgeRGB: hexToRgb("#ff3d00"),
    floorRGB: hexToRgb("#2c1320"), torchRGB: hexToRgb("#ff6e40"),
    boss10: "ЛАВОВЫЙ ГОЛЕМ", boss20: "АРХИДЕМОН ПЕПЛА"
  },
  {
    name: "Лунные Руины",
    wall: ["@", "%", "#", "▒", ":"], floor: [".", "·", "*", "`", " "],
    wallRGB: hexToRgb("#3949ab"), edgeRGB: hexToRgb("#8c9eff"),
    floorRGB: hexToRgb("#1a237e"), torchRGB: hexToRgb("#e040fb"),
    boss10: "ЛУННЫЙ СТРАЖ", boss20: "ПОВЕЛИТЕЛЬ ЗАТМЕНИЯ"
  }
];

const World = {
  floor: 1, biome: BIOMES[0], grid: [], density: [], explored: [], pickups: [], toasts: [],

  addToast(txt, col = "#e2e8f0") {
    this.toasts.unshift({ txt, col, t: 3.6 });
    if (this.toasts.length > 4) this.toasts.pop();
  },

  ptInTri(px, py, x1, y1, x2, y2, x3, y3) {
    const d1 = (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
    const d2 = (px - x3) * (y2 - y3) - (x2 - x3) * (py - y3);
    const d3 = (px - x1) * (y3 - y1) - (x3 - x1) * (py - y1);
    return !(((d1 < 0) || (d2 < 0) || (d3 < 0)) && ((d1 > 0) || (d2 > 0) || (d3 > 0)));
  },

  isWall(x, y) {
    const gx = Math.floor(x), gy = Math.floor(y);
    if (gx < 4 || gx >= MW - 4 || gy < 4 || gy >= MH - 4) return true;
    return this.grid[gy][gx] === 1;
  },

  moveWithSlide(ent, dx, dy, radius = 1.3) {
    const steps = 3, sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (!this.collidesWall(ent.x + sx, ent.y, radius)) ent.x += sx;
      if (!this.collidesWall(ent.x, ent.y + sy, radius)) ent.y += sy;
    }
  },

  collidesWall(x, y, r) {
    return this.isWall(x - r, y) || this.isWall(x + r, y) ||
           this.isWall(x, y - r * 0.65) || this.isWall(x, y + r * 0.65);
  },

  hasLineOfSight(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.ceil(dist * 0.85);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const wx = Math.floor(x0 + (x1 - x0) * t);
      const wy = Math.floor(y0 + (y1 - y0) * t);
      if (wx >= 0 && wx < MW && wy >= 0 && wy < MH && this.grid[wy][wx] === 1) return false;
    }
    return true;
  },

  carveEllipse(cx, cy, rx, ry) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (x > 6 && x < MW - 6 && y > 6 && y < MH - 6) {
          const wobble = Math.sin(x * 0.25) * 0.08 + Math.cos(y * 0.3) * 0.08;
          if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + wobble) this.grid[y][x] = 0;
        }
      }
    }
  },

  revealAround(px, py, rad = 42) {
    const minX = Math.max(0, Math.floor(px - rad));
    const maxX = Math.min(MW - 1, Math.ceil(px + rad));
    const minY = Math.max(0, Math.floor(py - rad * 0.7));
    const maxY = Math.min(MH - 1, Math.ceil(py + rad * 0.7));
    for (let y = minY; y <= maxY; y += 2) {
      for (let x = minX; x <= maxX; x += 2) {
        if (Math.hypot(x - px, (y - py) * 1.48) <= rad) {
          this.explored[y][x] = 1;
          if (y + 1 < MH) this.explored[y + 1][x] = 1;
          if (x + 1 < MW) this.explored[y][x + 1] = 1;
        }
      }
    }
  },


  generateIntroCorridor() {
    this.biome = {
      name: "Врата Бездны",
      wall: ["#", "%", "@", "░", ":"], floor: [".", "·", ",", "`", " "],
      wallRGB: hexToRgb("#3b0d11"), edgeRGB: hexToRgb("#ff1744"),
      floorRGB: hexToRgb("#1f0a0e"), torchRGB: hexToRgb("#ff5252")
    };
    this.grid = Array.from({ length: MH }, () => Array(MW).fill(1));
    this.explored = Array.from({ length: MH }, () => Array(MW).fill(0));
    this.density = Array.from({ length: MH }, (_, y) =>
      Array.from({ length: MW }, (_, x) => (Math.sin(x * 0.17 + y * 0.23) + Math.cos(x * 0.31 - y * 0.19) + 2) / 4)
    );
    this.pickups = [];
    Combat.enemies = []; Combat.bullets = []; Combat.warnings = []; Combat.particles = []; Combat.orbs = [];

    const cx = Math.floor(MW / 2);
    const startY = Math.floor(MH / 2) + 34;
    const endY = startY - 62;

    // Круглая стартовая площадка внизу (как на вашем эскизе)
    this.carveEllipse(cx, startY, 22, 14);
    // Прямой длинный коридор наверх
    for (let y = endY; y <= startY; y++) {
      for (let x = cx - 12; x <= cx + 12; x++) {
        this.grid[y][x] = 0;
      }
    }
    // Верхний алтарный зал, где стоит демон
    this.carveEllipse(cx, endY, 18, 11);

    // Колонны вдоль коридора
    for (let y = endY + 14; y < startY - 12; y += 12) {
      this.grid[y][cx - 8] = 1; this.grid[y][cx - 7] = 1;
      this.grid[y][cx + 7] = 1; this.grid[y][cx + 8] = 1;
    }

    Player.x = cx;
    Player.y = startY + 2;
    Player.hp = 1; // 1 из 110 HP после падения в яму
    Player.angle = -Math.PI / 2;

    // Ставим самого демона как NPC-сущность в конце коридора
    Combat.enemies.push({
      isBoss: false, isDemonNPC: true, kind: "demon_npc",
      x: cx, y: endY - 2, vx: 0, vy: 0, facing: 1,
      hp: 99999, maxHp: 99999, r: 4.5, timer: 0, burn: 0, hurt: 0
    });
  },


  generate() {
    if (this.floor === 21) return;
    this.biome = BIOMES[Math.floor(Math.random() * BIOMES.length)];
    this.grid = Array.from({ length: MH }, () => Array(MW).fill(1));
    this.explored = Array.from({ length: MH }, () => Array(MW).fill(0));
    this.density = Array.from({ length: MH }, (_, y) =>
      Array.from({ length: MW }, (_, x) => (Math.sin(x * 0.17 + y * 0.23) + Math.cos(x * 0.31 - y * 0.19) + 2) / 4)
    );
    this.pickups = [];

    const isBossFloor = (this.floor === 10 || this.floor === 20);
    const cx = Math.floor(MW / 2), cy = Math.floor(MH / 2);
    Player.x = cx; Player.y = cy;

    const rooms = [];
    if (isBossFloor) {
      rooms.push({ x: cx, y: cy, rx: 74, ry: 44 });
    } else {
      const count = 14 + Math.floor(this.floor / 4);
      rooms.push({ x: cx, y: cy, rx: 26, ry: 16 });
      for (let i = 1; i < count; i++) {
        const parentIdx = i < 4 ? i - 1 : Math.floor(Math.random() * i);
        const prev = rooms[parentIdx];
        const ang = Math.random() * Math.PI * 2;
        const dist = 38 + Math.random() * 24;
        const nx = Math.max(42, Math.min(MW - 42, prev.x + Math.cos(ang) * dist));
        const ny = Math.max(28, Math.min(MH - 28, prev.y + Math.sin(ang) * dist));
        rooms.push({ x: nx, y: ny, rx: 20 + Math.random() * 14, ry: 13 + Math.random() * 9 });

        for (let t = 0; t <= 1; t += 0.025) {
          this.carveEllipse(prev.x + (nx - prev.x) * t, prev.y + (ny - prev.y) * t, 9.5, 6.2);
        }
      }
    }

    for (const r of rooms) this.carveEllipse(r.x, r.y, r.rx, r.ry);

    const obsCount = isBossFloor ? 8 : 42 + this.floor * 2;
    for (let i = 0; i < obsCount; i++) {
      const r = rooms[Math.floor(Math.random() * rooms.length)];
      const ox = r.x + (Math.random() - 0.5) * r.rx * 1.25;
      const oy = r.y + (Math.random() - 0.5) * r.ry * 1.25;
      if (Math.hypot(ox - Player.x, oy - Player.y) < 24) continue;

      const shape = i % 3;
      for (let y = Math.floor(oy - 9); y <= Math.ceil(oy + 9); y++) {
        for (let x = Math.floor(ox - 12); x <= Math.ceil(ox + 12); x++) {
          if (x < 6 || x >= MW - 6 || y < 6 || y >= MH - 6) continue;
          if (shape === 0 && Math.hypot((x - ox) / 1.5, y - oy) < 4.5) this.grid[y][x] = 1;
          else if (shape === 1 && this.ptInTri(x, y, ox, oy - 5.5, ox - 7, oy + 4, ox + 7, oy + 4)) this.grid[y][x] = 1;
          else if (shape === 2 && Math.abs(x - ox) < 5 && Math.abs(y - oy) < 3.2) this.grid[y][x] = 1;
        }
      }
    }

    if (!isBossFloor) {
      let farRoom = rooms[rooms.length - 1];
      let maxD = 0;
      for (const r of rooms) {
        const d = Math.hypot(r.x - Player.x, r.y - Player.y);
        if (d > maxD) { maxD = d; farRoom = r; }
      }
      this.carveEllipse(farRoom.x, farRoom.y, 12, 8);
      this.pickups.push({ type: "portal", x: farRoom.x, y: farRoom.y });

      const chestRooms = rooms.filter(r => r !== rooms[0] && r !== farRoom).sort(() => Math.random() - 0.5);
      const chestsCount = Math.random() < 0.22 ? 2 : 1;
      for (let c = 0; c < Math.min(chestsCount, chestRooms.length); c++) {
        const cr = chestRooms[c];
        this.carveEllipse(cr.x, cr.y, 8, 5);
        this.pickups.push({ type: "chest", x: cr.x, y: cr.y });
      }

      if (this.floor >= 4 && Math.random() < 0.25 && chestRooms.length > 2) {
        const ar = chestRooms[2];
        this.carveEllipse(ar.x, ar.y, 8, 5);
        this.pickups.push({ type: "altar", x: ar.x, y: ar.y });
      }

      for (let p = 3; p < Math.min(5, chestRooms.length); p++) {
        const pr = chestRooms[p];
        this.carveEllipse(pr.x, pr.y, 7, 4.5);
        this.pickups.push({ type: "potion", x: pr.x, y: pr.y });
      }
    }

    this.revealAround(Player.x, Player.y, 45);
    Combat.spawnForFloor(rooms, this.floor, this.biome);
    this.addToast(`Этаж ${this.floor}/20 • ${this.biome.name}`, `rgb(${this.biome.edgeRGB.join(",")})`);
  }
};
