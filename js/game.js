import { TVPeerHost } from "./peer-link.js";
import { createEmptyInput, KeyboardInput } from "./controller.js";
import { RetroAudio } from "./audio.js";
import { drawPlayer, drawEnemy, drawBullet } from "./sprites.js";
import { stepPlayerPhysics, killPlayer } from "./physics.js";
import { firePlayerWeapon } from "./weapons.js";
import {
  KONAMI_SEQ, TOTAL_STAGES, buildStage, drawStage,
  normalizePacket, createPlayerState, getStageSpawn
} from "./stage-registry.js";
import { initPadMode } from "./pad-mode.js";

function initTVMode() {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  ctx.imageSmoothingEnabled = false;

  const codeEl = document.getElementById("room-code");
  const badgeEl = document.getElementById("conn-badge");
  const playersBadgeEl = document.getElementById("players-badge");
  const mode1pBtn = document.getElementById("mode-1p");
  const mode2pBtn = document.getElementById("mode-2p");
  const skipStageBtn = document.getElementById("skip-stage-btn");
  const exitMenuBtn = document.getElementById("exit-menu-btn");
  const audio = new RetroAudio();
  const kb = new KeyboardInput();

  let playerCountMode = 1;
  let startStageIndex = 1;
  let padInputs = { 1: createEmptyInput(), 2: createEmptyInput() };
  let connectedSlots = { 1: false, 2: false };
  let gameState = "TITLE";
  let introTimer = 0, stageIndex = 1, konamiBonus = false, konamiIndex = 0;
  let prevP1Buttons = {}, prevP2Buttons = {};
  let prevKonami = { u: false, d: false, l: false, r: false, a: false, b: false };
  let elapsed = 0, level = buildStage(1), bullets = [], lastError = "";

  const p1 = createPlayerState(1, 40, 120, "BLUE");
  const p2 = createPlayerState(2, 24, 120, "RED");
  const getActivePlayers = () => (playerCountMode === 2 ? [p1, p2] : [p1]);

  function syncModeUI() {
    mode1pBtn?.classList.toggle("active", playerCountMode === 1);
    mode2pBtn?.classList.toggle("active", playerCountMode === 2);
    if (skipStageBtn) skipStageBtn.textContent = `START: STG ${startStageIndex}`;
    exitMenuBtn?.classList.toggle("disabled", gameState === "TITLE");
    if (playersBadgeEl) {
      const p1S = connectedSlots[1] ? "READY" : (playerCountMode === 1 ? "P1/KB" : "WAIT");
      const p2S = playerCountMode === 2 ? (connectedSlots[2] ? "READY" : "WAIT") : "OFF";
      playersBadgeEl.textContent = `P1:${p1S} | P2:${p2S}`;
    }
  }

  function setPlayerCount(count) {
    const next = count === 2 ? 2 : 1;
    if (playerCountMode !== next) { playerCountMode = next; syncModeUI(); }
  }

  function cycleStartStage(delta = 1) {
    const total = Math.max(1, TOTAL_STAGES || 2);
    startStageIndex = (((startStageIndex - 1 + delta) % total) + total) % total + 1;
    syncModeUI();
  }

  function resetSinglePlayer(p, sx, sy, lives, grounded) {
    Object.assign(p, {
      x: sx, y: sy, vx: 0, vy: 0, facing: 1, aimDir: "RIGHT", prone: false,
      inAir: !grounded, moving: false, fireCooldown: 0, dropTimer: 0,
      invulnTimer: 2.0, dead: false, deathTimer: 0, animTimer: 0,
      prevA: false, prevB: false, lives
    });
  }

  function configureStage(stageNum, preserveProgress) {
    stageIndex = stageNum;
    level = buildStage(stageNum);
    bullets = [];
    const baseLives = konamiBonus ? 30 : 3;
    const isVertical = level.scrollMode === "VERTICAL";
    const s1 = level.spawns?.[0] || getStageSpawn(stageNum, 1);
    const s2 = level.spawns?.[1] || getStageSpawn(stageNum, 2);
    const grounded = isVertical;
    resetSinglePlayer(p1, s1.x, s1.y, preserveProgress ? Math.max(p1.lives, 1) : baseLives, grounded);
    resetSinglePlayer(p2, s2.x, s2.y, playerCountMode === 2 ? (preserveProgress ? Math.max(p2.lives, 1) : baseLives) : 0, grounded);

    for (const e of level.enemies) {
      if (playerCountMode === 2 && (e.kind === "TURRET" || e.kind === "CORE")) {
        e.hp = Math.max(1, Math.round(e.hp * 1.15));
      }
      if (e.kind === "CORE" && !e.maxHp) e.maxHp = e.hp;
    }
    if (isVertical) {
      level.camY = Math.max(0, (level.height || 1200) - 240);
    } else {
      level.camX = 0;
      level.camY = 0;
    }
    level.bossLocked = false;
    level.bossDefeated = false;
  }

  function returnToMainMenu() {
    audio.stopBgm(); bullets = []; stageIndex = startStageIndex; level = buildStage(startStageIndex);
    konamiIndex = 0; prevP1Buttons = {}; prevP2Buttons = {}; gameState = "TITLE"; syncModeUI();
  }

  function startNewCampaign(initialStage = startStageIndex) {
    const safeStage = Math.max(1, Math.min(TOTAL_STAGES || 2, initialStage));
    p1.weapon = "RIFLE"; p1.rapid = false; p2.weapon = "RIFLE"; p2.rapid = false;
    configureStage(safeStage, false); prevP1Buttons = {}; prevP2Buttons = {};
    gameState = "STAGE_INTRO"; introTimer = 1.8; syncModeUI(); audio.unlock(); audio.startBgm();
  }

  function advanceToNextStage() {
    if (stageIndex < TOTAL_STAGES) {
      configureStage(stageIndex + 1, true); prevP1Buttons = {}; prevP2Buttons = {};
      gameState = "STAGE_INTRO"; introTimer = 1.8; syncModeUI(); audio.startBgm();
    } else {
      gameState = "VICTORY"; syncModeUI(); audio.stopBgm();
    }
  }

  function respawnPlayer(p) {
    p.lives -= 1;
    if (p.lives <= 0) {
      p.lives = 0; p.dead = true;
      if (!getActivePlayers().some((pl) => pl.lives > 0)) {
        gameState = "GAMEOVER"; syncModeUI(); audio.stopBgm();
      }
      return;
    }
    if (level.scrollMode === "VERTICAL") {
      const waterGuard = (level.waterY || 1170) - 24;
      p.x = Math.max(24, Math.min(216, 96 + (p.slot === 2 ? 28 : 0)));
      p.y = Math.min(waterGuard, (level.camY || 0) + 160);
      p.invulnTimer = 3.0;
    } else {
      const maxCamX = Math.max(0, (level.width || 256) - 256);
      const camX = Math.min(maxCamX, level.camX || 0);
      p.x = Math.max(24, camX + 28 + (p.slot === 2 ? 14 : 0));
      p.y = 140;
      p.invulnTimer = 2.5;
    }
    Object.assign(p, { vx: 0, vy: 0, prone: false, inAir: true, weapon: "RIFLE", rapid: false, dead: false, deathTimer: 0 });
    audio.startBgm();
  }

  const getPlayerInput = (slot) => {
    const pad = padInputs[slot] || createEmptyInput();
    return slot === 1
      ? Object.fromEntries(["up","down","left","right","a","b","start","select"].map((k) => [k, Boolean(pad[k]) || Boolean(kb.state[k])]))
      : { ...pad };
  };

  function checkKonami(curr) {
    const mapped = { u: curr.up, d: curr.down, l: curr.left, r: curr.right, a: curr.a, b: curr.b };
    for (const t of Object.keys(mapped)) {
      const pressed = mapped[t] && !prevKonami[t];
      prevKonami[t] = mapped[t];
      if (!pressed) continue;
      if (t === KONAMI_SEQ[konamiIndex]) {
        if (++konamiIndex === KONAMI_SEQ.length) { konamiBonus = true; konamiIndex = 0; audio.konami(); }
      } else { konamiIndex = t === "u" ? 1 : 0; }
    }
  }

  const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const nearestAlivePlayer = (ex, ey) => {
    const active = getActivePlayers().filter((pl) => !pl.dead && pl.lives > 0);
    if (!active.length) return p1;
    return active.reduce((best, pl) => (Math.hypot(pl.x - ex, pl.y - ey) < Math.hypot(best.x - ex, best.y - ey) ? pl : best));
  };

  mode1pBtn?.addEventListener("click", () => setPlayerCount(1));
  mode2pBtn?.addEventListener("click", () => setPlayerCount(2));
  skipStageBtn?.addEventListener("click", () => cycleStartStage(1));
  exitMenuBtn?.addEventListener("click", returnToMainMenu);
  canvas.addEventListener("click", (ev) => {
    if (gameState !== "TITLE") return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const vx = ((ev.clientX - r.left) / r.width) * 256;
    const vy = ((ev.clientY - r.top) / r.height) * 240;
    if (vy >= 146 && vy <= 164) setPlayerCount(vx < 128 ? 1 : 2);
    else if (vy >= 166 && vy <= 184) cycleStartStage(vx < 128 ? -1 : 1);
  });

  const host = new TVPeerHost(
    (code) => { if (codeEl) codeEl.textContent = code; },
    (pkt, slotHint) => {
      const slot = slotHint === 2 || pkt?.slot === 2 || pkt?.player === 2 ? 2 : 1;
      connectedSlots[slot] = true; padInputs[slot] = normalizePacket(pkt); syncModeUI();
    },
    (online, extra) => {
      badgeEl?.classList.toggle("online", Boolean(online));
      badgeEl?.classList.toggle("offline", !online);
      if (typeof extra?.p1Connected === "boolean") connectedSlots[1] = extra.p1Connected;
      if (typeof extra?.p2Connected === "boolean") connectedSlots[2] = extra.p2Connected;
      if (online === false) { connectedSlots[1] = false; connectedSlots[2] = false; }
      syncModeUI();
    }
  );
  if (codeEl) codeEl.textContent = host.code;
  host.init();
  syncModeUI();

  function update(dt) {
    elapsed += dt;
    const inp1 = getPlayerInput(1), inp2 = getPlayerInput(2);
    const startPressed = (inp1.start && !prevP1Buttons.start) || (playerCountMode === 2 && inp2.start && !prevP2Buttons.start);
    const selectPressed = (inp1.select && !prevP1Buttons.select) || (playerCountMode === 2 && inp2.select && !prevP2Buttons.select);

    if (gameState === "TITLE") {
      checkKonami(inp1);
      if (playerCountMode === 2) checkKonami(inp2);
      if (selectPressed) setPlayerCount(playerCountMode === 1 ? 2 : 1);
      if (startPressed) startNewCampaign(startStageIndex);
    } else if (gameState === "STAGE_INTRO") {
      if ((introTimer -= dt) <= 0 || startPressed) { gameState = "PLAYING"; syncModeUI(); }
    } else if (gameState === "GAMEOVER" || gameState === "VICTORY") {
      if (startPressed) startNewCampaign(startStageIndex);
    } else if (gameState === "PLAYING") {
      const active = getActivePlayers(), isVertical = level.scrollMode === "VERTICAL", camY = level.camY || 0;
      for (const pl of active) {
        const inp = pl.slot === 2 ? inp2 : inp1;
        const prevB = pl.slot === 2 ? prevP2Buttons.b : prevP1Buttons.b;
        if (pl.lives <= 0) continue;
        if (pl.dead) { if ((pl.deathTimer -= dt) <= 0) respawnPlayer(pl); continue; }
        stepPlayerPhysics(pl, inp, dt, level, audio);
        if (!isVertical && pl.x < level.camX + 4) { pl.x = level.camX + 4; if (pl.vx < 0) pl.vx = 0; }
        if (isVertical) { pl.x = Math.max(16, Math.min(240 - pl.w, pl.x)); if (pl.y > camY + 244) killPlayer(pl, audio); }
        else if (pl.y > (level.waterY || 236) + 8) { killPlayer(pl, audio); }
        const shouldFire = (pl.weapon === "MACHINE" || pl.rapid) ? inp.b : (inp.b && !prevB);
        if (shouldFire && pl.fireCooldown <= 0) firePlayerWeapon(pl, bullets, audio);
        pl.prevA = inp.a;
      }
      const alive = active.filter((pl) => !pl.dead && pl.lives > 0);
      if (alive.length) {
        if (isVertical) {
          level.camY = Math.max(0, Math.min(camY, Math.min(...alive.map((pl) => pl.y)) - 120));
          if (level.camY <= 120) level.bossLocked = true;
        } else {
          const maxCamX = Math.max(0, level.width - 256);
          level.camX = Math.min(maxCamX, Math.max(level.camX, Math.max(...alive.map((pl) => pl.x)) - 96));
          if (level.width > 256 && level.camX >= maxCamX) level.bossLocked = true;
        }
      }
      const hasGuardsAlive = level.enemies.some((en) => en.role === "BOSS_GUARD" && en.hp > 0);
      const curCamY = level.camY || 0;
      for (let i = level.enemies.length - 1; i >= 0; i--) {
        const e = level.enemies[i];
        if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
        if (e.kind === "CAPSULE") {
          if (!isVertical) e.x -= 22 * dt;
          e.y = e.baseY + Math.sin(elapsed * 3.2 + e.phase) * 14;
          if (!isVertical && e.x < level.camX - 30) level.enemies.splice(i, 1);
        } else if (e.kind === "POWERUP") {
          e.vy = (e.vy || -40) + 180 * dt; e.y = Math.min(level.waterY - 14, e.y + e.vy * dt);
          if (alive.some((pl) => { if (!rectsOverlap(pl, e)) return false; e.weaponCode === "R" ? (pl.rapid = true) : (pl.weapon = e.weaponCode); audio.powerup(); return true; })) level.enemies.splice(i, 1);
        } else if (e.kind === "SOLDIER" && (isVertical ? e.y > curCamY - 30 && e.y < curCamY + 270 : e.x < level.camX + 270 && e.x > level.camX - 30)) {
          e.x += e.vx * dt;
          if (isVertical && (e.x < 20 || e.x > 224)) e.vx = -e.vx;
          if ((e.shootTimer -= dt) <= 0) {
            e.shootTimer = 2.1;
            const t = nearestAlivePlayer(e.x, e.y);
            bullets.push({ x: e.x, y: e.y + 8, vx: (t.x < e.x ? -1 : 1) * 68, vy: 0, w: 4, h: 4, fromPlayer: false, life: 2.5 });
          }
          const hitSoldierPlayer = alive.find((pl) => rectsOverlap(pl, e));
          if (hitSoldierPlayer) killPlayer(hitSoldierPlayer, audio);
        } else if ((e.kind === "TURRET" || e.kind === "CORE") && (isVertical ? e.y > curCamY - 20 && e.y < curCamY + 250 : e.x < level.camX + 260)) {
          if (e.kind === "CORE" && !hasGuardsAlive) {
            e.phase = 2;
            if (typeof e.vy === "number" && typeof e.minY === "number" && typeof e.maxY === "number") {
              e.y += e.vy * dt;
              if (e.y <= e.minY) { e.y = e.minY; e.vy = Math.abs(e.vy); }
              if (e.y >= e.maxY) { e.y = e.maxY; e.vy = -Math.abs(e.vy); }
            }
          }
          if ((e.shootTimer -= dt) <= 0) {
            e.shootTimer = e.kind === "CORE" ? 2.1 : 2.0;
            const t = nearestAlivePlayer(e.x, e.y);
            const dx = t.x - e.x, dy = t.y - e.y, len = Math.hypot(dx, dy) || 1;
            bullets.push({ x: e.x, y: e.y + 6, vx: (dx / len) * 66, vy: (dy / len) * 66, w: 5, h: 5, fromPlayer: false, life: 3.0 });
          }
        }
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0 || (isVertical ? b.x < -20 || b.x > 276 || b.y < curCamY - 24 || b.y > curCamY + 264 : b.x < level.camX - 20 || b.x > level.camX + 276 || b.y < 0 || b.y > 240)) { bullets.splice(i, 1); continue; }
        if (b.fromPlayer) {
          let hit = false;
          for (let j = level.enemies.length - 1; j >= 0; j--) {
            const e = level.enemies[j];
            if (e.kind === "POWERUP" || !rectsOverlap(b, e)) continue;
            hit = true;
            if (e.kind === "CORE" && hasGuardsAlive) { audio.hit(); break; }
            e.hp -= b.dmg; e.flash = 0.08;
            if (e.hp <= 0) {
              audio.explosion();
              if (e.kind === "CAPSULE") level.enemies.push({ kind: "POWERUP", weaponCode: e.weaponCode, x: e.x, y: e.y, vy: -55, w: 12, h: 12, hp: 1 });
              if (e.kind === "CORE") {
                level.bossDefeated = true;
                level.enemies.splice(j, 1);
                bullets.splice(i, 1);
                advanceToNextStage();
                i = -1;
                break;
              }
              level.enemies.splice(j, 1);
            } else audio.hit();
            break;
          }
          if (i >= 0 && hit) bullets.splice(i, 1);
        } else {
          const hitEnemyPlayer = alive.find((pl) => rectsOverlap(b, pl));
          if (hitEnemyPlayer) { killPlayer(hitEnemyPlayer, audio); bullets.splice(i, 1); }
        }
      }
    }
    prevP1Buttons = { ...inp1 }; prevP2Buttons = { ...inp2 };
  }

  function render() {
    ctx.imageSmoothingEnabled = false;
    drawStage(ctx, stageIndex, level, elapsed);
    if (lastError) { ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fillRect(8, 8, 240, 28); ctx.fillStyle = "#f87171"; ctx.font = "8px monospace"; ctx.fillText(lastError.slice(0, 38), 12, 20); }
    if (gameState === "TITLE") {
      ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillRect(16, 32, 224, 184);
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillStyle = "#ef4444"; ctx.font = "bold 24px monospace"; ctx.fillText("CONTRA", 128, 42);
      ctx.fillStyle = "#fde047"; ctx.font = "bold 11px monospace"; ctx.fillText("A JOLEVER", 128, 72);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "9px monospace"; ctx.fillText("KONAMI CODE: U U D D L R L R B A", 128, 98);
      ctx.fillStyle = konamiBonus ? "#4ade80" : "#94a3b8"; ctx.fillText(konamiBonus ? "30 LIVES UNLOCKED!" : "STANDARD: 3 LIVES", 128, 116);
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = playerCountMode === 1 ? "#fde047" : "#94a3b8"; ctx.fillText(`${playerCountMode === 1 ? "> " : "  "}1 PLAYER`, 78, 148);
      ctx.fillStyle = playerCountMode === 2 ? "#fde047" : "#94a3b8"; ctx.fillText(`${playerCountMode === 2 ? "> " : "  "}2 PLAYERS`, 176, 148);
      ctx.fillStyle = "#38bdf8"; ctx.fillText(`< STAGE ${startStageIndex} >`, 128, 168);
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 10px monospace"; ctx.fillText("PRESS START TO PLAY", 128, 192); ctx.restore(); return;
    }
    if (gameState === "STAGE_INTRO") {
      ctx.fillStyle = "#05070a"; ctx.fillRect(0, 0, 256, 240);
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillStyle = "#fde047"; ctx.font = "bold 16px monospace"; ctx.fillText(`STAGE ${stageIndex}`, 128, 76);
      ctx.fillStyle = "#4ade80"; ctx.font = "bold 10px monospace"; ctx.fillText(level.name || "", 128, 104);
      ctx.fillStyle = "#ffffff"; ctx.font = "9px monospace"; ctx.fillText(playerCountMode === 2 ? `1P:${p1.lives}  2P:${p2.lives}` : `LIVES:${p1.lives}`, 128, 136); ctx.restore(); return;
    }
    const camY = level.camY || 0;
    for (const e of level.enemies) drawEnemy(ctx, e, level.camX, camY);
    for (const b of bullets) drawBullet(ctx, b, level.camX, camY);
    for (const pl of getActivePlayers()) if (pl.lives > 0 || !pl.dead) drawPlayer(ctx, pl, level.camX, camY);
    ctx.font = "bold 9px monospace";
    if (playerCountMode === 1) { ctx.fillStyle = "#ffffff"; ctx.fillText(`STG${stageIndex} L:${p1.lives}`, 8, 28); ctx.fillText(`WPN:${p1.weapon}${p1.rapid ? "+R" : ""}`, 84, 28); }
    else { ctx.fillStyle = "#60a5fa"; ctx.fillText(`1P:${p1.lives} [${p1.weapon[0]}${p1.rapid ? "R" : ""}]`, 8, 28); ctx.fillStyle = "#f87171"; ctx.fillText(`2P:${p2.lives} [${p2.weapon[0]}${p2.rapid ? "R" : ""}]`, 84, 28); }
    const core = level.enemies.find((e) => e.kind === "CORE"), maxCoreHp = core?.maxHp || 32;
    if (core && (level.bossLocked || core.hp < maxCoreHp)) {
      const ratio = Math.max(0, Math.min(1, core.hp / maxCoreHp)), barX = 148, barY = 28, barW = 100, barH = 6;
      ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.font = "bold 8px monospace"; ctx.fillStyle = "#fde047"; ctx.fillText("CORE", barX, barY - 9);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.fillStyle = ratio > 0.5 ? "#ef4444" : ratio > 0.25 ? "#f97316" : "#facc15"; ctx.fillRect(barX, barY, Math.round(barW * ratio), barH); ctx.restore();
    }
    if (gameState === "GAMEOVER" || gameState === "VICTORY") {
      const win = gameState === "VICTORY";
      ctx.fillStyle = "rgba(0,0,0,0.8)"; ctx.fillRect(20, 76, 216, 88);
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillStyle = win ? "#4ade80" : "#ef4444"; ctx.font = "bold 14px monospace"; ctx.fillText(win ? "ALL STAGES CLEARED!" : "GAME OVER", 128, 90);
      if (win) { ctx.fillStyle = "#fde047"; ctx.font = "9px monospace"; ctx.fillText("A JOLEVER PRODUCTION", 128, 114); }
      ctx.fillStyle = "#ffffff"; ctx.font = "10px monospace"; ctx.fillText(win ? "PRESS START TO PLAY AGAIN" : "PRESS START TO RETRY", 128, 138); ctx.restore();
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    try { update(dt); render(); } catch (err) { lastError = err?.message || String(err); }
  }
  render(); requestAnimationFrame(loop);
}

if (new URLSearchParams(window.location.search).get("pad") === "1") initPadMode();
else initTVMode();
