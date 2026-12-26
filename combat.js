const PERKS = [
    { id: "reach", rarity: "rare", tag: "РЕДКОЕ", name: "Длинный клинок", desc: "+2.2 к дальности меча (макс. 18), но -6% скорости." },

  { id: "speed", rarity: "rare", tag: "РЕДКОЕ", name: "Вихрь стали", desc: "+16% к скорости атак мечом." },
  { id: "dmg",   rarity: "common", tag: "ОБЫЧНОЕ", name: "Заточка лезвия", desc: "+6 к базовому урону меча." },
  { id: "hp",    rarity: "common", tag: "ОБЫЧНОЕ", name: "Закалка тела", desc: "+35 к макс. HP и полное лечение." },
  { id: "swift", rarity: "rare", tag: "РЕДКОЕ", name: "Шаг тени", desc: "+20% к скорости бега и рывок быстрее." },
  { id: "wave",  rarity: "legendary", tag: "ЛЕГЕНДАРНОЕ", name: "Серп дракона", desc: "Каждый 2-й удар пускает широкий серп." },
  { id: "fire",  rarity: "rare", tag: "РЕДКОЕ", name: "Пламя дракона", desc: "Удары поджигают врагов (урон каждую сек)." },
  { id: "vamp",  rarity: "legendary", tag: "ЛЕГЕНДАРНОЕ", name: "Жажда крови", desc: "Убийство врага лечит +8 HP." },
  { id: "crit",  rarity: "rare", tag: "РЕДКОЕ", name: "Смертельный выпад", desc: "25% шанс нанести двойной крит-урон." },
  { id: "ult_nova",   rarity: "legendary", tag: "УЛЬТА [ПКМ]", name: "Кольцо клинков", desc: "Ульта: круговой вихрь по всем вокруг." },
  { id: "ult_meteor", rarity: "legendary", tag: "УЛЬТА [ПКМ]", name: "Гнев небес", desc: "Ульта: 5 взрывов по курсу прицела." },
  { id: "ult_dash",   rarity: "legendary", tag: "УЛЬТА [ПКМ]", name: "Теневой прорыв", desc: "Ульта: рывок сквозь врагов с пронзанием." }
];

// Честные проклятые перки (линейная прибавка к базе вместо сломанного перемножения)
const CURSED_PERKS = [
  { id: "berserk", rarity: "cursed", tag: "ПРОКЛЯТИЕ АЛТАРЯ", name: "Кровь Берсерка", desc: "+14 к урону и +20% скорости, но -30% макс. HP." },
  { id: "glass",   rarity: "cursed", tag: "ПРОКЛЯТИЕ АЛТАРЯ", name: "Хрустальный меч", desc: "+18 к урону меча, но вы получаете на 35% больше урона." },
  { id: "heavy",   rarity: "cursed", tag: "ПРОКЛЯТИЕ АЛТАРЯ", name: "Молот титана", desc: "+16 к урону и +35% к дальности, но удары медленнее." }
];

const Player = {
  x: 130, y: 75, vx: 0, vy: 0, angle: 0,
  hp: 100, maxHp: 10, dmg: 10, reach: 9.5,
  lvl: 1, xp: 0, nextXp: 45,
  atkCd: 0, atkRate: 0.44, swingTimer: 0, swingCount: 0,
  dashCd: 0, dashMaxCd: 1.35, dashTime: 0, dashX: 1, dashY: 0, invuln: 0,
  ultCd: 0, ultMaxCd: 6.0, ultType: null, ultAnim: 0,
  speed: 32, crit: 0.05, dmgTakenMult: 1.0, slowTimer: 0,
  fire: false, wave: false, vamp: false, kills: 0, walkPhase: 0,

  reset() {
    Object.assign(this, {
      x: 130, y: 75, vx: 0, vy: 0, angle: 0, hp: 100, maxHp: 100, dmg: 10, reach: 9.5,
      lvl: 1, xp: 0, nextXp: 45, atkCd: 0, atkRate: 0.44, swingTimer: 0, swingCount: 0,
      dashCd: 0, dashMaxCd: 1.35, dashTime: 0, dashX: 1, dashY: 0, invuln: 0,
      ultCd: 0, ultMaxCd: 6.0, ultType: null, ultAnim: 0,
      speed: 32, crit: 0.05, dmgTakenMult: 1.0, slowTimer: 0,
      fire: false, wave: false, vamp: false, kills: 0, walkPhase: 0
    });
  },

  gainXp(val) {
    this.xp += val;
    while (this.xp >= this.nextXp) {
      this.xp -= this.nextXp;
      this.lvl++;
      this.nextXp = Math.round(this.nextXp * 1.38);
      Sound.sfxPerk();
      Combat.openModal("lvl");
    }
  }
};

const Combat = {
  enemies: [],
  bullets: [],
  warnings: [],
  particles: [],
  orbs: [],
  paused: false,
  gameOver: false,

  spawnForFloor(rooms, floor, biome) {
    this.enemies = []; this.bullets = []; this.warnings = []; this.particles = []; this.orbs = [];

    if (floor === 10 || floor === 20) {
      const isFinalBoss = (floor === 20);
            this.enemies.push({
        isBoss: true, isFinalBoss,
        name: isFinalBoss ? biome.boss20 : biome.boss10,
        x: Player.x + 38, y: Player.y, vx: 0, vy: 0, facing: -1,
        hp: isFinalBoss ? 5200 : 2200, maxHp: isFinalBoss ? 5200 : 2200,
        r: isFinalBoss ? 6.5 : 5.2, timer: 1.4, phase: 1, spiralAng: 0, burn: 0, hurt: 0
      });

      World.addToast(`⚠ БОСС ЭТАЖА ${floor}: ${isFinalBoss ? biome.boss20 : biome.boss10}!`, "#ff1744");
      return;
    }

    const count = 14 + Math.floor(floor * 2.2);
    const pool = ["grunt", "shooter", "zorg", "slower", "bomber", "assassin"];

    if (floor >= 2) pool.push("bomber", "shield");
    if (floor >= 4) pool.push("assassin", "summoner");

    for (let i = 0; i < count; i++) {
      const r = rooms[1 + Math.floor(Math.random() * (rooms.length - 1))];
      const ex = r.x + (Math.random() - 0.5) * r.rx * 1.3;
      const ey = r.y + (Math.random() - 0.5) * r.ry * 1.3;
      if (World.collidesWall(ex, ey, 2.0) || Math.hypot(ex - Player.x, ey - Player.y) < 22) continue;

      const kind = pool[Math.floor(Math.random() * pool.length)];
      this.spawnEnemy(kind, ex, ey, floor);
    }
  },

  spawnEnemy(kind, x, y, floor, isMinion = false) {
    const elite = !isMinion && floor >= 4 && Math.random() < 0.2;
    const scale = 1 + floor * 0.24 + (floor > 10 ? (floor - 10) * 0.18 : 0);
    const hpMap = {
      grunt: 26, shooter: 22, zorg: 36, slower: 18,
      bomber: 24, shield: 44, assassin: 28, summoner: 32, minion: 14
    };
    const hp = Math.round((hpMap[kind] || 25) * scale * (elite ? 1.65 : 1));
    this.enemies.push({
      isBoss: false, elite, isMinion, kind, x, y, vx: 0, vy: 0, facing: -1,
      hp, maxHp: hp, r: kind === "zorg" || kind === "shield" ? 2.3 : (isMinion ? 1.3 : 1.9),
      timer: 0.7 + Math.random() * 1.3, state: "idle", burn: 0, hurt: 0
    });
  },

  addWarning(type, data, delay, onTrigger) {
    this.warnings.push({ type, ...data, timer: delay, maxTimer: delay, onTrigger });
  },

  swingSword() {
    if (Player.atkCd > 0 || this.paused || this.gameOver || World.floor === 21) return;
    Player.atkCd = Player.atkRate;
    Player.swingTimer = 0.17;
    Player.swingCount++;
    Sound.sfxSwing();

    if (Player.wave && Player.swingCount % 2 === 0) {
      this.bullets.push({
        fromPlayer: true, x: Player.x + Math.cos(Player.angle) * 4, y: Player.y + Math.sin(Player.angle) * 2.5,
        vx: Math.cos(Player.angle) * 58, vy: Math.sin(Player.angle) * 38,
        dmg: Math.round(Player.dmg * 0.85), life: 0.85, ch: ")"
      });
    }

    for (const e of this.enemies) {
      const dist = Math.hypot(e.x - Player.x, (e.y - Player.y) * 1.55);
      if (dist <= Player.reach + e.r) {
        let diff = Math.atan2(e.y - Player.y, e.x - Player.x) - Player.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= 1.3 || dist < 4.5) {
          const isCrit = Math.random() < Player.crit;
          this.damageEnemy(e, isCrit ? Player.dmg * 2 : Player.dmg, Player.angle, isCrit, true);
        }
      }
    }
  },

  useUlt() {
    if (!Player.ultType || Player.ultCd > 0 || this.paused || this.gameOver) return;
    Player.ultCd = Player.ultMaxCd;
    Player.invuln = 0.55;
    Sound.sfxPerk();

    if (Player.ultType === "ult_nova") {
      Player.ultAnim = 0.35;
      World.addToast("★ УЛЬТА: КОЛЬЦО КЛИНКОВ!", "#ffd700");
      for (const e of this.enemies) {
        if (Math.hypot(e.x - Player.x, (e.y - Player.y) * 1.55) <= Player.reach * 1.9 + e.r) {
          this.damageEnemy(e, Math.round(Player.dmg * 2.3), Math.atan2(e.y - Player.y, e.x - Player.x), true);
        }
      }
    } else if (Player.ultType === "ult_meteor") {
      World.addToast("★ УЛЬТА: ГНЕВ НЕБЕС!", "#ff5252");
      for (let i = 1; i <= 5; i++) {
        const dist = i * 6.5;
        const zx = Player.x + Math.cos(Player.angle) * dist + (Math.random() - 0.5) * 4;
        const zy = Player.y + Math.sin(Player.angle) * dist * 0.65 + (Math.random() - 0.5) * 3;
        this.addWarning("circle", { x: zx, y: zy, r: 5.5 }, 0.35 + i * 0.08, () => {
          for (let k = 0; k < 10; k++) {
            this.particles.push({ x: zx + (Math.random() - 0.5) * 5, y: zy + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 20, vy: -15, life: 0.4, ch: "*", col: "#ff9100" });
          }
          for (const e of this.enemies) {
            if (Math.hypot(e.x - zx, (e.y - zy) * 1.55) <= 5.8 + e.r) this.damageEnemy(e, Math.round(Player.dmg * 2.1), Player.angle, true);
          }
        });
      }
    } else if (Player.ultType === "ult_dash") {
      World.addToast("★ УЛЬТА: ТЕНЕВОЙ ПРОРЫВ!", "#00e5ff");
      for (let s = 1; s <= 18; s++) {
        const nx = Player.x + Math.cos(Player.angle) * 1.4;
        const ny = Player.y + Math.sin(Player.angle) * 0.9;
        if (World.collidesWall(nx, ny, 0.85)) break;
        Player.x = nx; Player.y = ny;
        this.particles.push({ x: Player.x, y: Player.y, vx: 0, vy: 0, life: 0.35, ch: "▓", col: "#00e5ff" });
        for (const e of this.enemies) {
          if (Math.hypot(e.x - Player.x, (e.y - Player.y) * 1.55) <= e.r + 3.2 && e.hurt <= 0) {
            this.damageEnemy(e, Math.round(Player.dmg * 2.5), Player.angle, true);
          }
        }
      }
    }
  },

  damageEnemy(e, dmg, pushAng, isCrit = false, isMelee = false) {

 if (e.kind === "bomber") {
   Sound.sfxHit();
   e.vx += Math.cos(pushAng) * 28;
   e.vy += Math.sin(pushAng) * 18;
   for (let i = 0; i < 6; i++) {
     this.particles.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 14, life: 0.25, ch: "☼", col: "#ffea00" });
   }
   return;
 }

    // Рыцарь со щитом блокирует удары мечом спереди
    if (e.kind === "shield" && isMelee) {
      const hitFromRight = Math.cos(pushAng) < 0;
      if ((e.facing > 0 && hitFromRight) || (e.facing < 0 && !hitFromRight)) {
        Sound.sfxHit();
        e.vx += Math.cos(pushAng) * 8;
        for (let i = 0; i < 5; i++) {
          this.particles.push({ x: e.x + e.facing * 2, y: e.y + (Math.random() - 0.5) * 2, vx: Math.cos(pushAng) * 15, vy: (Math.random() - 0.5) * 10, life: 0.2, ch: "]", col: "#00e5ff" });
        }
        return;
      }
    }

    // Теневой ассасин телепортируется за спину игроку при получении удара (раз в 3 сек)
    if (e.kind === "assassin" && e.timer <= 0 && e.hp > dmg) {
      e.timer = 3.2;
      for (let i = 0; i < 8; i++) this.particles.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 12, life: 0.3, ch: "~", col: "#b388ff" });
      const bx = Player.x - Math.cos(Player.angle) * 9;
      const by = Player.y - Math.sin(Player.angle) * 6;
      if (!World.collidesWall(bx, by, 1.5)) { e.x = bx; e.y = by; }
    }

    e.hp -= dmg;
    e.hurt = 0.14;
    if (Player.fire) e.burn = 3.5;
    const knock = e.isBoss ? 2 : (e.elite ? 10 : 20);
    e.vx += Math.cos(pushAng) * knock;
    e.vy += Math.sin(pushAng) * knock * 0.6;
    Sound.sfxHit();

    for (let i = 0; i < (isCrit ? 10 : 6); i++) {
      const a = pushAng + (Math.random() - 0.5) * 1.6;
      this.particles.push({
        x: e.x, y: e.y, vx: Math.cos(a) * 28, vy: Math.sin(a) * 18,
        life: 0.28, ch: isCrit ? "✦" : "*", col: isCrit ? "#ff1744" : "#ffd740"
      });
    }

    if (e.hp <= 0 && !e.isMinion) {
      Player.kills++;
      if (Player.vamp) Player.hp = Math.min(Player.maxHp, Player.hp + 8);
      const orbsCount = e.isBoss ? 16 : (e.elite ? 5 : 2);
      for (let k = 0; k < orbsCount; k++) {
        this.orbs.push({
          x: e.x + (Math.random() - 0.5) * 4, y: e.y + (Math.random() - 0.5) * 3,
          val: e.elite ? 14 : 9
        });
      }
            if (e.isBoss && !World.pickups.some(p => p.type === "portal")) {
        const px = Math.floor(MW / 2), py = Math.floor(MH / 2);
        World.carveEllipse(px, py, 12, 8);
        World.addToast(`★ ${e.name} ПОВЕРЖЕН! Портал открыт в центре зала!`, "#4af626");
        World.pickups.push({ type: "portal", x: px, y: py });
      }

    }
  },

  openModal(mode) {
    this.paused = true;
    const modal = document.getElementById("modal");
    const title = document.getElementById("modal-title");
    const box = document.getElementById("cards");
    box.innerHTML = "";

    title.innerText = mode === "altar"
      ? "╔══════════════════════════════════╗\n║   ☠ ТЁМНЫЙ АЛТАРЬ (РИСК/СИЛА) ☠   ║\n╚══════════════════════════════════╝"
      : (mode === "chest"
        ? "╔══════════════════════════════════╗\n║       ✦ ДРЕВНИЙ СУНДУК ✦         ║\n╚══════════════════════════════════╝"
        : `╔══════════════════════════════════╗\n║         ▲ УРОВЕНЬ ${String(Player.lvl).padEnd(2, " ")} ▲           ║\n╚══════════════════════════════════╝`);

    let pool;
    if (mode === "altar") {
      pool = [...CURSED_PERKS];
    } else {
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
        `╔══════════════════════════╗\n` +
        `║ ${tagStr} ║\n` +
        `╟──────────────────────────╢\n` +
        `║ ${nameStr} ║\n` +
        `║                          ║\n` +
        `║ ${l1.slice(0, 24).padEnd(24, " ")} ║\n` +
        `║ ${l2.slice(0, 24).padEnd(24, " ")} ║\n` +
        `║ ${l3.slice(0, 24).padEnd(24, " ")} ║\n` +
        `╚══════════════════════════╝`;
      card.onclick = () => this.applyPerk(p);
      box.appendChild(card);
    });

    modal.style.display = "flex";
  },

  applyPerk(p) {
        if (p.id === "reach") { Player.reach = Math.min(18, Player.reach + 2.2); Player.atkRate *= 1.06; }

    else if (p.id === "speed") Player.atkRate = Math.max(0.18, Player.atkRate * 0.84);
    else if (p.id === "dmg") Player.dmg += 6;
    else if (p.id === "hp") { Player.maxHp += 35; Player.hp = Player.maxHp; }
    else if (p.id === "swift") { Player.speed *= 1.2; Player.dashMaxCd *= 0.8; }
    else if (p.id === "wave") Player.wave = true;
    else if (p.id === "fire") Player.fire = true;
    else if (p.id === "vamp") Player.vamp = true;
    else if (p.id === "crit") Player.crit += 0.25;
    else if (p.id.startsWith("ult_")) Player.ultType = p.id;
    else if (p.id === "berserk") { Player.dmg += 14; Player.speed *= 1.2; Player.maxHp = Math.round(Player.maxHp * 0.7); Player.hp = Math.min(Player.hp, Player.maxHp); }
    else if (p.id === "glass") { Player.dmg += 18; Player.dmgTakenMult += 0.35; }
    else if (p.id === "heavy") { Player.dmg += 16; Player.reach = Math.min(18, Player.reach + 3.0); Player.atkRate *= 1.25; }

    Sound.sfxPerk();
    World.addToast(`Выбрано: ${p.name}`, "#00e5ff");
    document.getElementById("modal").style.display = "none";
    this.paused = false;
  },

  hurtPlayer(rawDmg) {
    if (Player.invuln > 0 || Player.dashTime > 0 || this.gameOver) return;
    // Единый множитель входящего урона (1.0 = стандарт)
    const dmg = Math.round(rawDmg * 1.0 * Player.dmgTakenMult);
    Player.hp -= dmg;
    Player.invuln = 0.65;
    Sound.sfxHurt();
    World.addToast(`💥 Урон: -${dmg} HP!`, "#ff1744");
    if (Player.hp <= 0) {
      Player.hp = 0; this.gameOver = true;
      World.addToast("☠ ВЫ ПОГИБЛИ! Нажмите R или кликните для рестарта.", "#ff1744");
    }
  }
};
