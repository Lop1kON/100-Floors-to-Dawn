const MW = 460, MH = 260;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const SaveSystem = {
  META_KEY: "ascii_rogue_meta_v1",
  RUN_KEY:  "ascii_rogue_run_v1",

  getMeta() {
    try {
      const raw = localStorage.getItem(this.META_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { unlocked: ["wanderer"], bestFloor: 0, totalKills: 0, bossesKilled: 0 };
  },

  saveMeta(meta) {
    try { localStorage.setItem(this.META_KEY, JSON.stringify(meta)); } catch (_) {}
  },

  unlockClass(classId) {
    const meta = this.getMeta();
    if (!meta.unlocked.includes(classId)) {
      meta.unlocked.push(classId);
      this.saveMeta(meta);
      return true;
    }
    return false;
  },

  recordFloor(floor) {
    const meta = this.getMeta();
    if (floor > meta.bestFloor) {
      meta.bestFloor = floor;
      this.saveMeta(meta);
    }
  },

  saveRun() {
    if (World.mode !== "normal" || World.floor < 1 || World.floor > World.maxFloors) return;
    try {
      const data = {
        floor: World.floor,
        player: {
          classId: Player.classId, hp: Player.hp, maxHp: Player.maxHp,
          dmg: Player.dmg, reach: Player.reach, lvl: Player.lvl,
          xp: Player.xp, nextXp: Player.nextXp, atkRate: Player.atkRate,
          dashMaxCd: Player.dashMaxCd, ultType: Player.ultType,
          speed: Player.speed, crit: Player.crit, dmgTakenMult: Player.dmgTakenMult,
          fire: Player.fire, wave: Player.wave, vamp: Player.vamp,
          gold: Player.gold, kills: Player.kills, noHitBoss: Player.noHitBoss
        }
      };
      localStorage.setItem(this.RUN_KEY, JSON.stringify(data));
    } catch (_) {}
  },

  loadRun() {
    try {
      const raw = localStorage.getItem(this.RUN_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  },

  clearRun() {
    try { localStorage.removeItem(this.RUN_KEY); } catch (_) {}
  }
};

const BIOMES = [
  {
    name: "Заросшие Пещеры", chapter: "ГЛАВА I",
    quote: "Сырой камень помнит шаги всех, кто пал до тебя.", fx: "drops",
    wall: ["@", "#", "%", "&", ":"], floor: [".", "·", "v", "Y", " "],
    wallRGB: hexToRgb("#455a64"), edgeRGB: hexToRgb("#76ff03"),
    floorRGB: hexToRgb("#1e2923"), torchRGB: hexToRgb("#69f0ae"),
    boss: "ДРЕВНИЙ СТРАЖ ЛОЗ"
  },
  {
    name: "Забытая Пустыня", chapter: "ГЛАВА II",
    quote: "Песок поглощает всё, кроме древней ярости.", fx: "sand",
    wall: ["@", "%", "#", "░", ":"], floor: [".", "·", "~", "≈", " "],
    wallRGB: hexToRgb("#b8861b"), edgeRGB: hexToRgb("#ffd54f"),
    floorRGB: hexToRgb("#5c471c"), torchRGB: hexToRgb("#ffab00"),
    boss: "ФАРАОН ЗАТМЕНИЯ"
  },

  {
    name: "Токсичные Топи", chapter: "ГЛАВА III",
    quote: "Каждый вдох здесь приближает к концу.", fx: "bubbles",
    wall: ["&", "*", "#", "░", ":"], floor: ["~", "o", ".", "·", " "],
    wallRGB: hexToRgb("#2e5926"), edgeRGB: hexToRgb("#aeea00"),
    floorRGB: hexToRgb("#193318"), torchRGB: hexToRgb("#76ff03"),
    boss: "МАТКА ГНИЛИ"
  },
  {
    name: "Кристальные Копи", chapter: "ГЛАВА IV",
    quote: "Осколки отражают не свет, а твои страхи.", fx: "crystals",
    wall: ["♦", "#", "%", "▲", ":"], floor: [".", "✦", "·", "`", " "],
    wallRGB: hexToRgb("#1e3a8a"), edgeRGB: hexToRgb("#18ffff"),
    floorRGB: hexToRgb("#111e42"), torchRGB: hexToRgb("#ea80fc"),
    boss: "КРИСТАЛЬНЫЙ ВИРМ"
  },
  {
    name: "Заброшенная Кузня", chapter: "ГЛАВА V",
    quote: "Механизмы бездны никогда не останавливаются.", fx: "sparks",
    wall: ["╬", "=", "#", "O", ":"], floor: [".", "+", "·", "-", " "],
    wallRGB: hexToRgb("#5d4037"), edgeRGB: hexToRgb("#ff9100"),
    floorRGB: hexToRgb("#2b1d19"), torchRGB: hexToRgb("#ffd740"),
    boss: "МЕХАНИЧЕСКИЙ КОЛОСС"
  },
  {
    name: "Ледяной Склеп", chapter: "ГЛАВА VI",
    quote: "Холод сковывает плоть, но не волю.", fx: "snow",
    wall: ["▓", "▒", "#", "*", ":"], floor: [".", "❄", "-", "·", " "],
    wallRGB: hexToRgb("#376996"), edgeRGB: hexToRgb("#e0f7fa"),
    floorRGB: hexToRgb("#162c40"), torchRGB: hexToRgb("#80deea"),
    boss: "КОРОЛЬ ВЕЧНОЙ МЕРЗЛОТЫ"
  },
  {
    name: "Лунный Некрополь", chapter: "ГЛАВА VII",
    quote: "Мёртвые не спят под светом чужой луны.", fx: "mist",
    wall: ["║", "╔", "╗", "†", ":"], floor: [".", "·", "*", "`", " "],
    wallRGB: hexToRgb("#311b92"), edgeRGB: hexToRgb("#b388ff"),
    floorRGB: hexToRgb("#170d45"), torchRGB: hexToRgb("#8c9eff"),
    boss: "ЖНЕЦ ПОЛНОЛУНИЯ"
  },
  {
    name: "Алая Цитадель", chapter: "ГЛАВА VIII",
    quote: "Здесь вера выкована из железа и крови.", fx: "crosses",
    wall: ["█", "▓", "†", "#", ":"], floor: [".", "·", "+", ",", " "],
    wallRGB: hexToRgb("#6a040f"), edgeRGB: hexToRgb("#ff5252"),
    floorRGB: hexToRgb("#2b0509"), torchRGB: hexToRgb("#ff1744"),
    boss: "ВЕРХОВНЫЙ КАРДИНАЛ КРОВИ"
  },
  {
    name: "Обсидиановое Пекло", chapter: "ГЛАВА IX",
    quote: "Самое сердце бездны пылает перед рассветом.", fx: "fire",
    wall: ["#", "%", "@", "+", ":"], floor: [".", "~", "·", "^", " "],
    wallRGB: hexToRgb("#3b1236"), edgeRGB: hexToRgb("#ff3d00"),
    floorRGB: hexToRgb("#240d14"), torchRGB: hexToRgb("#ff6e40"),
    boss: "АРХИДЕМОН ПЕПЛА"
  },
  {
    name: "Престол Пустоты", chapter: "ФИНАЛ",
    quote: "Последний шаг отделяет тьму от первого луча солнца.", fx: "void",
    wall: ["▓", "◈", "✦", ":", " "], floor: [".", "·", " ", " ", " "],
    wallRGB: hexToRgb("#181824"), edgeRGB: hexToRgb("#e0e7ff"),
    floorRGB: hexToRgb("#090910"), torchRGB: hexToRgb("#c084fc"),
    boss: "ВЛАДЫКА БЕЗДНЫ"
  }
];

const World = {
  floor: 1, maxFloors: 100, mode: "normal",
  biomeIndex: 0, biome: BIOMES[0],
  isShopFloor: false, isBossFloor: false,
  grid: [], density: [], explored: [], pickups: [], toasts: [],

  addToast(txt, col = "#e2e8f0") {
    this.toasts.unshift({ txt, col, t: 3.6 });
    if (this.toasts.length > 4) this.toasts.pop();
  },

  getBiomeIndexForFloor(floor) {
    if (this.mode === "fast") return Math.min(9, Math.max(0, Math.floor((floor - 1) / 2)));
    return Math.min(9, Math.max(0, Math.floor((floor - 1) / 10)));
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
    this.biomeIndex = 9;
    this.isShopFloor = false;
    this.isBossFloor = false;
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
    Combat.enemies = []; Combat.bullets = []; Combat.warnings = []; Combat.particles = []; Combat.orbs = []; Combat.coins = [];

    const cx = Math.floor(MW / 2);
    const startY = Math.floor(MH / 2) + 34;
    const endY = startY - 62;

    this.carveEllipse(cx, startY, 22, 14);
    for (let y = endY; y <= startY; y++) {
      for (let x = cx - 12; x <= cx + 12; x++) this.grid[y][x] = 0;
    }
    this.carveEllipse(cx, endY, 18, 11);

    for (let y = endY + 14; y < startY - 12; y += 12) {
      this.grid[y][cx - 8] = 1; this.grid[y][cx - 7] = 1;
      this.grid[y][cx + 7] = 1; this.grid[y][cx + 8] = 1;
    }

    Player.x = cx; Player.y = startY + 2;
    if (Player.classId !== "ascetic") Player.hp = 1;
    Player.angle = -Math.PI / 2;

    Combat.enemies.push({
      isBoss: false, isDemonNPC: true, kind: "demon_npc",
      x: cx, y: endY - 2, vx: 0, vy: 0, facing: 1,
      hp: 99999, maxHp: 99999, r: 4.5, timer: 0, burn: 0, hurt: 0
    });
  },

  generateShopFloor() {
    this.isShopFloor = true;
    this.isBossFloor = false;
    this.biomeIndex = this.getBiomeIndexForFloor(this.floor);
    this.biome = {
      name: "Лавка Торговца",
      wall: ["#", "%", "@", "░", ":"], floor: [".", "·", ",", "`", " "],
      wallRGB: hexToRgb("#3e2723"), edgeRGB: hexToRgb("#ffd54f"),
      floorRGB: hexToRgb("#211510"), torchRGB: hexToRgb("#ffab00")
    };
    this.grid = Array.from({ length: MH }, () => Array(MW).fill(1));
    this.explored = Array.from({ length: MH }, () => Array(MW).fill(0));
    this.density = Array.from({ length: MH }, (_, y) =>
      Array.from({ length: MW }, (_, x) => (Math.sin(x * 0.17 + y * 0.23) + Math.cos(x * 0.31 - y * 0.19) + 2) / 4)
    );
    this.pickups = [];
    Combat.enemies = []; Combat.bullets = []; Combat.warnings = []; Combat.particles = []; Combat.orbs = []; Combat.coins = [];

    const cx = Math.floor(MW / 2), cy = Math.floor(MH / 2);
    this.carveEllipse(cx, cy, 42, 24);
    Player.x = cx; Player.y = cy + 12; Player.angle = -Math.PI / 2;

    Combat.enemies.push({
      isBoss: false, isDemonNPC: true, isShopkeeper: true, kind: "shop_npc",
      x: cx, y: cy - 12, vx: 0, vy: 0, facing: 1,
      hp: 99999, maxHp: 99999, r: 4.0, timer: 0, burn: 0, hurt: 0
    });

    const mult = 1 + Math.floor(this.floor / 10) * 0.65;
    const isVamp = (Player.classId === "vampire");
    this.pickups.push(
      { type: "shop_heal", x: cx - 21, y: cy - 1, cost: Math.round(35 * mult), label: isVamp ? "+25 МАКС HP" : "ЛЕЧЕНИЕ 50%" },
      { type: "shop_dmg",  x: cx - 7,  y: cy - 3, cost: Math.round(60 * mult), label: "+3 К УРОНУ" },
      { type: "shop_perk", x: cx + 7,  y: cy - 3, cost: Math.round(75 * mult), label: "ВЫБОР ПЕРКА" },
      { type: "shop_ult",  x: cx + 21, y: cy - 1, cost: Math.round(110 * mult), label: "НОВАЯ УЛЬТА" },
      { type: "portal",    x: cx,       y: cy - 18 }
    );

    this.revealAround(Player.x, Player.y, 55);
    SaveSystem.recordFloor(this.floor);
    SaveSystem.saveRun();
    this.addToast(`Этаж ${this.floor}/${this.maxFloors} • Лавка Торговца (Подойдите к товару)`, "#ffd700");
  },

  generate() {
    if (this.floor > this.maxFloors) return;
    const isShop = this.mode === "fast" ? [3, 8, 13, 18].includes(this.floor) : (this.floor % 10 === 5);
    if (isShop) { this.generateShopFloor(); return; }

    this.isShopFloor = false;
    this.biomeIndex = this.getBiomeIndexForFloor(this.floor);
    this.biome = BIOMES[this.biomeIndex];
    this.grid = Array.from({ length: MH }, () => Array(MW).fill(1));
    this.explored = Array.from({ length: MH }, () => Array(MW).fill(0));
    this.density = Array.from({ length: MH }, (_, y) =>
      Array.from({ length: MW }, (_, x) => (Math.sin(x * 0.17 + y * 0.23) + Math.cos(x * 0.31 - y * 0.19) + 2) / 4)
    );
    this.pickups = [];

    const isBoss = this.mode === "fast" ? (this.floor % 5 === 0) : (this.floor % 10 === 0);
    this.isBossFloor = isBoss;

    const cx = Math.floor(MW / 2), cy = Math.floor(MH / 2);
    Player.x = cx; Player.y = cy;

    const rooms = [], tunnels = [];
    if (isBoss) {
      rooms.push({ x: cx, y: cy, rx: 74, ry: 44 });
    } else {
      const count = 14 + Math.min(12, Math.floor(this.floor / 6));
      rooms.push({ x: cx, y: cy, rx: 26, ry: 16 });
      for (let i = 1; i < count; i++) {
        const prev = rooms[i < 4 ? i - 1 : Math.floor(Math.random() * i)];
        const ang = Math.random() * Math.PI * 2, dist = 38 + Math.random() * 24;
        const nx = Math.max(42, Math.min(MW - 42, prev.x + Math.cos(ang) * dist));
        const ny = Math.max(28, Math.min(MH - 28, prev.y + Math.sin(ang) * dist));
        rooms.push({ x: nx, y: ny, rx: 20 + Math.random() * 14, ry: 13 + Math.random() * 9 });
        tunnels.push({ x1: prev.x, y1: prev.y, x2: nx, y2: ny });
        for (let t = 0; t <= 1; t += 0.025) this.carveEllipse(prev.x + (nx - prev.x) * t, prev.y + (ny - prev.y) * t, 10.5, 7.0);
      }
    }

    for (const r of rooms) this.carveEllipse(r.x, r.y, r.rx, r.ry);
    const obsCount = isBoss ? 6 : 26 + Math.min(20, Math.floor(this.floor * 0.4));
    for (let i = 0; i < obsCount; i++) {
      const r = rooms[Math.floor(Math.random() * rooms.length)];
      const ox = r.x + (Math.random() - 0.5) * r.rx * 0.85, oy = r.y + (Math.random() - 0.5) * r.ry * 0.85;
      if (Math.hypot(ox - Player.x, oy - Player.y) < 34) continue;
      const shape = i % 3;
      for (let y = Math.floor(oy - 5); y <= Math.ceil(oy + 5); y++) {
        for (let x = Math.floor(ox - 7); x <= Math.ceil(ox + 7); x++) {
          if (x < 8 || x >= MW - 8 || y < 8 || y >= MH - 8) continue;
          if (shape === 0 && Math.hypot((x - ox) / 1.5, y - oy) < 3.0) this.grid[y][x] = 1;
          else if (shape === 1 && this.ptInTri(x, y, ox, oy - 3.8, ox - 4.5, oy + 2.8, ox + 4.5, oy + 2.8)) this.grid[y][x] = 1;
          else if (shape === 2 && Math.abs(x - ox) < 3.2 && Math.abs(y - oy) < 2.0) this.grid[y][x] = 1;
        }
      }
    }
    for (const tn of tunnels) for (let t = 0; t <= 1; t += 0.025) this.carveEllipse(tn.x1 + (tn.x2 - tn.x1) * t, tn.y1 + (tn.y2 - tn.y1) * t, 6.2, 4.2);
    this.carveEllipse(Player.x, Player.y, 16, 11);

    if (!isBoss) {
      let farRoom = rooms[rooms.length - 1], maxD = 0;
      for (const r of rooms) { const d = Math.hypot(r.x - Player.x, r.y - Player.y); if (d > maxD) { maxD = d; farRoom = r; } }
      this.carveEllipse(farRoom.x, farRoom.y, 12, 8);
      this.pickups.push({ type: "portal", x: farRoom.x, y: farRoom.y });

      const chestRooms = rooms.filter(r => r !== rooms[0] && r !== farRoom).sort(() => Math.random() - 0.5);
      for (let c = 0; c < Math.min(Math.random() < 0.25 ? 2 : 1, chestRooms.length); c++) {
        this.carveEllipse(chestRooms[c].x, chestRooms[c].y, 8, 5);
        this.pickups.push({ type: "chest", x: chestRooms[c].x, y: chestRooms[c].y });
      }
      if (this.floor >= 4 && Math.random() < 0.28 && chestRooms.length > 2) {
        this.carveEllipse(chestRooms[2].x, chestRooms[2].y, 8, 5);
        this.pickups.push({ type: "altar", x: chestRooms[2].x, y: chestRooms[2].y });
      }
      for (let p = 3; p < Math.min(5, chestRooms.length); p++) {
        this.carveEllipse(chestRooms[p].x, chestRooms[p].y, 7, 4.5);
        this.pickups.push({ type: "potion", x: chestRooms[p].x, y: chestRooms[p].y });
      }
    }

    this.revealAround(Player.x, Player.y, 45);
    Combat.spawnForFloor(rooms, this.floor, this.biome, this.biomeIndex);
    SaveSystem.recordFloor(this.floor);
    SaveSystem.saveRun();
    this.addToast(`Этаж ${this.floor}/${this.maxFloors} • ${this.biome.name}`, `rgb(${this.biome.edgeRGB.join(",")})`);
  }
};
