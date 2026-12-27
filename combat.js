const CLASSES = [
  {
    id: "wanderer", name: "СТРАННИК", unlockText: "Открыт сразу",
    desc: "Сбалансированный мечник. Хорошая дальность и надёжный рывок.",
    col: "#4af626", edge: "#00a152",
    sprite: [
      "    .───.    ",
      "   (  ◉  )   ",
      "  /││ † ││\\  ",
      " / │▐██▌│ \\  ",
      "   /     \\   ",
      "  ─┘     └─  "
    ]
  },
  {
    id: "tank", name: "БАСТИОН", unlockText: "Пройдите 20-й этаж",
    desc: "180 HP и -30% входящего урона. Широкий размах, но медленный бег.",
    col: "#38bdf8", edge: "#0284c7",
    sprite: [
      "   ╔═════╗   ",
      "  ║ ( ◉ ) ║  ",
      " ╔╬═┤███├─╬╗ ",
      " ║║ ▐███▌ ║║ ",
      " ╚╝ /   \\ ╚╝ ",
      "   ─┘   └─   "
    ]
  },
  {
    id: "lancer", name: "КОПЕЙЩИК", unlockText: "Пройдите 50-й этаж",
    desc: "Длинный выпад. Урон растёт до x2.5 от скорости бега и рывка.",
    col: "#fbbf24", edge: "#d97706",
    sprite: [
      "    .───.  ▲ ",
      "   (  ◉  ) ║ ",
      "  /││ ◇ ││─╬─",
      "   │▐██▌│  ║ ",
      "   /     \\ ║ ",
      "  ─┘     └─╨ "
    ]
  },
  {
    id: "shadow", name: "ТЕНЬ", unlockText: "Пройдите 70-й этаж",
    desc: "70 HP, +35% скорость, быстрые удары, частый рывок и +20% крит.",
    col: "#c084fc", edge: "#7e22ce",
    sprite: [
      "     _▲_     ",
      "    /░░░\\    ",
      "   (  ◉  )   ",
      "  ~▐█████▌~  ",
      "   /│   │\\   ",
      "  ~┘     └~  "
    ]
  },
  {
    id: "vampire", name: "ВАМПИР", unlockText: "Пройдите 100 этажей",
    desc: "Лечится за убийства, но рывок и ульта тратят HP. Зелья не лечат.",
    col: "#f43f5e", edge: "#be123c",
    sprite: [
      "   \\▲   ▲/   ",
      "   (  ◉  )   ",
      " ~/│▐███▌│\\~ ",
      "  ~ ▐███▌ ~  ",
      "   /     \\   ",
      "  ─┘     └─  "
    ]
  },
  {
    id: "ascetic", name: "АСКЕТ", unlockText: "100 эт. Вампиром или Босс без урона",
    desc: "1 HP. Рывок сквозь удар даёт ПАРИРОВАНИЕ: замедление и x3 урон.",
    col: "#f8fafc", edge: "#94a3b8",
    sprite: [
      "    .───.    ",
      "   (  ─  )   ",
      "   /│   │\\   ",
      "  / │ ┼ │ \\  ",
      "    /   \\    ",
      "   ─┘   └─   "
    ]
  }
];

const PERKS = [
  { id: "reach", rarity: "rare", tag: "РЕДКОЕ", name: "Длинный клинок", desc: "+2.2 к дальности меча (макс. 20), но -6% скорости." },
  { id: "speed", rarity: "rare", tag: "РЕДКОЕ", name: "Вихрь стали", desc: "+9% к скорости атак мечом." },
  { id: "dmg",   rarity: "common", tag: "ОБЫЧНОЕ", name: "Заточка лезвия", desc: "+3 к базовому урону меча." },
  { id: "hp",    rarity: "common", tag: "ОБЫЧНОЕ", name: "Закалка тела", desc: "+22 к макс. HP и лечение +30 HP." },
  { id: "swift", rarity: "rare", tag: "РЕДКОЕ", name: "Шаг тени", desc: "+20% к скорости бега и рывок быстрее." },
  { id: "wave",  rarity: "legendary", tag: "ЛЕГЕНДАРНОЕ", name: "Серп дракона", desc: "Каждый 2-й удар пускает широкий серп." },
  { id: "fire",  rarity: "rare", tag: "РЕДКОЕ", name: "Пламя дракона", desc: "Удары поджигают врагов (урон каждую сек)." },
  { id: "vamp",  rarity: "legendary", tag: "ЛЕГЕНДАРНОЕ", name: "Жажда крови", desc: "Убийство врага лечит +4 HP." },
  { id: "crit",  rarity: "rare", tag: "РЕДКОЕ", name: "Смертельный выпад", desc: "25% шанс нанести двойной крит-урон." },
  { id: "greed", rarity: "rare", tag: "РЕДКОЕ", name: "Алчность бездны", desc: "С врагов падает на 50% больше золота." },
  { id: "ult_nova",   rarity: "legendary", tag: "УЛЬТА [ПКМ]", name: "Кольцо клинков", desc: "Ульта: круговой вихрь по всем вокруг." },
  { id: "ult_meteor", rarity: "legendary", tag: "УЛЬТА [ПКМ]", name: "Гнев небес", desc: "Ульта: 5 взрывов по курсу прицела." },
  { id: "ult_dash",   rarity: "legendary", tag: "УЛЬТА [ПКМ]", name: "Теневой прорыв", desc: "Ульта: рывок сквозь врагов с пронзанием." }
];

const CURSED_PERKS = [
  { id: "berserk", rarity: "cursed", tag: "ПРОКЛЯТИЕ АЛТАРЯ", name: "Кровь Берсерка", desc: "+14 к урону и +20% скорости, но -30% макс. HP." },
  { id: "glass",   rarity: "cursed", tag: "ПРОКЛЯТИЕ АЛТАРЯ", name: "Хрустальный меч", desc: "+18 к урону меча, но вы получаете на 35% больше урона." },
  { id: "heavy",   rarity: "cursed", tag: "ПРОКЛЯТИЕ АЛТАРЯ", name: "Молот титана", desc: "+16 к урону и +35% к дальности, но удары медленнее." }
];

const Player = {
  classId: "wanderer",
  x: 130, y: 75, vx: 0, vy: 0, angle: 0,
  hp: 100, maxHp: 100, dmg: 10, reach: 9.5, arcHalf: 1.3,
  lvl: 1, xp: 0, nextXp: 45, gold: 0, goldMult: 1.0,
  atkCd: 0, atkRate: 0.44, swingTimer: 0, swingCount: 0,
  dashCd: 0, dashMaxCd: 1.35, dashTime: 0, dashX: 1, dashY: 0, invuln: 0,
  parryBoost: false, parryWindow: 0,
  ultCd: 0, ultMaxCd: 6.0, ultType: null, ultAnim: 0,
  speed: 32, crit: 0.05, dmgTakenMult: 1.0, slowTimer: 0,
  fire: false, wave: false, vamp: false, kills: 0, walkPhase: 0, noHitBoss: true,
  runTime: 0, maxHit: 0, killedBy: "Бездна",

  reset(classId = "wanderer") {
    Object.assign(this, {
      classId, x: 130, y: 75, vx: 0, vy: 0, angle: 0,
      hp: 100, maxHp: 100, dmg: 10, reach: 9.5, arcHalf: 1.3,
      lvl: 1, xp: 0, nextXp: 45, gold: 0, goldMult: 1.0,
      atkCd: 0, atkRate: 0.44, swingTimer: 0, swingCount: 0,
      dashCd: 0, dashMaxCd: 1.35, dashTime: 0, dashX: 1, dashY: 0, invuln: 0,
      parryBoost: false, parryWindow: 0,
      ultCd: 0, ultMaxCd: 6.0, ultType: null, ultAnim: 0,
      speed: 32, crit: 0.05, dmgTakenMult: 1.0, slowTimer: 0,
  fire: false, wave: false, vamp: false, kills: 0, walkPhase: 0, noHitBoss: true,
  runTime: 0, maxHit: 0, killedBy: "Бездна",
    });

    if (classId === "tank") {
      this.hp = 180; this.maxHp = 180; this.dmg = 12; this.reach = 11.0;
      this.arcHalf = 1.65; this.speed = 24; this.atkRate = 0.54;
      this.dashMaxCd = 1.85; this.dmgTakenMult = 0.70;
    } else if (classId === "lancer") {
      this.hp = 95; this.maxHp = 95; this.dmg = 8; this.reach = 13.5;
      this.arcHalf = 0.65; this.speed = 35; this.atkRate = 0.42;
    } else if (classId === "shadow") {
      this.hp = 70; this.maxHp = 70; this.dmg = 9; this.reach = 8.5;
      this.speed = 43; this.atkRate = 0.31; this.dashMaxCd = 0.85; this.crit = 0.25;
    } else if (classId === "vampire") {
      this.hp = 120; this.maxHp = 120; this.dmg = 12; this.vamp = true;
      this.dashMaxCd = 0.75; this.ultMaxCd = 3.0;
    } else if (classId === "ascetic") {
      this.hp = 1; this.maxHp = 1; this.dmg = 14; this.speed = 38;
      this.atkRate = 0.36; this.dashMaxCd = 0.95; this.crit = 0.15;
    }
  },

  gainXp(val) {
    const mult = (typeof World !== "undefined" && World.mode === "fast") ? 1.65 : 1.0;
    this.xp += Math.round(val * mult);
    while (this.xp >= this.nextXp) {
      this.xp -= this.nextXp;
      this.lvl++;
      this.nextXp = Math.round(this.nextXp * 1.48 + 15);
      Sound.sfxPerk();
      Combat.openModal("lvl");
    }
  }
};

const Combat = {
  enemies: [], bullets: [], warnings: [], particles: [], orbs: [], coins: [], waves: [], flares: [],
  hitstop: 0, hitstopX: 0, hitstopY: 0,
  paused: false, gameOver: false,

  spawnForFloor(rooms, floor, biome, biomeIdx = 0) {
    this.enemies = []; this.bullets = []; this.warnings = []; this.particles = [];
    this.orbs = []; this.coins = []; this.waves = []; this.hitstop = 0;

    if (World.isBossFloor) {
      Player.noHitBoss = true;
      const isFinalBoss = (floor >= World.maxFloors);
      const hpBase = isFinalBoss ? 14000 : (1800 + floor * 115);
      this.enemies.push({
        isBoss: true, isFinalBoss, biomeIdx,
        name: biome.boss,
        x: Player.x + 38, y: Player.y, vx: 0, vy: 0, facing: -1,
        hp: hpBase, maxHp: hpBase,
        r: isFinalBoss ? 6.5 : 5.2, timer: 1.4, phase: 1, spiralAng: 0, burn: 0, hurt: 0
      });
      World.addToast(`⚠ БОСС ЭТАЖА ${floor}: ${biome.boss}!`, "#ff1744");
      return;
    }

    const count = 14 + Math.min(20, Math.floor(floor * 0.45));
    const biomePools = [
      ["grunt", "slower", "shooter"],                 // 0: 1-10 Пещеры
      ["grunt", "bomber", "summoner"],                // 1: 11-20 Пустыня
      ["slower", "bomber", "obelisk"],                // 2: 21-30 Топи (+Обелиск)
      ["shield", "mirror", "zorg"],                   // 3: 31-40 Кристальные копи (+Зеркальный страж)
      ["bomber", "pyro", "shield"],                   // 4: 41-50 Кузня (+Пиромант)
      ["slower", "assassin", "shooter"],              // 5: 51-60 Ледяной склеп
      ["assassin", "summoner", "obelisk"],            // 6: 61-70 Лунный некрополь
      ["hooker", "assassin", "zorg"],                 // 7: 71-80 Алая цитадель (+Палач)
      ["pyro", "hooker", "bomber", "zorg"],           // 8: 81-90 Обсидиановое пекло
      ["mirror", "hooker", "obelisk", "assassin"]     // 9: 91-100 Престол пустоты
    ];
    const pool = biomePools[biomeIdx] || ["grunt", "shooter", "zorg"];

    for (let i = 0; i < count; i++) {
      const r = rooms[1 + Math.floor(Math.random() * (rooms.length - 1))];
      const ex = r.x + (Math.random() - 0.5) * r.rx * 1.3;
      const ey = r.y + (Math.random() - 0.5) * r.ry * 1.3;
      if (World.collidesWall(ex, ey, 2.0) || Math.hypot(ex - Player.x, ey - Player.y) < 22) continue;
      this.spawnEnemy(pool[Math.floor(Math.random() * pool.length)], ex, ey, floor, false, biomeIdx);
    }
  },

  spawnEnemy(kind, x, y, floor, isMinion = false, biomeIdx = 0) {
    const elite = !isMinion && floor >= 4 && Math.random() < Math.min(0.38, 0.14 + floor * 0.003);
    const scale = 1 + floor * 0.18 + Math.pow(Math.max(0, floor - 20), 1.15) * 0.05;
    const hpMap = {
      grunt: 26, shooter: 22, zorg: 36, slower: 18,
      bomber: 24, shield: 44, assassin: 28, summoner: 32, minion: 14,
      obelisk: 55, mirror: 42, pyro: 28, hooker: 48
    };
    const hp = Math.round((hpMap[kind] || 25) * scale * (elite ? 1.65 : 1));
    this.enemies.push({
      isBoss: false, elite, isMinion, kind, biomeIdx, x, y, vx: 0, vy: 0, facing: -1,
      hp, maxHp: hp, r: kind === "zorg" || kind === "shield" ? 2.3 : (isMinion ? 1.3 : 1.9),
      timer: 0.7 + Math.random() * 1.3, state: "idle", burn: 0, hurt: 0,
      avoidDir: Math.random() < 0.5 ? 1 : -1, avoidTimer: 0
    });
  },

  addWarning(type, data, delay, onTrigger) {
    this.warnings.push({ type, ...data, timer: delay, maxTimer: delay, onTrigger });
  },

  getCalculatedDamage() {
    let base = Player.dmg;
    if (Player.classId === "lancer") {
      const spd = Math.hypot(Player.vx, Player.vy);
      const bonus = Math.min(1.5, spd / 34);
      base = Math.round(base * (0.65 + bonus));
    }
    if (Player.parryBoost) base = Math.round(base * 3.0);
    return base;
  },

  swingSword() {
    if (Player.atkCd > 0 || this.paused || this.gameOver || World.floor > World.maxFloors) return;
    Player.atkCd = Player.atkRate;
    Player.swingTimer = 0.17;
    Player.swingCount++;
    Sound.sfxSwing();

    const curDmg = this.getCalculatedDamage();
    const hadParry = Player.parryBoost;
    Player.parryBoost = false;

    if (Player.wave && Player.swingCount % 2 === 0) {
      this.bullets.push({
        fromPlayer: true, x: Player.x + Math.cos(Player.angle) * 4, y: Player.y + Math.sin(Player.angle) * 2.5,
        vx: Math.cos(Player.angle) * 58, vy: Math.sin(Player.angle) * 38,
        dmg: Math.round(curDmg * 0.85), life: 0.85, ch: ")"
      });
    }

    for (const e of this.enemies) {
      if (e.isDemonNPC) continue;
      const dist = Math.hypot(e.x - Player.x, (e.y - Player.y) * 1.55);
      if (dist <= Player.reach + e.r) {
        let diff = Math.atan2(e.y - Player.y, e.x - Player.x) - Player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= Player.arcHalf || dist < 4.5) {
          const isCrit = hadParry || Math.random() < Player.crit;
          this.damageEnemy(e, isCrit ? curDmg * 2 : curDmg, Player.angle, isCrit, true);
        }
      }
    }
  },

  useUlt() {
    if (!Player.ultType || Player.ultCd > 0 || this.paused || this.gameOver) return;
    if (Player.classId === "vampire") {
      const cost = Math.max(8, Math.round(Player.maxHp * 0.15));
      if (Player.hp <= cost) { World.addToast("Недостаточно крови (HP) для ульты!", "#ff1744"); return; }
      Player.hp -= cost;
    }
    Player.ultCd = Player.ultMaxCd;
    Player.invuln = 0.55;
    Sound.sfxPerk();
    const curDmg = this.getCalculatedDamage();

    if (Player.ultType === "ult_nova") {
      Player.ultAnim = 0.35;
      World.addToast("★ УЛЬТА: КОЛЬЦО КЛИНКОВ!", "#ffd700");
      for (const e of this.enemies) {
        if (!e.isDemonNPC && Math.hypot(e.x - Player.x, (e.y - Player.y) * 1.55) <= Player.reach * 1.9 + e.r) {
          this.damageEnemy(e, Math.round(curDmg * 2.3), Math.atan2(e.y - Player.y, e.x - Player.x), true);
        }
      }
    } else if (Player.ultType === "ult_meteor") {
      for (let k = 0; k < 5; k++) {
        setTimeout(() => {
          if (this.gameOver || World.floor > World.maxFloors) return;
          Sound.sfxMeteorCast();
          const dist = 6 + k * 4.5 + (Math.random() - 0.5) * 4;
          const zx = Player.x + Math.cos(Player.angle) * dist + (Math.random() - 0.5) * 8;
          const zy = Player.y + Math.sin(Player.angle) * dist * 0.65 + (Math.random() - 0.5) * 6;
          this.addWarning("circle", { x: zx, y: zy, r: 7.5 }, 0.42, () => {
            Sound.sfxMeteorHit();
            this.spawnExplosion(zx, zy, 7.5, "#ff5722");
            this.hitstop = 0.035; this.hitstopX = zx; this.hitstopY = zy;
            for (const e of this.enemies) {
              if (!e.isDemonNPC && Math.hypot(e.x - zx, (e.y - zy) * 1.5) <= 7.8) {
                this.damageEnemy(e, Math.round(curDmg * 2.2), Math.atan2(e.y - zy, e.x - zx), true);
              }
            }
          });
        }, k * 220);
      }
    } else if (Player.ultType === "ult_dash") {
      World.addToast("★ УЛЬТА: ТЕНЕВОЙ ПРОРЫВ!", "#00e5ff");
      for (let s = 1; s <= 18; s++) {
        const nx = Player.x + Math.cos(Player.angle) * 1.4, ny = Player.y + Math.sin(Player.angle) * 0.9;
        if (World.collidesWall(nx, ny, 0.85)) break;
        Player.x = nx; Player.y = ny;
        this.particles.push({ x: Player.x, y: Player.y, vx: 0, vy: 0, life: 0.35, ch: "▓", col: "#00e5ff" });
        for (const e of this.enemies) {
          if (!e.isDemonNPC && Math.hypot(e.x - Player.x, (e.y - Player.y) * 1.55) <= e.r + 3.2 && e.hurt <= 0) {
            this.damageEnemy(e, Math.round(curDmg * 2.5), Player.angle, true);
          }
        }
      }
    }
  },

  spawnExplosion(x, y, maxR = 8, mainCol = "#ffea00") {
    this.waves.push({ x, y, r: 1.2, maxR, life: 0.34, maxLife: 0.34, col: mainCol });
    const distToPlayer = Math.hypot(Player.x - x, Player.y - y);
    if (typeof Render !== "undefined" && distToPlayer < 45) {
      Render.shake = Math.max(Render.shake, (1 - distToPlayer / 45) * 3.5);
    }
    this.flares.push({ x, y, life: 0.38, maxLife: 0.38, col: mainCol === "#ffea00" ? "#ff9100" : "#ff1744", width: 0.85 });
    this.particles.push({ x, y, vx: 0, vy: 0, life: 0.12, ch: "✦", col: "#ffffff" });
    for (let k = 0; k < 18; k++) {
      const a = Math.random() * Math.PI * 2, spd = 16 + Math.random() * 24;
      this.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.65,
        life: 0.38 + Math.random() * 0.18,
        ch: k % 3 === 0 ? "☼" : (k % 2 === 0 ? "*" : "·"),
        col: k % 2 === 0 ? "#ffffff" : mainCol
      });
    }
    for (let d = 0; d < 10; d++) {
      const a = Math.random() * Math.PI * 2, dist = Math.random() * (maxR * 0.75);
      this.particles.push({
        x: x + Math.cos(a) * dist, y: y + Math.sin(a) * dist * 0.65,
        vx: 0, vy: 0, life: 2.2 + Math.random() * 1.4,
        ch: d % 2 === 0 ? "░" : "·", col: "#5d4037"
      });
    }
  },

  damageEnemy(e, dmg, pushAng, isCrit = false, isMelee = false) {
    if (e.isDemonNPC) return;
    if (e.kind === "bomber") {
      Sound.sfxHit();
      this.hitstop = 0.11; this.hitstopX = e.x; this.hitstopY = e.y;
      this.flares.push({ x: e.x, y: e.y, life: 0.3, maxLife: 0.3, col: "#ff1744", width: 0.65 });
      Sound.playTone(1350, "sine", 0.18, 0.09, 980);
      e.vx += Math.cos(pushAng) * 32; e.vy += Math.sin(pushAng) * 20;
      this.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.12, ch: "✦", col: "#ffffff" });
      return;
    }
    if (e.kind === "shield" && !e.isBoss && isMelee) {
      const toPlayer = Math.atan2(Player.y - e.y, Player.x - e.x);
      let diff = Math.abs(toPlayer - (e.facing > 0 ? 0 : Math.PI));
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 1.1) {
        dmg *= 0.25; this.hitstop = 0.025;
        this.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.12, ch: "✦", col: "#ffffff" });
        this.particles.push({ x: e.x, y: e.y, vx: 0, vy: -8, life: 0.35, ch: "БЛОК", col: "#ffd740" });
      }
    }
    if (e.kind === "mirror" && e.reflecting) {
      Sound.sfxParry();
      this.particles.push({ x: e.x, y: e.y, vx: 0, vy: -8, life: 0.35, ch: "ОТРАЖЕНИЕ", col: "#18ffff" });
      const a = Math.atan2(Player.y - e.y, Player.x - e.x);
      this.bullets.push({ fromPlayer: false, x: e.x, y: e.y, vx: Math.cos(a) * 48, vy: Math.sin(a) * 32, dmg: Math.round(dmg * 0.7), life: 1.5, ch: "◈", col: "#18ffff" });
      return;
    }
    if (e.kind === "assassin" && e.timer <= 0 && e.hp > dmg) {
      e.timer = 3.2;
      const bx = Player.x - Math.cos(Player.angle) * 9, by = Player.y - Math.sin(Player.angle) * 6;
      if (!World.collidesWall(bx, by, 1.5)) { e.x = bx; e.y = by; }
    }

    e.hp -= dmg; e.hurt = 0.14;
    const roundDmg = Math.round(dmg);
    if (roundDmg > Player.maxHit) Player.maxHit = roundDmg;
    this.particles.push({
      x: e.x + (Math.random() - 0.5) * 2, y: e.y - e.r - 1.2,
      vx: (Math.random() - 0.5) * 4, vy: -11,
      life: 0.65, text: isCrit ? `КРИТ -${roundDmg}!` : `-${roundDmg}`,
      col: isCrit ? "#ff1744" : (Player.parryBoost ? "#ffd740" : "#ffffff")
    });

    if (Player.fire) e.burn = 3.5;
    const knock = e.isBoss ? 2 : (e.elite ? 10 : 20);
    e.vx += Math.cos(pushAng) * knock; e.vy += Math.sin(pushAng) * knock * 0.6;
    Sound.sfxHit();

    for (let i = 0; i < (isCrit ? 10 : 6); i++) {
      const a = pushAng + (Math.random() - 0.5) * 1.6;
      this.particles.push({
        x: e.x, y: e.y, vx: Math.cos(a) * 28, vy: Math.sin(a) * 18,
        life: 0.28, ch: isCrit ? "✦" : "*", col: isCrit ? "#ff1744" : "#ffd740"
      });
    }
    if (isCrit && !e.isBoss) {
      this.hitstop = Math.max(this.hitstop, 0.042);
      this.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.1, ch: "✦", col: "#ffffff" });
    }

    if (e.hp <= 0 && !e.isMinion) {
      if (e.isBoss) {
        if (!e.dying) { e.dying = true; e.deathTimer = 1.25; e.hp = 1; this.hitstop = 0.07; this.bullets = []; }
        return;
      }
      Player.kills++;
      if (Player.vamp) Player.hp = Math.min(Player.maxHp, Player.hp + (Player.classId === "vampire" ? 6 : 4));
      const orbsCount = e.elite ? 4 : 2;
      for (let k = 0; k < orbsCount; k++) {
        this.orbs.push({ x: e.x + (Math.random() - 0.5) * 4, y: e.y + (Math.random() - 0.5) * 3, val: e.elite ? 12 : 7 });
      }
      if (e.elite || Math.random() < 0.45) {
        const coinCount = e.elite ? 2 : 1;
        const fastMult = (World.mode === "fast") ? 1.5 : 1.0;
        for (let c = 0; c < coinCount; c++) {
          this.coins.push({
            x: e.x + (Math.random() - 0.5) * 4, y: e.y + (Math.random() - 0.5) * 3,
            val: Math.max(1, Math.round((1 + Math.floor(World.floor * 0.25)) * Player.goldMult * fastMult))
          });
        }
      }
    }
  },

  openModal(mode) {
    this.paused = true;
    const modal = document.getElementById("modal"), title = document.getElementById("modal-title"), box = document.getElementById("cards");
    box.innerHTML = "";
    title.innerText = mode === "altar"
      ? "╔══════════════════════════════════╗\n║   ☠ ТЁМНЫЙ АЛТАРЬ (РИСК/СИЛА) ☠   ║\n╚══════════════════════════════════╝"
      : (mode === "ult_shop"
        ? "╔══════════════════════════════════╗\n║       ◈ ВЫБОР НОВОЙ УЛЬТЫ ◈      ║\n╚══════════════════════════════════╝"
        : (mode === "chest"
          ? "╔══════════════════════════════════╗\n║       ✦ ДРЕВНИЙ СУНДУК ✦         ║\n╚══════════════════════════════════╝"
          : `╔══════════════════════════════════╗\n║         ▲ УРОВЕНЬ ${String(Player.lvl).padEnd(2, " ")} ▲           ║\n╚══════════════════════════════════╝`));

    let pool;
    if (mode === "altar") pool = [...CURSED_PERKS];
    else if (mode === "ult_shop") pool = PERKS.filter(p => p.id.startsWith("ult_"));
    else {
      const normal = PERKS.filter(p => !p.id.startsWith("ult_")).sort(() => Math.random() - 0.5);
      const ults = PERKS.filter(p => p.id.startsWith("ult_")).sort(() => Math.random() - 0.5);
      pool = (!Player.ultType || mode === "chest") ? [normal[0], normal[1], ults[0]] : normal.slice(0, 3);
    }

    pool.forEach((p, i) => {
      const card = document.createElement("div");
      card.className = `ascii-card ${p.rarity}`;
      const words = p.desc.split(" ");
      let l1 = "", l2 = "", l3 = "";
      for (const w of words) {
        if ((l1 + (l1 ? " " : "") + w).length <= 24) l1 += (l1 ? " " : "") + w;
        else if ((l2 + (l2 ? " " : "") + w).length <= 24) l2 += (l2 ? " " : "") + w;
        else l3 += (l3 ? " " : "") + w;
      }
      const tagStr = `[${i + 1}] ${p.tag}`.slice(0, 24).padEnd(24, " ");
      const nameStr = p.name.slice(0, 24).padEnd(24, " ");
      card.innerText =
        `╔══════════════════════════╗\n║ ${tagStr} ║\n╟──────────────────────────╢\n║ ${nameStr} ║\n║                          ║\n` +
        `║ ${l1.slice(0, 24).padEnd(24, " ")} ║\n║ ${l2.slice(0, 24).padEnd(24, " ")} ║\n║ ${l3.slice(0, 24).padEnd(24, " ")} ║\n╚══════════════════════════╝`;
      card.onclick = () => this.applyPerk(p);
      box.appendChild(card);
    });
    modal.style.display = "flex";
  },

  applyPerk(p) {
    if (p.id === "reach") { Player.reach = Math.min(20, Player.reach + 2.2); Player.atkRate *= 1.06; }
    else if (p.id === "speed") Player.atkRate = Math.max(0.24, Player.atkRate * 0.91);
    else if (p.id === "dmg") Player.dmg += 3;
    else if (p.id === "hp") {
      if (Player.classId === "ascetic") { Player.dmg += 3; World.addToast("Аскет не копит HP: +3 к урону!", "#ffd700"); }
      else { Player.maxHp += 22; Player.hp = Math.min(Player.maxHp, Player.hp + 30); }
    }
    else if (p.id === "swift") { Player.speed *= 1.15; Player.dashMaxCd *= 0.85; }
    else if (p.id === "wave") Player.wave = true;
    else if (p.id === "fire") Player.fire = true;
    else if (p.id === "vamp") Player.vamp = true;
    else if (p.id === "crit") Player.crit += 0.2;
    else if (p.id === "greed") Player.goldMult += 0.4;
    else if (p.id.startsWith("ult_")) Player.ultType = p.id;
    else if (p.id === "berserk") {
      Player.dmg += 10; Player.speed *= 1.15;
      if (Player.classId !== "ascetic") { Player.maxHp = Math.max(10, Math.round(Player.maxHp * 0.7)); Player.hp = Math.min(Player.hp, Player.maxHp); }
    }
    else if (p.id === "glass") { Player.dmg += 14; Player.dmgTakenMult += 0.4; }
    else if (p.id === "heavy") { Player.dmg += 12; Player.reach = Math.min(20, Player.reach + 2.5); Player.atkRate *= 1.25; }

    Sound.sfxPerk();
    World.addToast(`Выбрано: ${p.name}`, "#00e5ff");
    document.getElementById("modal").style.display = "none";
    this.paused = false;
  },

  hurtPlayer(rawDmg, attackerName = "Ловушка бездны") {
    if (this.gameOver) return;
    if (Player.classId === "ascetic" && (Player.dashTime > 0 || Player.parryWindow > 0)) {
      if (!Player.parryBoost) {
        Player.parryBoost = true; Player.invuln = 0.7;
        this.hitstop = 0.09; this.hitstopX = Player.x; this.hitstopY = Player.y;
        Sound.sfxParry();
        World.addToast("✦ ПАРИРОВАНИЕ! Следующий удар x3!", "#ffd700");
      }
      return;
    }
    if (Player.invuln > 0 || Player.dashTime > 0) return;

    Player.noHitBoss = false;
    const dmg = Player.classId === "ascetic" ? 1 : Math.max(1, Math.round(rawDmg * Player.dmgTakenMult));
    Player.hp -= dmg;
    if (typeof Render !== "undefined") Render.shake = Math.max(Render.shake, dmg >= 25 ? 0.55 : 0.25);
    if (dmg >= 25) { this.hitstop = 0.09; this.hitstopX = Player.x; this.hitstopY = Player.y; }

    Player.invuln = 0.65;
    Sound.sfxHurt();
    World.addToast(`💥 Урон: -${dmg} HP!`, "#ff1744");
    if (Player.hp <= 0) {
      Player.hp = 0; this.gameOver = true;
      Player.killedBy = attackerName;
      SaveSystem.clearRun();
      if (typeof showDeathScreen === "function") showDeathScreen();
    }
  }
};
