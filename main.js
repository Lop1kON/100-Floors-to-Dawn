const Input = { mx: 0, my: 0, attacking: false, keys: {} };
let finalTimer = 0;
let minimapTimer = 0;

const GameState = {
  mode: "menu",
  timer: 0,
  dialogStarted: false,
  dialogChars: 0,
  dialogDoneTimer: 0,
  fullText: "«Низвергнутый... Твои грехи привели тебя в самую утробу бездны. Искупление не даруется даром: чтобы вновь узреть свет рассвета, тебе предстоит пройти сквозь двадцать кругов настоящего АДА.»"
};

function setControlsVisible(show) {
  const disp = show ? "flex" : "none";
  const btnDisp = show ? "block" : "none";
  document.getElementById("joy-left").style.display = disp;
  document.getElementById("joy-right").style.display = disp;
  document.getElementById("btn-dash").style.display = btnDisp;
  document.getElementById("btn-ult").style.display = btnDisp;
}

function toggleFullscreen() {
  const docEl = document.documentElement;
  const isFull = document.fullscreenElement || document.webkitFullscreenElement;
  if (!isFull) {
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
    if (req) {
      req.call(docEl).then(() => {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock("landscape").catch(() => {});
        }
      }).catch(() => {});
    }
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
    if (exit) exit.call(document);
  }
}

function startIntroSequence() {
  Sound.init();
  document.getElementById("menu-overlay").style.display = "none";
  document.getElementById("btn-skip").style.display = "block";
  GameState.mode = "falling";
  GameState.timer = 0;
  GameState.dialogStarted = false;
  GameState.dialogChars = 0;
  GameState.dialogDoneTimer = 0;
  Sound.playNoise(2.6, 0.08);
}

function enterCorridor() {
  GameState.mode = "corridor";
  GameState.timer = 0;
  Sound.sfxThud();
  World.floor = 0;
  World.generateIntroCorridor();
  Render.camX = Player.x;
  Render.camY = Player.y - 10;
  document.getElementById("left-panel").style.display = "flex";
  setControlsVisible(true);
}

function startRealGame() {
  GameState.mode = "playing";
  document.getElementById("menu-overlay").style.display = "none";
  document.getElementById("dialog-box").style.display = "none";
  document.getElementById("btn-skip").style.display = "none";
  document.getElementById("left-panel").style.display = "flex";
  document.getElementById("minimap-box").style.display = "block";
  setControlsVisible(true);

  World.floor = 1;
  Combat.gameOver = false;
  Combat.paused = false;
  Player.reset();
  Sound.sfxPerk();
  World.generate();
  Render.camX = Player.x;
  Render.camY = Player.y;
}

function updateGame(dt) {
  if (GameState.mode === "menu") return;
  if (GameState.mode === "falling") {
    GameState.timer += dt;
    if (GameState.timer >= 2.8) enterCorridor();
    return;
  }
  if (GameState.mode === "hell_word") {
    GameState.timer += dt;
    if (GameState.timer >= 2.2) startRealGame();
    return;
  }
  if (Combat.paused || Combat.gameOver) return;

  const isCorridor = (GameState.mode === "corridor");
  const hasCombat = !isCorridor && Combat.enemies.some(e => Math.hypot(e.x - Player.x, e.y - Player.y) < 42);
  const isBoss = (World.floor === 10 || World.floor === 20);
  const isEnding = (World.floor === 21);
  if (!isCorridor) Sound.update(dt, hasCombat, isBoss, isEnding);
  if (isEnding) { finalTimer += dt; return; }

  if (Player.atkCd > 0) Player.atkCd -= dt;
  if (Player.swingTimer > 0) Player.swingTimer -= dt;
  if (Player.dashCd > 0) Player.dashCd -= dt;
  if (Player.dashTime > 0) Player.dashTime -= dt;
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
  if (!isCorridor && Input.attacking) Combat.swingSword();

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
        const cur = Math.floor(GameState.dialogChars);
        if (cur > prev && cur % 2 === 0) Sound.sfxDemon();
      } else {
        GameState.dialogDoneTimer += dt;
        if (GameState.dialogDoneTimer >= 1.5) {
          box.style.display = "none";
          document.getElementById("left-panel").style.display = "none";
          setControlsVisible(false);
          GameState.mode = "hell_word";
          GameState.timer = 0;
          Sound.sfxThud();
        }
      }
      renderDemonDialog(GameState.fullText.slice(0, Math.floor(GameState.dialogChars)));
    }
    return;
  }

  for (let i = Combat.orbs.length - 1; i >= 0; i--) {
    const o = Combat.orbs[i];
    const d = Math.hypot(Player.x - o.x, (Player.y - o.y) * 1.5);
    if (d < 18) {
      const a = Math.atan2(Player.y - o.y, Player.x - o.x);
      o.x += Math.cos(a) * 38 * dt; o.y += Math.sin(a) * 25 * dt;
    }
    if (d < 2.6) { Player.gainXp(o.val); Combat.orbs.splice(i, 1); }
  }

  for (let i = World.pickups.length - 1; i >= 0; i--) {
    const p = World.pickups[i];
    if (Math.hypot(p.x - Player.x, (p.y - Player.y) * 1.5) < 4.2) {
            if (p.type === "potion") {
        const heal = Math.round(Player.maxHp * 0.30);
        Player.hp = Math.min(Player.maxHp, Player.hp + heal);
        World.addToast(`♥ Зелье исцеления (+${heal} HP / 30%)`, "#ff4081");

        World.pickups.splice(i, 1);
      } else if (p.type === "chest") { World.pickups.splice(i, 1); Combat.openModal("chest"); }
      else if (p.type === "altar") { World.pickups.splice(i, 1); Combat.openModal("altar"); }
      else if (p.type === "portal") {
        World.floor++;
        if (World.floor === 21) finalTimer = 0;
        else { World.generate(); Render.camX = Player.x; Render.camY = Player.y; }
        return;
      }
    }
  }

  for (let i = Combat.warnings.length - 1; i >= 0; i--) {
    const w = Combat.warnings[i];
    w.timer -= dt;
    if (w.timer <= 0) { w.onTrigger(); Combat.warnings.splice(i, 1); }
  }

  for (let i = Combat.enemies.length - 1; i >= 0; i--) {
    const e = Combat.enemies[i];
    if (e.isDemonNPC) continue;
    if (e.hurt > 0) e.hurt -= dt;
    if (e.burn > 0) { e.burn -= dt; e.hp -= (8 + World.floor) * dt; }
    if (e.hp <= 0) {
      if (e.isBoss && !World.pickups.some(p => p.type === "portal")) {
        const px = Math.floor(MW / 2), py = Math.floor(MH / 2);
        World.carveEllipse(px, py, 12, 8);
        World.addToast(`★ ${e.name} ПОВЕРЖЕН! Портал открыт в центре зала!`, "#4af626");
        World.pickups.push({ type: "portal", x: px, y: py });
      }
      Combat.enemies.splice(i, 1);
      continue;
    }

    World.moveWithSlide(e, e.vx * dt, e.vy * dt, e.r);
    e.vx *= Math.pow(0.04, dt); e.vy *= Math.pow(0.04, dt);

    const dx = Player.x - e.x, dy = Player.y - e.y;
    const dist = Math.hypot(dx, dy * 1.5), ang = Math.atan2(dy, dx);
    if (Math.abs(dx) > 0.2) e.facing = Math.sign(dx);
    e.timer -= dt;

    if (e.isBoss) { updateBossAI(e, dist, ang, dt); continue; }
    if (dist > 54) continue;

    if (e.kind === "zorg") {
      if (dist > 20) World.moveWithSlide(e, Math.cos(ang) * 10 * dt, Math.sin(ang) * 6.5 * dt, e.r);
      else if (dist < 11) World.moveWithSlide(e, -Math.cos(ang) * 8 * dt, -Math.sin(ang) * 5 * dt, e.r);
      if (e.timer <= 0) {
        e.timer = e.elite ? 2.2 : 2.8;
        const shotAng = ang;
        Combat.addWarning("cone", { x: e.x, y: e.y, ang: shotAng, r: 24 }, 0.78, () => {
          for (let s = -2; s <= 2; s++) {
            const a = shotAng + s * 0.21;
            Combat.bullets.push({ fromPlayer: false, x: e.x, y: e.y, vx: Math.cos(a) * 36, vy: Math.sin(a) * 23, dmg: 11 + Math.floor(World.floor * 0.6), life: 1.4, ch: "●", col: "#ff9100" });
          }
        });
      }
    } else if (e.kind === "slower") {
      World.moveWithSlide(e, Math.cos(ang) * 20 * dt, Math.sin(ang) * 13 * dt, e.r);
      if (dist < e.r + 2.1) {
        e.hp = 0; Player.slowTimer = 2.6;
        Combat.hurtPlayer(8 + Math.floor(World.floor * 0.5));
        World.addToast("❄ ВЫ ЗАМЕДЛЕНЫ! (-50% скорости)", "#00e5ff");
        for (let k = 0; k < 14; k++) {
          const a = (Math.PI * 2 * k) / 14;
          Combat.particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 24, vy: Math.sin(a) * 15, life: 0.45, ch: "❄", col: "#00e5ff" });
        }
      }
        } else if (e.kind === "bomber") {
      if (e.state !== "primed") {
        World.moveWithSlide(e, Math.cos(ang) * 33 * dt, Math.sin(ang) * 21.5 * dt, e.r);
        if (dist < 8.2) {
          e.state = "primed";
          const bx = e.x, by = e.y;
          Combat.addWarning("circle", { x: bx, y: by, r: 7.8 }, 0.42, () => {
            e.hp = 0;
            Sound.sfxThud();
            for (let k = 0; k < 18; k++) {
              const a = Math.random() * Math.PI * 2;
              Combat.particles.push({ x: bx, y: by, vx: Math.cos(a) * 36, vy: Math.sin(a) * 22, life: 0.42, ch: "*", col: "#ffea00" });
            }
                        if (Math.hypot(Player.x - bx, (Player.y - by) * 1.55) <= 7.9) {
              const pct = Math.min(0.85, 0.50 + Math.max(0, World.floor - 1) * (0.30 / 18));
              Combat.hurtPlayer(Math.round(Player.maxHp * pct));
            }

          });
        }
      }
    } else if (e.kind === "assassin") {
      if (e.state === "striking") continue;
      World.moveWithSlide(e, Math.cos(ang) * 18 * dt, Math.sin(ang) * 11.5 * dt, e.r);
      if (dist < 22 && e.timer <= 0) {
        e.timer = 3.4;
        for (let k = 0; k < 8; k++) {
          Combat.particles.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 10, life: 0.3, ch: "~", col: "#b388ff" });
        }
        const bx = Player.x - Math.cos(Player.angle) * 7.5;
        const by = Player.y - Math.sin(Player.angle) * 5.0;
        if (!World.collidesWall(bx, by, 1.5)) { e.x = bx; e.y = by; }

        e.state = "striking";
        const tx = Player.x, ty = Player.y;
        Combat.addWarning("line", { x1: e.x, y1: e.y, x2: tx, y2: ty }, 0.35, () => {
          e.state = "idle";
          const strikeAng = Math.atan2(ty - e.y, tx - e.x);
          e.vx = Math.cos(strikeAng) * 55;
          e.vy = Math.sin(strikeAng) * 35;
          if (Math.hypot(Player.x - e.x, (Player.y - e.y) * 1.5) < 8.5) {
            Combat.hurtPlayer(15 + Math.floor(World.floor * 0.8));
          }
        });
      } else if (dist < e.r + 2.2 && e.timer <= 1.5) {
        e.timer = 2.2;
        Combat.hurtPlayer(13 + Math.floor(World.floor * 0.7));
      }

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
      if (dist > 22) World.moveWithSlide(e, Math.cos(ang) * 11 * dt, Math.sin(ang) * 7 * dt, e.r);
      if (e.timer <= 0) {
        e.timer = e.elite ? 1.9 : 2.5;
        const tx = Player.x, ty = Player.y;
        Combat.addWarning("line", { x1: e.x, y1: e.y, x2: tx, y2: ty }, 0.72, () => {
          const a = Math.atan2(ty - e.y, tx - e.x);
          Combat.bullets.push({ fromPlayer: false, x: e.x, y: e.y, vx: Math.cos(a) * 42, vy: Math.sin(a) * 27, dmg: 14 + Math.floor(World.floor * 0.6), life: 2.2, ch: "●", col: "#e040fb" });
        });
      }
    } else {
      const baseSpd = e.kind === "shield" ? 9.5 : (e.kind === "assassin" || e.isMinion ? 18 : 13.5);
      const mSpd = baseSpd * (e.elite ? 1.2 : 1);
      World.moveWithSlide(e, Math.cos(ang) * mSpd * dt, Math.sin(ang) * mSpd * 0.65 * dt, e.r);
      if (dist < e.r + 2.2 && e.timer <= 0) { e.timer = 1.0; Combat.hurtPlayer(12 + Math.floor(World.floor * 0.8)); }
    }
  }

  for (let i = Combat.bullets.length - 1; i >= 0; i--) {
    const b = Combat.bullets[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || World.isWall(b.x, b.y)) { Combat.bullets.splice(i, 1); continue; }
    if (b.fromPlayer) {
      for (const e of Combat.enemies) {
        if (Math.hypot(e.x - b.x, (e.y - b.y) * 1.55) < e.r + 4.8) {
          Combat.damageEnemy(e, b.dmg, Math.atan2(b.vy, b.vx));
          Combat.bullets.splice(i, 1); break;
        }
      }
    } else if (Math.hypot(Player.x - b.x, (Player.y - b.y) * 1.55) < 2.2) {
      Combat.hurtPlayer(b.dmg); Combat.bullets.splice(i, 1);
    }
  }

  for (let i = Combat.particles.length - 1; i >= 0; i--) {
    const p = Combat.particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.life <= 0) Combat.particles.splice(i, 1);
  }
  for (let i = World.toasts.length - 1; i >= 0; i--) {
    World.toasts[i].t -= dt;
    if (World.toasts[i].t <= 0) World.toasts.splice(i, 1);
  }

  updateHUD();
  minimapTimer -= dt;
  if (minimapTimer <= 0) { minimapTimer = 0.2; updateMinimap(); }
}

function renderDemonDialog(txt) {
  const words = txt.split(" ");
  const lines = ["", "", "", ""];
  let cur = 0;
  for (const w of words) {
    if ((lines[cur] + w).length > 52 && cur < 3) cur++;
    lines[cur] += (lines[cur] ? " " : "") + w;
  }
  document.getElementById("dialog-box").innerText =
    `╔══════════════════════════════════════════════════════╗\n` +
    `║  В Л А Д Ы К А   Б Е З Д Н Ы :                       ║\n` +
    `╟──────────────────────────────────────────────────────╢\n` +
    `║ ${lines[0].padEnd(52, " ")} ║\n` +
    `║ ${lines[1].padEnd(52, " ")} ║\n` +
    `║ ${lines[2].padEnd(52, " ")} ║\n` +
    `║ ${lines[3].padEnd(52, " ")} ║\n` +
    `╚══════════════════════════════════════════════════════╝`;
}

function updateBossAI(b, dist, ang, dt) {
  const enraged = b.isFinalBoss && b.hp < b.maxHp * 0.5;
  const spd = enraged ? 11 : 8;
  World.moveWithSlide(b, Math.cos(ang) * spd * dt, Math.sin(ang) * spd * 0.65 * dt, b.r);
  if (dist < b.r + 2.5) Combat.hurtPlayer(20);

  b.spiralAng = (b.spiralAng || 0) + dt * (enraged ? 2.6 : 1.8);
  if (b.phase === 1 && Math.floor(b.timer * 10) !== Math.floor((b.timer + dt) * 10)) {
    const arms = enraged ? 4 : 3;
    for (let k = 0; k < arms; k++) {
      const a = b.spiralAng + (Math.PI * 2 * k) / arms;
      Combat.bullets.push({ fromPlayer: false, x: b.x, y: b.y, vx: Math.cos(a) * 32, vy: Math.sin(a) * 21, dmg: 14, life: 3.2, ch: "◈", col: "#ffd740" });
    }
  }

  if (b.timer <= 0) {
    b.timer = enraged ? 2.1 : 2.7;
    b.phase = (b.phase + 1) % 4;
    if (b.phase === 0) {
      const total = 24, gap = Math.floor(Math.random() * total);
      for (let i = 0; i < total; i++) {
        if (Math.abs(i - gap) <= 1) continue;
        const a = (Math.PI * 2 * i) / total;
        Combat.bullets.push({ fromPlayer: false, x: b.x, y: b.y, vx: Math.cos(a) * 29, vy: Math.sin(a) * 19, dmg: 16, life: 3.4, ch: "●", col: "#ff1744" });
      }
    } else if (b.phase === 2) {
      const count = enraged ? 6 : 4;
      for (let k = 0; k < count; k++) {
        const zx = Player.x + (Math.random() - 0.5) * 26, zy = Player.y + (Math.random() - 0.5) * 16;
        Combat.addWarning("circle", { x: zx, y: zy, r: 5.5 }, 0.85, () => {
          for (let a = 0; a < 8; a++) Combat.particles.push({ x: zx + (Math.random() - 0.5) * 5, y: zy, vx: 0, vy: -12, life: 0.45, ch: "▲", col: "#ff1744" });
          if (Math.hypot(Player.x - zx, (Player.y - zy) * 1.5) <= 5.6) Combat.hurtPlayer(20);
        });
      }
    } else if (b.phase === 3) {
      const tx = Player.x, ty = Player.y;
      Combat.addWarning("line", { x1: b.x, y1: b.y, x2: tx, y2: ty }, 0.75, () => {
        const a = Math.atan2(ty - b.y, tx - b.x);
        b.vx = Math.cos(a) * 76; b.vy = Math.sin(a) * 48;
      });
    }
  }
}

function makeBars(ratio, maxBars = 8) {
  const filled = Math.max(0, Math.min(maxBars, Math.round(ratio * maxBars)));
  return "|".repeat(filled) + "·".repeat(maxBars - filled);
}

function updateHUD() {
  const topTitle = `ЭТАЖ ${String(World.floor).padStart(2, "0")}/20`.padEnd(26, " ");
  const biomeLine = World.biome.name.toUpperCase().slice(0, 26).padEnd(26, " ");

  const hpLabel = `♥ HP: ${Math.ceil(Player.hp)}/${Player.maxHp}`.padEnd(15, " ");
  const hpLine = `${hpLabel}[${makeBars(Player.hp / Player.maxHp, 8)}]`.padEnd(26, " ");

  const dashRatio = Player.dashCd <= 0 ? 1 : 1 - (Player.dashCd / Player.dashMaxCd);
  const dashLine = `${"Рывок".padEnd(15, " ")}[${makeBars(dashRatio, 8)}]`.padEnd(26, " ");

  const xpLine = `Ур.${Player.lvl} [${makeBars(Player.xp / Player.nextXp, 6)}]  ATK: ${Player.dmg}`.padEnd(26, " ");

  const ultNames = { ult_nova: "Ульта: КОЛЬЦО", ult_meteor: "Ульта: МЕТЕОР", ult_dash: "Ульта: ПРОРЫВ" };
  const ultTitle = (!Player.ultType ? "Ульта" : ultNames[Player.ultType]).padEnd(15, " ");
  const ultBar = !Player.ultType ? "НЕТ" : `[${makeBars(Player.ultCd <= 0 ? 1 : 1 - (Player.ultCd / Player.ultMaxCd), 8)}]`;
  const ultLine = `${ultTitle}${ultBar}`.padEnd(26, " ");

  document.getElementById("hud-main").innerHTML =
    `╔════════════════════════════╗\n` +
    `║ <span style="color:#ffd700">${topTitle.padEnd(26, " ")}</span> ║\n` +
    `║ <span style="color:#94a3b8">${biomeLine}</span> ║\n` +
    `╟────────────────────────────╢\n` +
    `║ <span style="color:#ff5252">${hpLine}</span> ║\n` +
    `║ <span style="color:#00e5ff">${dashLine}</span> ║\n` +
    `╟────────────────────────────╢\n` +
    `║ <span style="color:#38bdf8">${xpLine}</span> ║\n` +
    `║ <span style="color:#c084fc">${ultLine}</span> ║\n` +
    `╚════════════════════════════╝`;

  const boss = Combat.enemies.find(e => e.isBoss);
  const bossBox = document.getElementById("boss-hud");
  if (boss) {
    bossBox.style.display = "block";
    const bCol = boss.hp < boss.maxHp * 0.5 ? "#e040fb" : "#ff1744";
    const bName = boss.name.padStart(Math.floor((34 + boss.name.length) / 2), " ").padEnd(34, " ");
    const bBar = `[${makeBars(boss.hp / boss.maxHp, 32)}]`;
    bossBox.innerHTML =
      `╔════════════════════════════════════╗\n` +
      `║ <span style="color:#ffd740">${bName}</span> ║\n` +
      `║ <span style="color:${bCol}">${bBar}</span> ║\n` +
      `╚════════════════════════════════════╝`;
  } else {
    bossBox.style.display = "none";
  }
  document.getElementById("toast").innerHTML = World.toasts.map(t => `<div style="color:${t.col}">${t.txt}</div>`).join("");
}

function updateMinimap() {
  const box = document.getElementById("minimap-box");
  if (World.floor === 21 || GameState.mode !== "playing") { box.style.display = "none"; return; }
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
      if (pk && World.explored[wy] && World.explored[wy][wx]) {
        if (pk.type === "portal") { row += `<span style="color:#00e5ff">▼</span>`; continue; }
        if (pk.type === "chest")  { row += `<span style="color:#ffd700">■</span>`; continue; }
        if (pk.type === "altar")  { row += `<span style="color:#ff1744">☠</span>`; continue; }
        if (pk.type === "potion") { row += `<span style="color:#ff4081">♥</span>`; continue; }
      }
      const en = Combat.enemies.find(e => Math.floor(e.x / stepX) === x && Math.floor(e.y / stepY) === y);
      if (en && Math.hypot(en.x - Player.x, en.y - Player.y) < 52) {
        row += `<span style="color:#ff5252">${en.isBoss ? "B" : "·"}</span>`; continue;
      }
      if (!World.explored[wy] || !World.explored[wy][wx]) row += " ";
      else row += World.grid[wy][wx] === 1 ? `<span style="color:#334155">▒</span>` : `<span style="color:#1e293b">.</span>`;
    }
    out += row + "│\n";
  }
  out += `└${"─".repeat(mmW)}┘`;
  box.innerHTML = out;
}

function triggerDash() {
  Sound.init();
  if (Player.dashCd <= 0 && !Combat.paused && !Combat.gameOver && (GameState.mode === "playing" || GameState.mode === "corridor")) {
    const len = Math.hypot(Input.mx, Input.my);
    if (len > 0.1) { Player.dashX = Input.mx / len; Player.dashY = Input.my / len; }
    else { Player.dashX = Math.cos(Player.angle); Player.dashY = Math.sin(Player.angle); }
    Player.dashTime = 0.16; Player.dashCd = Player.dashMaxCd;
    Sound.sfxDash();
  }
}

function restartAll() { startRealGame(); }

function openPauseMenu() {
  if (GameState.mode !== "playing" && GameState.mode !== "corridor") return;
  const pm = document.getElementById("pause-modal");
  if (!pm) return;
  Combat.paused = true;
  pm.style.display = "flex";
  document.getElementById("pause-main").style.display = "flex";
  document.getElementById("pause-settings").style.display = "none";
  syncSoundButtons();
}

function closePauseMenu() {
  const pm = document.getElementById("pause-modal");
  if (pm) pm.style.display = "none";
  if (document.getElementById("modal").style.display !== "flex") Combat.paused = false;
}

function exitToMainMenu() {
  Combat.paused = false; Combat.gameOver = false; GameState.mode = "menu";
  ["pause-modal", "modal", "dialog-box", "btn-skip", "left-panel", "boss-hud", "minimap-box"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
  setControlsVisible(false);
  document.getElementById("menu-overlay").style.display = "flex";
  document.getElementById("menu-main").style.display = "flex";
  document.getElementById("menu-settings").style.display = "none";
  syncSoundButtons();
}

function syncSoundButtons() {
  const txt = Sound.muted
    ? "╔══════════════════════════════╗\n║      З В У К :  В Ы К Л      ║\n╚══════════════════════════════╝"
    : "╔══════════════════════════════╗\n║       З В У К :   В К Л      ║\n╚══════════════════════════════╝";
  ["m-sound", "p-sound"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerText = txt;
  });
}

function bindClick(id, fn) {
  const el = document.getElementById(id);
  if (el) {
    el.onclick = fn;
    el.onmouseenter = () => { Sound.init(); Sound.sfxHover(); };
  }
}


bindClick("m-play", () => startIntroSequence());
bindClick("m-opts", () => {
  Sound.init();
  document.getElementById("menu-main").style.display = "none";
  document.getElementById("menu-settings").style.display = "flex";
});
bindClick("btn-pause", () => { Sound.init(); openPauseMenu(); });
const bp = document.getElementById("btn-pause");
if (bp) bp.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); Sound.init(); openPauseMenu(); });

bindClick("m-back", () => {
  document.getElementById("menu-settings").style.display = "none";
  document.getElementById("menu-main").style.display = "flex";
});
bindClick("m-sound", () => { Sound.init(); Sound.toggleMute(); syncSoundButtons(); });
bindClick("m-full", () => { Sound.init(); toggleFullscreen(); });
bindClick("btn-skip", () => { Sound.init(); startRealGame(); });

bindClick("p-resume", () => closePauseMenu());
bindClick("p-opts", () => {
  document.getElementById("pause-main").style.display = "none";
  document.getElementById("pause-settings").style.display = "flex";
});
bindClick("p-back", () => {
  document.getElementById("pause-settings").style.display = "none";
  document.getElementById("pause-main").style.display = "flex";
});
bindClick("p-sound", () => { Sound.init(); Sound.toggleMute(); syncSoundButtons(); });
bindClick("p-full", () => { Sound.init(); toggleFullscreen(); });
bindClick("p-exit", () => exitToMainMenu());

window.addEventListener("keydown", e => {
  Sound.init();
  Input.keys[e.code] = true;
  if (e.code === "Escape") {
    const pm = document.getElementById("pause-modal");
    if (pm) pm.style.display === "flex" ? closePauseMenu() : openPauseMenu();
  }
  if (e.code === "Space" && (GameState.mode === "falling" || GameState.mode === "corridor" || GameState.mode === "hell_word")) {
    e.preventDefault(); startRealGame(); return;
  }
  if (Combat.paused && ["Digit1", "Digit2", "Digit3"].includes(e.code)) {
    const cards = document.querySelectorAll(".card, .ascii-card");
    const idx = Number(e.code.slice(-1)) - 1;
    if (cards[idx]) cards[idx].click();
  }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") { e.preventDefault(); triggerDash(); }
  if (e.code === "KeyR" && (Combat.gameOver || World.floor === 21)) restartAll();
  syncKeys();
});
window.addEventListener("keyup", e => { Input.keys[e.code] = false; syncKeys(); });

function syncKeys() {
  Input.mx = (Input.keys["KeyD"] || Input.keys["ArrowRight"] ? 1 : 0) - (Input.keys["KeyA"] || Input.keys["ArrowLeft"] ? 1 : 0);
  Input.my = (Input.keys["KeyS"] || Input.keys["ArrowDown"] ? 1 : 0) - (Input.keys["KeyW"] || Input.keys["ArrowUp"] ? 1 : 0);
}

const cvs = document.getElementById("game");
cvs.addEventListener("mousemove", e => {
  const rx = e.clientX - window.innerWidth / 2;
  const ry = (e.clientY - window.innerHeight / 2) * 1.48;
  Player.angle = Math.atan2(ry, rx);
});
cvs.addEventListener("mousedown", e => {
  Sound.init();
  if (GameState.mode !== "playing" && GameState.mode !== "corridor") return;
  if (e.target.closest("button") || e.target.closest(".joy-zone")) return;
  if (Combat.gameOver || World.floor === 21) { restartAll(); return; }
  if (e.button === 0) Input.attacking = true;
  if (e.button === 2 && GameState.mode === "playing") Combat.useUlt();
});
window.addEventListener("mouseup", () => { Input.attacking = false; });
cvs.addEventListener("contextmenu", e => e.preventDefault());

const btnDash = document.getElementById("btn-dash");
if (btnDash) {
  btnDash.addEventListener("touchstart", e => { e.preventDefault(); triggerDash(); });
  btnDash.addEventListener("mousedown", e => { e.stopPropagation(); triggerDash(); });
}

const btnUlt = document.getElementById("btn-ult");
if (btnUlt) {
  btnUlt.addEventListener("touchstart", e => { e.preventDefault(); Combat.useUlt(); });
  btnUlt.addEventListener("mousedown", e => { e.stopPropagation(); Combat.useUlt(); });
}

function setupJoy(zoneId, knobId, isRight) {
  const zone = document.getElementById(zoneId), knob = document.getElementById(knobId);
  if (!zone || !knob) return;
  let tid = null;
  zone.addEventListener("touchstart", e => {
    e.preventDefault(); Sound.init();
    if (Combat.gameOver || World.floor === 21) { restartAll(); return; }
    const t = e.changedTouches.item(0); tid = t.identifier; move(t);
  });
  zone.addEventListener("touchmove", e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === tid) move(t);
  });
  const end = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === tid) {
        tid = null; knob.style.transform = "translate(0,0)";
        if (isRight) Input.attacking = false; else { Input.mx = 0; Input.my = 0; }
      }
    }
  };
  zone.addEventListener("touchend", end);
  zone.addEventListener("touchcancel", end);

  function move(t) {
    const r = zone.getBoundingClientRect();
    const dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
    const dist = Math.min(38, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`;
    if (isRight) { Player.angle = ang; Input.attacking = true; }
    else { Input.mx = Math.cos(ang) * (dist / 38); Input.my = Math.sin(ang) * (dist / 38); }
  }
}
setupJoy("joy-left", "knob-left", false);
setupJoy("joy-right", "knob-right", true);

Render.init();
let prevTime = performance.now();
function gameLoop(now) {
  try {
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    updateGame(dt);
    Render.draw(dt, finalTimer);
    requestAnimationFrame(gameLoop);
  } catch (err) {
    const b = document.getElementById("err-box");
    b.style.display = "block";
    b.innerText = "ТОЧНАЯ ОШИБКА:\n" + err.message + "\n\nГДЕ:\n" + err.stack;
  }
}
requestAnimationFrame(gameLoop);

