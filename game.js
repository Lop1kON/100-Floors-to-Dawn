const Input = { mx: 0, my: 0, attacking: false, keys: {} };
let finalTimer = 0;
let minimapTimer = 0;
let selectedModeForClass = "normal";
let selectedClassId = "wanderer";

const GameState = {
  mode: "menu",
  timer: 0,
  dialogStarted: false,
  dialogChars: 0,
  dialogDoneTimer: 0,
  fullText: "«Низвергнутый... Твои грехи привели тебя в самую утробу бездны. Искупление не даруется даром: чтобы вновь узреть свет рассвета, тебе предстоит пройти сквозь сто кругов настоящего АДА.»"
};

let isMobileMode = false;
let isHDMode = true;

function showMenuScreen(screenId) {
  ["menu-device", "menu-main", "menu-mode", "menu-classes", "menu-settings"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = (id === screenId) ? "flex" : "none";
  });
  if (screenId === "menu-mode") refreshModeScreen();
  if (screenId === "menu-classes") renderClassGrid();
}

function refreshModeScreen() {
  const btn = document.getElementById("mode-continue");
  if (!btn) return;
  const run = SaveSystem.loadRun();
  if (run && run.floor && run.player) {
    const cls = CLASSES.find(c => c.id === run.player.classId);
    const label = `► ПРОДОЛЖИТЬ (ЭТ:${String(run.floor).padStart(2, "0")} УР:${run.player.lvl} ${cls ? cls.name : ""})`.slice(0, 36);
    const pad = label.padStart(Math.floor((38 + label.length) / 2), " ").padEnd(38, " ");
    btn.classList.remove("disabled");
    btn.classList.add("continue-active");
    btn.innerText = `╔════════════════════════════════════════╗\n║ ${pad} ║\n╚════════════════════════════════════════╝`;
  } else {
    btn.classList.add("disabled");
    btn.classList.remove("continue-active");
    btn.innerText = "╔════════════════════════════════════════╗\n║   ► П Р О Д О Л Ж И Т Ь (НЕТ СОХР.)    ║\n╚════════════════════════════════════════╝";
  }
}

function renderClassGrid() {
  const grid = document.getElementById("class-grid");
  const titleEl = document.getElementById("class-screen-title");
  if (!grid) return;
  if (titleEl) {
    titleEl.innerText = selectedModeForClass === "fast"
      ? "БЫСТРЫЙ РЕЖИМ (20 ЭТ.) — ВЫБЕРИТЕ ГЕРОЯ:"
      : "ОБЫЧНЫЙ РЕЖИМ (100 ЭТ.) — ВЫБЕРИТЕ ГЕРОЯ:";
  }
  const meta = SaveSystem.getMeta();
  grid.innerHTML = "";

  const rowBox = (txt, align = "center") => {
    const clean = txt.slice(0, 26);
    if (align === "left") return `║ ${clean.padEnd(26, " ")} ║`;
    const padL = Math.floor((26 - clean.length) / 2);
    return `║ ${" ".repeat(padL)}${clean}${" ".repeat(26 - clean.length - padL)} ║`;
  };

  CLASSES.forEach(cls => {
    const unlocked = meta.unlocked.includes(cls.id);
    const card = document.createElement("div");
    card.className = `ascii-class-box ${unlocked ? "unlocked" : "locked"}`;

    const rawDesc = unlocked ? cls.desc : `Условие: ${cls.unlockText} (Рекорд: ${meta.bestFloor} эт.)`;
    const words = rawDesc.split(" ");
    const dLines = ["", "", ""];
    let cur = 0;
    for (const w of words) {
      if ((dLines[cur] + (dLines[cur] ? " " : "") + w).length > 26 && cur < 2) cur++;
      dLines[cur] += (dLines[cur] ? " " : "") + w;
    }

    // Заменяем символы переменного кернинга на строгие моноширинные для меню
    const cleanSprite = cls.sprite.map(l => l.replace(/◉/g, "o").replace(/▐/g, "[").replace(/▌/g, "]").replace(/─/g, "-"));
    const btnLabel = unlocked ? "[ И Г Р А Т Ь ]" : "[ ЗАБЛОКИРОВАНО ]";

    card.innerText =
      `╔════════════════════════════╗\n` +
      `${rowBox(cls.name)}\n` +
      `╟────────────────────────────╢\n` +
      cleanSprite.map(l => rowBox(l)).join("\n") + `\n` +
      `╟────────────────────────────╢\n` +
      `${rowBox(dLines[0], "left")}\n` +
      `${rowBox(dLines[1], "left")}\n` +
      `${rowBox(dLines[2], "left")}\n` +
      `╟────────────────────────────╢\n` +
      `${rowBox(btnLabel)}\n` +
      `╚════════════════════════════╝`;

    if (unlocked) {
      card.onmouseenter = () => { Sound.init(); Sound.sfxHover(); };
      card.onclick = () => {
        Sound.init();
        selectedClassId = cls.id;
        World.mode = selectedModeForClass;
        World.maxFloors = (World.mode === "fast") ? 20 : 100;
        if (World.mode === "fast") startRealGame(cls.id, "fast");
        else startIntroSequence(cls.id);
      };
    }
    grid.appendChild(card);
  });
}

function setGraphicsMode(hd) {
  isHDMode = hd;
  if (typeof Render !== "undefined") { Render.hd = hd ? 2 : 1; Render.resize(); }
  const txt = hd
    ? "╔══════════════════════════════╗\n║     Г Р А Ф И К А :   2 X    ║\n╚══════════════════════════════╝"
    : "╔══════════════════════════════╗\n║     Г Р А Ф И К А :   1 X    ║\n╚══════════════════════════════╝";
  ["m-gfx-toggle", "p-gfx-toggle"].forEach(id => { const el = document.getElementById(id); if (el) el.innerText = txt; });
}

function setDeviceMode(mob) {
  isMobileMode = mob;
  document.body.classList.toggle("mobile-mode", mob);
  if (typeof Render !== "undefined") Render.resize();
  const txt = mob
    ? "╔══════════════════════════════╗\n║   Р Е Ж И М :  Т Е Л Е Ф О Н ║\n╚══════════════════════════════╝"
    : "╔══════════════════════════════╗\n║      Р Е Ж И М :   П К       ║\n╚══════════════════════════════╝";
  ["m-dev-toggle", "p-dev-toggle"].forEach(id => { const el = document.getElementById(id); if (el) el.innerText = txt; });
  if (GameState.mode === "playing" || GameState.mode === "corridor") setControlsVisible(true);
}

function setControlsVisible(show) {
  const active = show && isMobileMode;
  document.getElementById("joy-left").style.display = active ? "flex" : "none";
  document.getElementById("joy-right").style.display = active ? "flex" : "none";
  document.getElementById("btn-dash").style.display = active ? "block" : "none";
  document.getElementById("btn-ult").style.display = active ? "block" : "none";
}

function toggleFullscreen() {
  const docEl = document.documentElement;
  const isFull = document.fullscreenElement || document.webkitFullscreenElement;
  if (!isFull) {
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
    if (req) req.call(docEl).then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); }).catch(() => {});
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    if (exit) exit.call(document);
  }
}

function startIntroSequence(classId = "wanderer") {
  Sound.init();
  selectedClassId = classId;
  Player.reset(classId);
  document.getElementById("menu-overlay").style.display = "none";
  document.getElementById("btn-skip").style.display = "block";
  GameState.mode = "falling";
  GameState.timer = 0;
  GameState.dialogStarted = false;
  GameState.dialogChars = 0;
  GameState.dialogDoneTimer = 0;
  Sound.playNoise(2.6, 0.08);
  if (isMobileMode && !document.fullscreenElement && !document.webkitFullscreenElement) toggleFullscreen();
}

function enterCorridor() {
  GameState.mode = "corridor";
  GameState.timer = 0;
  Sound.sfxThud();
  World.floor = 0;
  World.generateIntroCorridor();
  Render.camX = Player.x; Render.camY = Player.y - 10;
  document.getElementById("left-panel").style.display = "flex";
  setControlsVisible(true);
}

function showBiomeTransition(floorNum, callback) {
  World.biomeIndex = World.getBiomeIndexForFloor(floorNum);
  World.biome = BIOMES[World.biomeIndex];
  GameState.mode = "biome_banner";
  GameState.timer = 0;
  GameState.onBannerDone = callback;
  Sound.sfxThud();
}

function startRealGame(classId = selectedClassId, mode = World.mode, savedRun = null) {
  World.mode = mode;
  World.maxFloors = (mode === "fast") ? 20 : 100;
  document.getElementById("menu-overlay").style.display = "none";
  document.getElementById("dialog-box").style.display = "none";
  document.getElementById("btn-skip").style.display = "none";
  document.getElementById("left-panel").style.display = "flex";
  document.getElementById("minimap-box").style.display = "block";
  setControlsVisible(true);

  Combat.gameOver = false;
  Combat.paused = false;

  Input.keys = {}; Input.mx = 0; Input.my = 0; Input.attacking = false;


  if (savedRun && savedRun.player) {
    World.floor = savedRun.floor;
    Player.reset(savedRun.player.classId);
    Object.assign(Player, savedRun.player);
    selectedClassId = Player.classId;
  } else {
    World.floor = 1;
    Player.reset(classId);
    if (mode === "normal") SaveSystem.clearRun();
  }

  Sound.sfxPerk();
  const launchFloor = () => {
    GameState.mode = "playing";
    World.generate();
    Render.camX = Player.x; Render.camY = Player.y;
  };

  if (!savedRun && World.floor === 1) showBiomeTransition(1, launchFloor);
  else launchFloor();
}

function updateGame(dt) {
  if (GameState.mode === "menu") return;
  if (GameState.mode === "falling") {
    GameState.timer += dt;
    if (GameState.timer >= 2.8) enterCorridor();
    return;
  }
  if (GameState.mode === "biome_banner") {
    GameState.timer += dt;
    const dur = (World.mode === "fast") ? 1.3 : 2.4;
    if (GameState.timer >= dur && GameState.onBannerDone) {
      const fn = GameState.onBannerDone;
      GameState.onBannerDone = null;
      fn();
    }
    return;
  }
  if (Combat.paused || Combat.gameOver) return;
  if (GameState.mode === "playing") Player.runTime = (Player.runTime || 0) + dt;

  if (Combat.flares) for (let i = Combat.flares.length - 1; i >= 0; i--) { Combat.flares[i].life -= dt; if (Combat.flares[i].life <= 0) Combat.flares.splice(i, 1); }
  if (Combat.waves) for (let i = Combat.waves.length - 1; i >= 0; i--) { Combat.waves[i].life -= dt; if (Combat.waves[i].life <= 0) Combat.waves.splice(i, 1); }
  if (Combat.hitstop > 0) { Combat.hitstop = Math.max(0, Combat.hitstop - dt); return; }

  const isCorridor = (GameState.mode === "corridor");
  const hasCombat = !isCorridor && !World.isShopFloor && Combat.enemies.some(e => !e.isDemonNPC && Math.hypot(e.x - Player.x, e.y - Player.y) < 42);
  const isEnding = (World.floor > World.maxFloors);
  if (!isCorridor) Sound.update(dt, hasCombat, World.isBossFloor, isEnding, World.isShopFloor);
  if (isEnding) { finalTimer += dt; return; }

  if (Player.atkCd > 0) Player.atkCd -= dt;
  if (Player.swingTimer > 0) Player.swingTimer -= dt;
  if (Player.dashCd > 0) Player.dashCd -= dt;
  if (Player.dashTime > 0) Player.dashTime -= dt;
  if (Player.parryWindow > 0) Player.parryWindow -= dt;
  if (Player.invuln > 0) Player.invuln -= dt;
  if (Player.ultCd > 0) Player.ultCd -= dt;
  if (Player.ultAnim > 0) Player.ultAnim -= dt;
  if (Player.slowTimer > 0) Player.slowTimer -= dt;

  let ix = Input.mx, iy = Input.my;
  const len = Math.hypot(ix, iy);
  if (len > 1) { ix /= len; iy /= len; }

  const curSpeed = Player.slowTimer > 0 ? Player.speed * 0.48 : Player.speed;
  const targetVx = Player.dashTime > 0 ? Player.dashX * Player.speed * 2.6 : ix * curSpeed;
  const targetVy = Player.dashTime > 0 ? Player.dashY * Player.speed * 1.7 : iy * curSpeed * 0.65;

  const accel = Player.dashTime > 0 ? 28 : 16;
  Player.vx += (targetVx - Player.vx) * Math.min(1, dt * accel);
  Player.vy += (targetVy - Player.vy) * Math.min(1, dt * accel);

  if (Math.hypot(Player.vx, Player.vy) > 1.5) {
    Player.walkPhase += dt * 16;
    if (!isCorridor) World.revealAround(Player.x, Player.y, 44);
  }
  World.moveWithSlide(Player, Player.vx * dt, Player.vy * dt, 0.85);

  if (Player.dashTime > 0 && Math.random() < 0.65) {
    Combat.particles.push({ x: Player.x, y: Player.y, vx: 0, vy: 0, life: 0.22, ch: "=", col: "#00e5ff" });
  }
  if (!isCorridor && !World.isShopFloor && Input.attacking) Combat.swingSword();

  if (isCorridor) {
    updateHUD();
    const demon = Combat.enemies.find(e => e.isDemonNPC);
    if (demon && Math.hypot(Player.x - demon.x, (Player.y - demon.y) * 1.4) < 14) GameState.dialogStarted = true;
    if (GameState.dialogStarted) {
      const box = document.getElementById("dialog-box");
      box.style.display = "block";
      if (GameState.dialogChars < GameState.fullText.length) {
        const prev = Math.floor(GameState.dialogChars);
        GameState.dialogChars += dt * 34;
        if (Math.floor(GameState.dialogChars) > prev && Math.floor(GameState.dialogChars) % 2 === 0) Sound.sfxDemon();
      } else {
        GameState.dialogDoneTimer += dt;
        if (GameState.dialogDoneTimer >= 1.5) {
          box.style.display = "none";
          startRealGame(selectedClassId, World.mode);
        }
      }
      renderDemonDialog(GameState.fullText.slice(0, Math.floor(GameState.dialogChars)));
    }
    return;
  }

  for (let i = Combat.orbs.length - 1; i >= 0; i--) {
    const o = Combat.orbs[i], d = Math.hypot(Player.x - o.x, (Player.y - o.y) * 1.5);
    if (d < 18) { const a = Math.atan2(Player.y - o.y, Player.x - o.x); o.x += Math.cos(a) * 38 * dt; o.y += Math.sin(a) * 25 * dt; }
    if (d < 2.6) { Player.gainXp(o.val); Combat.orbs.splice(i, 1); }
  }
  if (Combat.coins) {
    for (let i = Combat.coins.length - 1; i >= 0; i--) {
      const c = Combat.coins[i], d = Math.hypot(Player.x - c.x, (Player.y - c.y) * 1.5);
      if (d < 20) { const a = Math.atan2(Player.y - c.y, Player.x - c.x); c.x += Math.cos(a) * 42 * dt; c.y += Math.sin(a) * 28 * dt; }
      if (d < 2.6) { Player.gold += c.val; Sound.sfxCoin(); Combat.coins.splice(i, 1); }
    }
  }

  for (let i = World.pickups.length - 1; i >= 0; i--) {
    const p = World.pickups[i];
    if (Math.hypot(p.x - Player.x, (p.y - Player.y) * 1.5) < 4.2) {
      if (p.type === "potion") {
        if (Player.classId === "vampire") World.addToast("Вампиру не помогают обычные зелья!", "#ff5252");
        else if (Player.classId === "ascetic") World.addToast("Аскет презирает зелья!", "#94a3b8");
        else {
          const heal = Math.round(Player.maxHp * 0.30);
          Player.hp = Math.min(Player.maxHp, Player.hp + heal);
          World.addToast(`♥ Зелье исцеления (+${heal} HP)`, "#ff4081");
        }
        World.pickups.splice(i, 1);
      } else if (p.type === "chest") { World.pickups.splice(i, 1); Combat.openModal("chest"); }
      else if (p.type === "altar") { World.pickups.splice(i, 1); Combat.openModal("altar"); }
      else if (p.type.startsWith("shop_")) {
        if (Player.gold >= p.cost) {
          Player.gold -= p.cost; Sound.sfxPerk();
          if (p.type === "shop_heal") {
            if (Player.classId === "vampire") { Player.maxHp += 35; Player.hp += 35; }
            else if (Player.classId === "ascetic") Player.dmg += 4;
            else Player.hp = Math.min(Player.maxHp, Player.hp + Math.round(Player.maxHp * 0.5));
          } else if (p.type === "shop_dmg") Player.dmg += 5;
          else if (p.type === "shop_perk") Combat.openModal("lvl");
          else if (p.type === "shop_ult") Combat.openModal("ult_shop");

          World.addToast(`Куплено: ${p.label} (-${p.cost}$)`, "#4af626");
          World.pickups.splice(i, 1);
          SaveSystem.saveRun();
        }
      } else if (p.type === "portal") {
        const prevBiome = World.biomeIndex;
        World.floor++;
        if (World.floor > World.maxFloors) {
          finalTimer = 0; SaveSystem.clearRun();
          if (SaveSystem.unlockClass("vampire")) World.addToast("★ ОТКРЫТ НОВЫЙ КЛАСС: ВАМПИР!", "#ffd700");
          if (Player.classId === "vampire" && SaveSystem.unlockClass("ascetic")) World.addToast("★ ОТКРЫТ НОВЫЙ КЛАСС: АСКЕТ!", "#ffd700");
          return;
        }
        const nextBiome = World.getBiomeIndexForFloor(World.floor);
        const goNext = () => { GameState.mode = "playing"; World.generate(); Render.camX = Player.x; Render.camY = Player.y; };
        if (nextBiome !== prevBiome) showBiomeTransition(World.floor, goNext);
        else goNext();
        return;
      }
    }
  }

  for (let i = Combat.warnings.length - 1; i >= 0; i--) {
    const w = Combat.warnings[i]; w.timer -= dt;
    if (w.timer <= 0) { w.onTrigger(); Combat.warnings.splice(i, 1); }
  }

  for (let i = Combat.enemies.length - 1; i >= 0; i--) {
    const e = Combat.enemies[i];
    if (e.isDemonNPC) continue;
    if (e.hurt > 0) e.hurt -= dt;
    if (e.burn > 0) { e.burn -= dt; e.hp -= (8 + World.floor * 0.5) * dt; }
    if (e.hp <= 0) {
      if (e.isBoss && !World.pickups.some(p => p.type === "portal")) {
        const px = Math.floor(MW / 2), py = Math.floor(MH / 2);
        World.carveEllipse(px, py, 12, 8);
        World.addToast(`★ ${e.name} ПОВЕРЖЕН! Портал открыт в центре зала!`, "#4af626");
        World.pickups.push({ type: "portal", x: px, y: py });
        for (let c = 0; c < 6; c++) Combat.coins.push({ x: e.x + (Math.random() - 0.5) * 8, y: e.y + (Math.random() - 0.5) * 5, val: 12 });
        if (World.floor >= 20 && SaveSystem.unlockClass("tank")) World.addToast("★ ОТКРЫТ НОВЫЙ КЛАСС: БАСТИОН!", "#ffd700");
        if (World.floor >= 50 && SaveSystem.unlockClass("lancer")) World.addToast("★ ОТКРЫТ НОВЫЙ КЛАСС: КОПЕЙЩИК!", "#ffd700");
        if (World.floor >= 70 && SaveSystem.unlockClass("shadow")) World.addToast("★ ОТКРЫТ НОВЫЙ КЛАСС: ТЕНЬ!", "#ffd700");
        if (Player.noHitBoss && SaveSystem.unlockClass("ascetic")) World.addToast("★ БЕЗ УРОНА! ОТКРЫТ КЛАСС: АСКЕТ!", "#ffd700");
      }
      Combat.enemies.splice(i, 1); continue;
    }

    World.moveWithSlide(e, e.vx * dt, e.vy * dt, e.r);
    e.vx *= Math.pow(0.04, dt); e.vy *= Math.pow(0.04, dt);

    const dx = Player.x - e.x, dy = Player.y - e.y;
    const dist = Math.hypot(dx, dy * 1.5), rawAng = Math.atan2(dy, dx);
    if (Math.abs(dx) > 0.2) e.facing = Math.sign(dx);
    e.timer -= dt;
    if (e.avoidTimer > 0) e.avoidTimer -= dt;

    // Умный обход препятствий ("усы" + память стороны обхода)
    let ang = rawAng;
    if (!e.isBoss && e.biomeIdx !== 5) { // Призраки Ледяного Склепа могут срезать углы
      const lookDist = e.r + 3.2;
      if (World.collidesWall(e.x + Math.cos(rawAng) * lookDist, e.y + Math.sin(rawAng) * lookDist * 0.65, e.r * 0.8)) {
        if (e.avoidTimer <= 0) {
          const leftClear = !World.collidesWall(e.x + Math.cos(rawAng - 0.9) * lookDist, e.y + Math.sin(rawAng - 0.9) * lookDist * 0.65, e.r * 0.8);
          const rightClear = !World.collidesWall(e.x + Math.cos(rawAng + 0.9) * lookDist, e.y + Math.sin(rawAng + 0.9) * lookDist * 0.65, e.r * 0.8);
          e.avoidDir = leftClear && !rightClear ? -1 : (!leftClear && rightClear ? 1 : e.avoidDir);
          e.avoidTimer = 1.2;
        }
        ang = rawAng + e.avoidDir * 1.15;
      }
    }

    if (e.isBoss) { updateBossAI(e, dist, rawAng, dt); continue; }
    if (dist > 54) continue;
    if (e.kind === "obelisk") {
      if (e.timer <= 0) {
        e.timer = 3.2;
        for (const ally of Combat.enemies) {
          if (ally !== e && !ally.isDemonNPC && Math.hypot(ally.x - e.x, ally.y - e.y) < 26) {
            ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.25));
            Combat.particles.push({ x: ally.x, y: ally.y - 2, vx: 0, vy: -6, life: 0.45, ch: "+", col: "#4af626" });
          }
        }
        Combat.waves.push({ x: e.x, y: e.y, r: 2, maxR: 22, life: 0.4, maxLife: 0.4, col: "#4af626" });
      }
      continue;
    }
    if (e.kind === "mirror") {
      e.reflecting = (Math.floor(performance.now() / 1800) % 2 === 0);
      World.moveWithSlide(e, Math.cos(ang) * 9 * dt, Math.sin(ang) * 6 * dt, e.r);
      if (dist < e.r + 2.2 && e.timer <= 0) { e.timer = 1.1; Combat.hurtPlayer(12 + Math.floor(World.floor * 0.45)); }
      continue;
    }
    if (e.kind === "pyro") {
      if (dist > 20) World.moveWithSlide(e, Math.cos(ang) * 10 * dt, Math.sin(ang) * 6.5 * dt, e.r);
      if (e.timer <= 0) {
        e.timer = 3.4;
        const fx = Player.x, fy = Player.y;
        Combat.addWarning("circle", { x: fx, y: fy, r: 6.5 }, 0.85, () => {
          Combat.spawnExplosion(fx, fy, 6.5, "#ff5722");
          if (Math.hypot(Player.x - fx, (Player.y - fy) * 1.55) <= 6.6) Combat.hurtPlayer(14 + Math.floor(World.floor * 0.45));
        });
      }
      continue;
    }
    if (e.kind === "hooker") {
      if (dist > 14) World.moveWithSlide(e, Math.cos(ang) * 11 * dt, Math.sin(ang) * 7 * dt, e.r);
      if (dist < 28 && dist > 8 && e.timer <= 0 && World.hasLineOfSight(e.x, e.y, Player.x, Player.y)) {
        e.timer = 4.0;
        const hx = Player.x, hy = Player.y;
        Combat.addWarning("line", { x1: e.x, y1: e.y, x2: hx, y2: hy }, 0.55, () => {
          if (Math.hypot(Player.x - hx, Player.y - hy) < 5.5) {
            const pull = Math.atan2(e.y - Player.y, e.x - Player.x);
            Player.vx = Math.cos(pull) * 85; Player.vy = Math.sin(pull) * 55;
            Combat.hurtPlayer(10 + Math.floor(World.floor * 0.35));
            World.addToast("⛓ ВАС ПРИТЯНУЛ ПАЛАЧ!", "#ff1744");
          }
        });
      } else if (dist < e.r + 2.3 && e.timer <= 1.2) { e.timer = 1.8; Combat.hurtPlayer(15 + Math.floor(World.floor * 0.5)); }
      continue;
    }


    if (e.kind === "zorg") {
      if (dist > 20) World.moveWithSlide(e, Math.cos(ang) * 10 * dt, Math.sin(ang) * 6.5 * dt, e.r);
      else if (dist < 11) World.moveWithSlide(e, -Math.cos(ang) * 8 * dt, -Math.sin(ang) * 5 * dt, e.r);
      if (e.timer <= 0 && World.hasLineOfSight(e.x, e.y, Player.x, Player.y)) {
        e.timer = e.elite ? 2.2 : 2.8;
        const shotAng = rawAng;
        Combat.addWarning("cone", { x: e.x, y: e.y, ang: shotAng, r: 24 }, 0.78, () => {
          for (let s = -2; s <= 2; s++) {
            const a = shotAng + s * 0.21;
            Combat.bullets.push({ fromPlayer: false, x: e.x, y: e.y, vx: Math.cos(a) * 36, vy: Math.sin(a) * 23, dmg: 11 + Math.floor(World.floor * 0.4), life: 1.4, ch: "●", col: "#ff9100" });
          }
        });
      }
    } else if (e.kind === "slower") {
      World.moveWithSlide(e, Math.cos(ang) * 20 * dt, Math.sin(ang) * 13 * dt, e.r);
      if (dist < e.r + 2.1) {
        e.hp = 0; Player.slowTimer = 2.6;
        Combat.hurtPlayer(8 + Math.floor(World.floor * 0.35));
        World.addToast("❄ ВЫ ЗАМЕДЛЕНЫ! (-50% скорости)", "#00e5ff");
      }
    } else if (e.kind === "bomber") {
      if (e.state !== "primed") {
        World.moveWithSlide(e, Math.cos(ang) * 33 * dt, Math.sin(ang) * 21.5 * dt, e.r);
        if (dist < 8.2) {
          e.state = "primed";
          const bx = e.x, by = e.y;
          Combat.addWarning("circle", { x: bx, y: by, r: 7.8 }, 0.42, () => {
            e.hp = 0; Sound.sfxThud(); Combat.spawnExplosion(bx, by, 8.5, "#ff1744");
            if (Math.hypot(Player.x - bx, (Player.y - by) * 1.55) <= 7.9) Combat.hurtPlayer(Math.round(Player.maxHp * 0.45));
          });
        }
      }
    } else if (e.kind === "assassin") {
      if (e.state === "striking") continue;
      World.moveWithSlide(e, Math.cos(ang) * 18 * dt, Math.sin(ang) * 11.5 * dt, e.r);
      if (dist < 22 && e.timer <= 0) {
        e.timer = 3.4;
        const bx = Player.x - Math.cos(Player.angle) * 7.5, by = Player.y - Math.sin(Player.angle) * 5.0;
        if (!World.collidesWall(bx, by, 1.5)) { e.x = bx; e.y = by; }
        e.state = "striking";
        const tx = Player.x, ty = Player.y;
        Combat.addWarning("line", { x1: e.x, y1: e.y, x2: tx, y2: ty }, 0.35, () => {
          e.state = "idle";
          const sa = Math.atan2(ty - e.y, tx - e.x);
          e.vx = Math.cos(sa) * 55; e.vy = Math.sin(sa) * 35;
          if (Math.hypot(Player.x - e.x, (Player.y - e.y) * 1.5) < 8.5) Combat.hurtPlayer(15 + Math.floor(World.floor * 0.5));
        });
      } else if (dist < e.r + 2.2 && e.timer <= 1.5) { e.timer = 2.2; Combat.hurtPlayer(13 + Math.floor(World.floor * 0.45)); }
    } else if (e.kind === "summoner") {
      if (dist < 24) World.moveWithSlide(e, -Math.cos(ang) * 9 * dt, -Math.sin(ang) * 6 * dt, e.r);
      if (e.timer <= 0) {
        e.timer = 4.2;
        const sx = e.x + (Math.random() - 0.5) * 8, sy = e.y + (Math.random() - 0.5) * 5;
        Combat.addWarning("circle", { x: sx, y: sy, r: 3.0 }, 0.8, () => {
          if (Combat.enemies.length < 34 && !World.collidesWall(sx, sy, 1.5)) Combat.spawnEnemy("minion", sx, sy, World.floor, true);
        });
      }
    } else if (e.kind === "shooter") {
      if (dist > 22 || !World.hasLineOfSight(e.x, e.y, Player.x, Player.y)) World.moveWithSlide(e, Math.cos(ang) * 11 * dt, Math.sin(ang) * 7 * dt, e.r);
      if (e.timer <= 0 && World.hasLineOfSight(e.x, e.y, Player.x, Player.y)) {
        e.timer = e.elite ? 1.9 : 2.5;
        const tx = Player.x, ty = Player.y;
        Combat.addWarning("line", { x1: e.x, y1: e.y, x2: tx, y2: ty }, 0.72, () => {
          const a = Math.atan2(ty - e.y, tx - e.x);
          Combat.bullets.push({ fromPlayer: false, x: e.x, y: e.y, vx: Math.cos(a) * 42, vy: Math.sin(a) * 27, dmg: 14 + Math.floor(World.floor * 0.4), life: 2.2, ch: "●", col: "#e040fb" });
        });
      }
    } else {
      const mSpd = (e.kind === "shield" ? 9.5 : (e.isMinion ? 18 : 13.5)) * (e.elite ? 1.2 : 1);
      World.moveWithSlide(e, Math.cos(ang) * mSpd * dt, Math.sin(ang) * mSpd * 0.65 * dt, e.r);
      if (dist < e.r + 2.2 && e.timer <= 0) { e.timer = 1.0; Combat.hurtPlayer(12 + Math.floor(World.floor * 0.5)); }
    }
  }

  for (let i = Combat.bullets.length - 1; i >= 0; i--) {
    const b = Combat.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || World.isWall(b.x, b.y)) { Combat.bullets.splice(i, 1); continue; }
    if (b.fromPlayer) {
      for (const e of Combat.enemies) {
        if (!e.isDemonNPC && Math.hypot(e.x - b.x, (e.y - b.y) * 1.55) < e.r + 4.8) { Combat.damageEnemy(e, b.dmg, Math.atan2(b.vy, b.vx)); Combat.bullets.splice(i, 1); break; }
      }
    } else if (Math.hypot(Player.x - b.x, (Player.y - b.y) * 1.55) < 2.2) { Combat.hurtPlayer(b.dmg); Combat.bullets.splice(i, 1); }
  }

  for (let i = Combat.particles.length - 1; i >= 0; i--) { const p = Combat.particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) Combat.particles.splice(i, 1); }
  for (let i = World.toasts.length - 1; i >= 0; i--) { World.toasts[i].t -= dt; if (World.toasts[i].t <= 0) World.toasts.splice(i, 1); }

  updateHUD();
  minimapTimer -= dt;
  if (minimapTimer <= 0) { minimapTimer = 0.2; updateMinimap(); }
}

function renderDemonDialog(txt) {
  const words = txt.split(" "), lines = ["", "", "", ""]; let cur = 0;
  for (const w of words) { if ((lines[cur] + w).length > 52 && cur < 3) cur++; lines[cur] += (lines[cur] ? " " : "") + w; }
  document.getElementById("dialog-box").innerText =
    `╔══════════════════════════════════════════════════════╗\n║  В Л А Д Ы К А   Б Е З Д Н Ы :                       ║\n╟──────────────────────────────────────────────────────╢\n` +
    `║ ${lines[0].padEnd(52, " ")} ║\n║ ${lines[1].padEnd(52, " ")} ║\n║ ${lines[2].padEnd(52, " ")} ║\n║ ${lines[3].padEnd(52, " ")} ║\n╚══════════════════════════════════════════════════════╝`;
}

function updateBossAI(b, dist, ang, dt) {
  const enraged = b.hp < b.maxHp * 0.5;
  World.moveWithSlide(b, Math.cos(ang) * (enraged ? 11 : 8) * dt, Math.sin(ang) * (enraged ? 7.2 : 5.2) * dt, b.r);
  if (dist < b.r + 2.5) Combat.hurtPlayer(20 + Math.floor(World.floor * 0.25));
  b.spiralAng = (b.spiralAng || 0) + dt * (enraged ? 2.6 : 1.8);
  if (b.phase === 1 && Math.floor(b.timer * 10) !== Math.floor((b.timer + dt) * 10)) {
    const arms = enraged ? 4 : 3;
    for (let k = 0; k < arms; k++) {
      const a = b.spiralAng + (Math.PI * 2 * k) / arms;
      Combat.bullets.push({ fromPlayer: false, x: b.x, y: b.y, vx: Math.cos(a) * 32, vy: Math.sin(a) * 21, dmg: 14 + Math.floor(World.floor * 0.2), life: 3.2, ch: "◈", col: "#ffd740" });
    }
  }
  if (b.timer <= 0) {
    b.timer = enraged ? 2.1 : 2.7; b.phase = (b.phase + 1) % 4;
    if (b.phase === 0) {
      const total = 24, gap = Math.floor(Math.random() * total);
      for (let i = 0; i < total; i++) {
        if (Math.abs(i - gap) <= 1) continue;
        const a = (Math.PI * 2 * i) / total;
        Combat.bullets.push({ fromPlayer: false, x: b.x, y: b.y, vx: Math.cos(a) * 29, vy: Math.sin(a) * 19, dmg: 16 + Math.floor(World.floor * 0.2), life: 3.4, ch: "●", col: "#ff1744" });
      }
    } else if (b.phase === 2) {
      for (let k = 0; k < (enraged ? 6 : 4); k++) {
        const zx = Player.x + (Math.random() - 0.5) * 26, zy = Player.y + (Math.random() - 0.5) * 16;
        Combat.addWarning("circle", { x: zx, y: zy, r: 5.5 }, 0.85, () => {
          if (Math.hypot(Player.x - zx, (Player.y - zy) * 1.5) <= 5.6) Combat.hurtPlayer(20 + Math.floor(World.floor * 0.25));
        });
      }
    } else if (b.phase === 3) {
      const tx = Player.x, ty = Player.y;
      Combat.addWarning("line", { x1: b.x, y1: b.y, x2: tx, y2: ty }, 0.75, () => {
        const a = Math.atan2(ty - b.y, tx - b.x); b.vx = Math.cos(a) * 76; b.vy = Math.sin(a) * 48;
      });
    }
  }
}

function makeBars(ratio, maxBars = 8) {
  const filled = Math.max(0, Math.min(maxBars, Math.round(ratio * maxBars)));
  return "|".repeat(filled) + "·".repeat(maxBars - filled);
}

let lastHudHtml = "";
function updateHUD() {
  const topTitle = `эт.${String(World.floor).padStart(2, "0")}/${World.maxFloors} | $: ${Player.gold}`.padEnd(26, " ");
  const hpLine = `${`♥ : ${Math.ceil(Player.hp)}/${Player.maxHp}`.padEnd(14, " ")}[${makeBars(Player.hp / Player.maxHp, 10)}]`.padEnd(26, " ");
  const dashRem = Player.dashCd <= 0 ? 10 : Math.max(0, Math.round((1 - Player.dashCd / Player.dashMaxCd) * 10));
  const dashLine = `${`рывок: ${dashRem}/10`.padEnd(14, " ")}[${makeBars(dashRem / 10, 10)}]`.padEnd(26, " ");
  const ultNames = { ult_nova: "Ульта:КОЛЬЦО", ult_meteor: "Ульта:МЕТЕОР", ult_dash: "Ульта:ПРОРЫВ" };
  const ultLeft = (!Player.ultType ? "Ульта:" : ultNames[Player.ultType]).padEnd(14, " ");
  const ultBar = !Player.ultType ? "НЕТ         " : `[${makeBars(Player.ultCd <= 0 ? 1 : 1 - (Player.ultCd / Player.ultMaxCd), 10)}]`;
  const xpLine = `Ур.${Player.lvl}: [${makeBars(Player.xp / Player.nextXp, 6)}] ATK:${Combat.getCalculatedDamage()}`.padEnd(26, " ");

  const newHtml = `╔════════════════════════════╗\n║ <span style="color:#ffd700">${topTitle}</span> ║\n║ <span style="color:#ff5252">${hpLine}</span> ║\n` +
    `║ <span style="color:#00e5ff">${dashLine}</span> ║\n║ <span style="color:#c084fc">${(ultLeft + ultBar).padEnd(26, " ")}</span> ║\n║ <span style="color:#4af626">${xpLine}</span> ║\n╚════════════════════════════╝`;
  if (newHtml !== lastHudHtml) { lastHudHtml = newHtml; document.getElementById("hud-main").innerHTML = newHtml; }

  const boss = Combat.enemies.find(e => e.isBoss), bossBox = document.getElementById("boss-hud");
  if (boss) {
    bossBox.style.display = "block";
    const bName = boss.name.padStart(Math.floor((34 + boss.name.length) / 2), " ").padEnd(34, " ");
    bossBox.innerHTML = `╔════════════════════════════════════╗\n║ <span style="color:#ffd740">${bName}</span> ║\n║ <span style="color:${boss.hp < boss.maxHp * 0.5 ? "#e040fb" : "#ff1744"}">[${makeBars(boss.hp / boss.maxHp, 32)}]</span> ║\n╚════════════════════════════════════╝`;
  } else bossBox.style.display = "none";

  document.getElementById("toast").innerHTML = World.toasts.map(t => `<div style="color:${t.col}">${t.txt}</div>`).join("");
}

function updateMinimap() {
  const box = document.getElementById("minimap-box");
  if (World.floor > World.maxFloors || GameState.mode !== "playing") { box.style.display = "none"; return; }
  box.style.display = "block";
  const mmW = 34, mmH = 19, stepX = MW / mmW, stepY = MH / mmH;
  const px = Math.floor(Player.x / stepX), py = Math.floor(Player.y / stepY);
  let out = `┌${"─".repeat(mmW)}┐\n`;
  for (let y = 0; y < mmH; y++) {
    let row = "│";
    for (let x = 0; x < mmW; x++) {
      if (x === px && y === py) { row += `<span style="color:#4af626">@</span>`; continue; }
      const wx = Math.floor((x + 0.5) * stepX), wy = Math.floor((y + 0.5) * stepY);
      const pk = World.pickups.find(p => Math.floor(p.x / stepX) === x && Math.floor(p.y / stepY) === y);
if (pk && World.explored[wy] && World.explored[wy][wx]) { row += pk.type === "portal" ? `<span style="color:#00e5ff">▼</span>` : `<span style="color:#ffd700">$</span>`; continue; }
      const en = Combat.enemies.find(e => !e.isDemonNPC && Math.floor(e.x / stepX) === x && Math.floor(e.y / stepY) === y);
      if (en && Math.hypot(en.x - Player.x, en.y - Player.y) < 52) { row += `<span style="color:#ff5252">${en.isBoss ? "B" : "·"}</span>`; continue; }
      row += (!World.explored[wy] || !World.explored[wy][wx]) ? " " : (World.grid[wy][wx] === 1 ? `<span style="color:#334155">▒</span>` : `<span style="color:#1e293b">.</span>`);
    }
    out += row + "│\n";
  }
  box.innerHTML = out + `└${"─".repeat(mmW)}┘`;
}

function triggerDash() {
  Sound.init();
  if (Player.dashCd <= 0 && !Combat.paused && !Combat.gameOver && (GameState.mode === "playing" || GameState.mode === "corridor")) {
    if (Player.classId === "vampire") {
      if (Player.hp <= 5) { World.addToast("Недостаточно крови (HP) для рывка!", "#ff1744"); return; }
      Player.hp -= 4;
    }
    const len = Math.hypot(Input.mx, Input.my);
    if (len > 0.1) { Player.dashX = Input.mx / len; Player.dashY = Input.my / len; }
    else { Player.dashX = Math.cos(Player.angle); Player.dashY = Math.sin(Player.angle); }
    Player.dashTime = 0.16; Player.parryWindow = 0.24; Player.dashCd = Player.dashMaxCd;
    Sound.sfxDash();
  }
}

function restartAll() { startRealGame(selectedClassId, World.mode); }
function openPauseMenu() {
  if (GameState.mode !== "playing" && GameState.mode !== "corridor") return;
  const pm = document.getElementById("pause-modal"); if (!pm) return;
  Combat.paused = true; pm.style.display = "flex";
  document.getElementById("pause-main").style.display = "flex";
  document.getElementById("pause-settings").style.display = "none";
  syncSoundButtons();
}
function closePauseMenu() {
  const pm = document.getElementById("pause-modal"); if (pm) pm.style.display = "none";
  if (document.getElementById("modal").style.display !== "flex") Combat.paused = false;
}
function showDeathScreen() {
  Input.keys = {};
  Input.mx = 0; Input.my = 0; Input.attacking = false;

  let dm = document.getElementById("death-modal");
  if (!dm) {
    dm = document.createElement("div");
    dm.id = "death-modal";
    dm.style.cssText = "position:fixed;inset:0;z-index:65;background:rgba(4,5,8,0.92);display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;";
    document.body.appendChild(dm);
  }
  const cls = CLASSES.find(c => c.id === Player.classId);
  const meta = SaveSystem.getMeta();
  const mins = Math.floor((Player.runTime || 0) / 60);
  const secs = String(Math.floor((Player.runTime || 0) % 60)).padStart(2, "0");
  const modeStr = World.mode === "fast" ? "БЫСТРЫЙ (20 ЭТ.)" : "ОБЫЧНЫЙ (100 ЭТ.)";

  const row = (lbl, val) => {
    const left = `  ${lbl}:`.padEnd(23, " ");
    const right = `${val}  `.padStart(19, " ");
    return `║${left}${right}║`;
  };

  const board =
    `╔══════════════════════════════════════════╗\n` +
    `║        [X]   В Ы   П О Г И Б Л И   [X]   ║\n` +
    `╠══════════════════════════════════════════╣\n` +
    `${row("ГЕРОЙ", cls ? cls.name : "СТРАННИК")}\n` +
    `${row("РЕЖИМ", modeStr)}\n` +
    `${row("ПРОЙДЕНО ЭТАЖЕЙ", `${World.floor} / ${World.maxFloors}`)}\n` +
    `${row("ЛИЧНЫЙ РЕКОРД", `${meta.bestFloor} ЭТ.`)}\n` +
    `╟──────────────────────────────────────────╢\n` +
    `${row("УРОВЕНЬ ГЕРОЯ", Player.lvl)}\n` +
    `${row("ПОВЕРЖЕНО ВРАГОВ", Player.kills)}\n` +
    `${row("МАКСИМАЛЬНЫЙ УДАР", Player.maxHit || Player.dmg)}\n` +
    `${row("НАКОПЛЕНО ЗОЛОТА", `${Player.gold}$`)}\n` +
    `${row("ВРЕМЯ ЗАБЕГА", `${mins}:${secs}`)}\n` +
    `╚══════════════════════════════════════════╝`;

  dm.innerHTML = `
    <pre style="color:#ff5252;font-size:clamp(12px,1.4vw,17px);line-height:1.25;white-space:pre;">${board}</pre>
    <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;">
      <button id="d-retry" class="ascii-btn">╔══════════════════════════╗\n║     ►  З А Н О В О  [R]  ║\n╚══════════════════════════╝</button>
      <button id="d-menu" class="ascii-btn">╔══════════════════════════╗\n║    ◄ В  Г Л А В Н О Е    ║\n╚══════════════════════════╝</button>
    </div>
  `;
  dm.style.display = "flex";
  document.getElementById("d-retry").onclick = () => { dm.style.display = "none"; restartAll(); };
  document.getElementById("d-menu").onclick = () => { dm.style.display = "none"; exitToMainMenu(); };
}

function exitToMainMenu() {
  Combat.paused = false; Combat.gameOver = false; GameState.mode = "menu";
  ["pause-modal", "modal", "death-modal", "dialog-box", "btn-skip", "left-panel", "boss-hud", "minimap-box"].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = "none"; });
  setControlsVisible(false);
  document.getElementById("menu-overlay").style.display = "flex";
  showMenuScreen("menu-main"); syncSoundButtons();
}
function syncSoundButtons() {
  const txt = Sound.muted ? "╔══════════════════════════════╗\n║      З В У К :  В Ы К Л      ║\n╚══════════════════════════════╝" : "╔══════════════════════════════╗\n║       З В У К :   В К Л      ║\n╚══════════════════════════════╝";
  ["m-sound", "p-sound"].forEach(id => { const el = document.getElementById(id); if (el) el.innerText = txt; });
}
function bindClick(id, fn) { const el = document.getElementById(id); if (el) { el.onclick = fn; el.onmouseenter = () => { Sound.init(); Sound.sfxHover(); }; } }

bindClick("dev-pc", () => { Sound.init(); setDeviceMode(false); showMenuScreen("menu-main"); });
bindClick("dev-mob", () => { Sound.init(); setDeviceMode(true); toggleFullscreen(); showMenuScreen("menu-main"); });
bindClick("m-play", () => { Sound.init(); showMenuScreen("menu-mode"); });
bindClick("m-opts", () => { Sound.init(); showMenuScreen("menu-settings"); });
bindClick("m-quit", () => { Sound.init(); window.close(); World.addToast("Закройте вкладку браузера для выхода", "#94a3b8"); });
bindClick("m-back", () => showMenuScreen("menu-main"));
bindClick("mode-back", () => showMenuScreen("menu-main"));
bindClick("class-back", () => showMenuScreen("menu-mode"));
bindClick("mode-continue", () => { Sound.init(); const run = SaveSystem.loadRun(); if (run) startRealGame(run.player.classId, "normal", run); });
bindClick("mode-new", () => { Sound.init(); selectedModeForClass = "normal"; showMenuScreen("menu-classes"); });
bindClick("mode-fast", () => { Sound.init(); selectedModeForClass = "fast"; showMenuScreen("menu-classes"); });

bindClick("btn-pause", () => { Sound.init(); openPauseMenu(); });
bindClick("m-sound", () => { Sound.init(); Sound.toggleMute(); syncSoundButtons(); });
bindClick("m-full", () => { Sound.init(); toggleFullscreen(); });
bindClick("btn-skip", () => { Sound.init(); startRealGame(selectedClassId, World.mode); });
bindClick("p-resume", () => closePauseMenu());
bindClick("p-opts", () => { document.getElementById("pause-main").style.display = "none"; document.getElementById("pause-settings").style.display = "flex"; });
bindClick("p-back", () => { document.getElementById("pause-settings").style.display = "none"; document.getElementById("pause-main").style.display = "flex"; });
bindClick("m-dev-toggle", () => { Sound.init(); setDeviceMode(!isMobileMode); });
bindClick("p-dev-toggle", () => { Sound.init(); setDeviceMode(!isMobileMode); });
bindClick("m-gfx-toggle", () => { Sound.init(); setGraphicsMode(!isHDMode); });
bindClick("p-gfx-toggle", () => { Sound.init(); setGraphicsMode(!isHDMode); });
bindClick("p-sound", () => { Sound.init(); Sound.toggleMute(); syncSoundButtons(); });
bindClick("p-full", () => { Sound.init(); toggleFullscreen(); });
bindClick("p-exit", () => exitToMainMenu());


function syncKeys() {
  Input.mx = (Input.keys["KeyD"] || Input.keys["ArrowRight"] ? 1 : 0) - (Input.keys["KeyA"] || Input.keys["ArrowLeft"] ? 1 : 0);
  Input.my = (Input.keys["KeyS"] || Input.keys["ArrowDown"] ? 1 : 0) - (Input.keys["KeyW"] || Input.keys["ArrowUp"] ? 1 : 0);
}

window.addEventListener("keydown", e => {
  Sound.init();
  Input.keys[e.code] = true;
  syncKeys();
  if (e.code === "Escape") { const pm = document.getElementById("pause-modal"); if (pm) pm.style.display === "flex" ? closePauseMenu() : openPauseMenu(); }
  if (e.code === "Space" && ["falling", "corridor", "biome_banner"].includes(GameState.mode)) { e.preventDefault(); startRealGame(selectedClassId, World.mode); return; }
  if (Combat.paused && ["Digit1", "Digit2", "Digit3"].includes(e.code)) { const cards = document.querySelectorAll(".ascii-card"); const idx = Number(e.code.slice(-1)) - 1; if (cards[idx]) cards[idx].click(); }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") { e.preventDefault(); triggerDash(); }
  if (e.code === "KeyR") {
    if (Combat.gameOver) { const dm = document.getElementById("death-modal"); if (dm) dm.style.display = "none"; restartAll(); }
    else if (World.floor > World.maxFloors) exitToMainMenu();
  }
});

window.addEventListener("keyup", e => {
  Input.keys[e.code] = false;
  syncKeys();
});

window.addEventListener("blur", () => {
  Input.keys = {};
  Input.mx = 0; Input.my = 0; Input.attacking = false;
});

const cvs = document.getElementById("game");
cvs.addEventListener("mousemove", e => { Player.angle = Math.atan2((e.clientY - window.innerHeight / 2) * 1.48, e.clientX - window.innerWidth / 2); });
cvs.addEventListener("mousedown", e => {
  Sound.init();
  if (GameState.mode !== "playing" && GameState.mode !== "corridor") return;
  if (e.target.closest("button") || e.target.closest(".joy-zone")) return;
if (Combat.gameOver) return; if (World.floor > World.maxFloors) { exitToMainMenu(); return; }  if (e.button === 0) Input.attacking = true;
  if (e.button === 2 && GameState.mode === "playing") Combat.useUlt();
});
window.addEventListener("mouseup", () => { Input.attacking = false; });
cvs.addEventListener("contextmenu", e => e.preventDefault());

const btnDash = document.getElementById("btn-dash"); if (btnDash) { btnDash.addEventListener("touchstart", e => { e.preventDefault(); triggerDash(); }); btnDash.addEventListener("mousedown", e => { e.stopPropagation(); triggerDash(); }); }
const btnUlt = document.getElementById("btn-ult"); if (btnUlt) { btnUlt.addEventListener("touchstart", e => { e.preventDefault(); Combat.useUlt(); }); btnUlt.addEventListener("mousedown", e => { e.stopPropagation(); Combat.useUlt(); }); }

function setupJoy(zoneId, knobId, isRight) {
  const zone = document.getElementById(zoneId), knob = document.getElementById(knobId); if (!zone || !knob) return;
  let tid = null;
  zone.addEventListener("touchstart", e => { e.preventDefault(); Sound.init(); if (Combat.gameOver || World.floor > World.maxFloors) { exitToMainMenu(); return; } const t = e.changedTouches.item(0); tid = t.identifier; move(t); });
  zone.addEventListener("touchmove", e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === tid) move(t); });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === tid) { tid = null; knob.style.transform = "translate(0,0)"; if (isRight) Input.attacking = false; else { Input.mx = 0; Input.my = 0; } } };
  zone.addEventListener("touchend", end); zone.addEventListener("touchcancel", end);
  function move(t) {
    const r = zone.getBoundingClientRect(), dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
    const dist = Math.min(38, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;
    if (isRight) { Player.angle = ang; Input.attacking = true; } else { Input.mx = Math.cos(ang) * (dist / 38); Input.my = Math.sin(ang) * (dist / 38); }
  }
}
setupJoy("joy-left", "knob-left", false); setupJoy("joy-right", "knob-right", true);

Render.init();
let prevTime = performance.now();
function gameLoop(now) {
  try {
    const dt = Math.min(0.05, (now - prevTime) / 1000); prevTime = now;
    updateGame(dt); Render.draw(dt, finalTimer); requestAnimationFrame(gameLoop);
  } catch (err) {
    const b = document.getElementById("err-box"); b.style.display = "block"; b.innerText = "ОШИБКА:\n" + err.message + "\n\n" + err.stack;
  }
}
requestAnimationFrame(gameLoop);
