import { TVPeerHost, PadPeerClient } from "./peer-link.js";
import {
  createEmptyInput,
  PhoneControllerUI,
  KeyboardInput,
  setPadSlotBadge
} from "./controller.js";
import { RetroAudio } from "./audio.js";
import { drawPlayer, drawEnemy, drawBullet } from "./sprites.js";
import { stepPlayerPhysics, killPlayer } from "./physics.js";
import { firePlayerWeapon } from "./weapons.js";
import { createLevel1, drawLevel1 } from "./level1.js";

const KONAMI_SEQ = ["u", "u", "d", "d", "l", "r", "l", "r", "b", "a"];

function normalizePacket(pkt) {
  if (!pkt || typeof pkt !== "object") return createEmptyInput();
  return {
    up: Boolean(pkt.up ?? pkt.u),
    down: Boolean(pkt.down ?? pkt.d),
    left: Boolean(pkt.left ?? pkt.l),
    right: Boolean(pkt.right ?? pkt.r),
    a: Boolean(pkt.a),
    b: Boolean(pkt.b),
    start: Boolean(pkt.start ?? pkt.st),
    select: Boolean(pkt.select ?? pkt.sl)
  };
}

function initPadMode() {
  document.getElementById("tv-view")?.classList.add("hidden");
  document.getElementById("pad-view")?.classList.remove("hidden");

  const statusEl = document.getElementById("pad-status");
  const codeInput = document.getElementById("code-input");
  const connectBtn = document.getElementById("connect-btn");
  setPadSlotBadge(null);

  const client = new PadPeerClient(
    (msg, ok) => {
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.classList.toggle("connected", Boolean(ok));
      }
      if (!ok) {
        setPadSlotBadge(null);
      }
    },
    (data) => {
      if (data && data.type === "slot" && (data.slot === 1 || data.slot === 2)) {
        setPadSlotBadge(`P${data.slot}`);
      }
    }
  );

  const padUI = new PhoneControllerUI((state) => {
    client.sendState(state);
  });

  connectBtn?.addEventListener("click", () => {
    client.connect(codeInput?.value || "");
    client.sendState(padUI.state);
  });
}

function createPlayerState(slot, x, y, palette) {
  return {
    slot,
    palette,
    x,
    y,
    w: 12,
    h: 20,
    vx: 0,
    vy: 0,
    facing: 1,
    aimDir: "RIGHT",
    prone: false,
    inAir: true,
    moving: false,
    weapon: "RIFLE",
    rapid: false,
    fireCooldown: 0,
    dropTimer: 0,
    invulnTimer: 0,
    dead: false,
    deathTimer: 0,
    animTimer: 0,
    prevA: false,
    prevB: false,
    lives: 3
  };
}

function initTVMode() {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  if (!canvas || !ctx) return;
  ctx.imageSmoothingEnabled = false;

  const codeEl = document.getElementById("room-code");
  const badgeEl = document.getElementById("conn-badge");
  const playersBadgeEl = document.getElementById("players-badge");
  const mode1pBtn = document.getElementById("mode-1p");
  const mode2pBtn = document.getElementById("mode-2p");
  const audio = new RetroAudio();
  const kb = new KeyboardInput();

  let playerCountMode = 1; // 1 | 2
  let padInputs = {
    1: createEmptyInput(),
    2: createEmptyInput()
  };
  let connectedSlots = {
    1: false,
    2: false
  };

  let gameState = "TITLE"; // TITLE | PLAYING | VICTORY | GAMEOVER
  let konamiBonus = false;
  let konamiIndex = 0;
  let prevP1Buttons = {};
  let prevP2Buttons = {};
  let prevKonami = {
    u: false,
    d: false,
    l: false,
    r: false,
    a: false,
    b: false
  };
  let elapsed = 0;
  let level = createLevel1();
  let bullets = [];
  let lastError = "";

  const p1 = createPlayerState(1, 40, 120, "BLUE");
  const p2 = createPlayerState(2, 24, 120, "RED");

  function getActivePlayers() {
    return playerCountMode === 2 ? [p1, p2] : [p1];
  }

  function syncModeUI() {
    mode1pBtn?.classList.toggle("active", playerCountMode === 1);
    mode2pBtn?.classList.toggle("active", playerCountMode === 2);
    if (playersBadgeEl) {
      const p1Status = connectedSlots[1] ? "READY" : (playerCountMode === 1 ? "P1/KB" : "WAIT");
      const p2Status = playerCountMode === 2 ? (connectedSlots[2] ? "READY" : "WAIT") : "OFF";
      playersBadgeEl.textContent = `P1:${p1Status} | P2:${p2Status}`;
    }
  }

  function setPlayerCount(count) {
    const next = count === 2 ? 2 : 1;
    if (playerCountMode === next) return;
    playerCountMode = next;
    syncModeUI();
  }

  mode1pBtn?.addEventListener("click", () => setPlayerCount(1));
  mode2pBtn?.addEventListener("click", () => setPlayerCount(2));

  canvas.addEventListener("click", (ev) => {
    if (gameState !== "TITLE") return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const vx = ((ev.clientX - rect.left) / rect.width) * 256;
    const vy = ((ev.clientY - rect.top) / rect.height) * 240;
    if (vy >= 152 && vy <= 170) {
      if (vx < 128) setPlayerCount(1);
      else setPlayerCount(2);
    }
  });

  function resetSinglePlayer(p, startX, startY, startLives) {
    p.x = startX;
    p.y = startY;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    p.aimDir = "RIGHT";
    p.prone = false;
    p.inAir = true;
    p.moving = false;
    p.weapon = "RIFLE";
    p.rapid = false;
    p.fireCooldown = 0;
    p.dropTimer = 0;
    p.invulnTimer = 2.0;
    p.dead = false;
    p.deathTimer = 0;
    p.animTimer = 0;
    p.prevA = false;
    p.prevB = false;
    p.lives = startLives;
  }

  function resetRun() {
    level = createLevel1();
    bullets = [];
    const baseLives = konamiBonus ? 30 : 3;

    resetSinglePlayer(p1, 40, 120, baseLives);
    resetSinglePlayer(p2, 24, 120, playerCountMode === 2 ? baseLives : 0);

    // Subtle 2P boss scaling so two players don't melt the wall instantly
    if (playerCountMode === 2) {
      for (const e of level.enemies) {
        if (e.kind === "TURRET") e.hp = Math.round(e.hp * 1.35);
        if (e.kind === "CORE") {
          e.hp = Math.round(e.hp * 1.45);
          e.maxHp = e.hp;
        }
      }
    }
    for (const e of level.enemies) {
      if (e.kind === "CORE" && !e.maxHp) e.maxHp = e.hp;
    }

    prevP1Buttons = {};
    prevP2Buttons = {};
    gameState = "PLAYING";
    audio.unlock();
    audio.startBgm();
  }

  function respawnPlayer(p) {
    p.lives -= 1;
    if (p.lives <= 0) {
      p.lives = 0;
      p.dead = true;
      const anyAlive = getActivePlayers().some((pl) => pl.lives > 0);
      if (!anyAlive) {
        gameState = "GAMEOVER";
        audio.stopBgm();
      }
      return;
    }
    p.x = Math.max(24, level.camX + 28 + (p.slot === 2 ? 14 : 0));
    p.y = 40;
    p.vx = 0;
    p.vy = 0;
    p.prone = false;
    p.inAir = true;
    p.weapon = "RIFLE";
    p.rapid = false;
    p.dead = false;
    p.deathTimer = 0;
    p.invulnTimer = 2.5;
    audio.startBgm();
  }

  function getPlayerInput(slot) {
    const pad = padInputs[slot] || createEmptyInput();
    if (slot === 1) {
      return {
        up: Boolean(pad.up) || Boolean(kb.state.up),
        down: Boolean(pad.down) || Boolean(kb.state.down),
        left: Boolean(pad.left) || Boolean(kb.state.left),
        right: Boolean(pad.right) || Boolean(kb.state.right),
        a: Boolean(pad.a) || Boolean(kb.state.a),
        b: Boolean(pad.b) || Boolean(kb.state.b),
        start: Boolean(pad.start) || Boolean(kb.state.start),
        select: Boolean(pad.select) || Boolean(kb.state.select)
      };
    }
    return { ...pad };
  }

  function checkKonami(curr) {
    const mapped = {
      u: curr.up,
      d: curr.down,
      l: curr.left,
      r: curr.right,
      a: curr.a,
      b: curr.b
    };

    for (const t of Object.keys(mapped)) {
      const pressedNow = mapped[t] && !prevKonami[t];
      prevKonami[t] = mapped[t];

      if (pressedNow) {
        if (t === KONAMI_SEQ[konamiIndex]) {
          konamiIndex++;
          if (konamiIndex === KONAMI_SEQ.length) {
            konamiBonus = true;
            konamiIndex = 0;
            audio.konami();
          }
        } else {
          konamiIndex = t === "u" ? 1 : 0;
        }
      }
    }
  }

  function handleIncomingPacket(pkt, slotHint) {
    const clean = normalizePacket(pkt);
    const slot = slotHint === 2 || pkt?.slot === 2 || pkt?.player === 2 ? 2 : 1;
    connectedSlots[slot] = true;
    padInputs[slot] = clean;
    syncModeUI();
  }

  const host = new TVPeerHost(
    (code) => {
      if (codeEl) codeEl.textContent = code;
    },
    (pkt, maybeSlot) => {
      handleIncomingPacket(pkt, maybeSlot);
    },
    (online, extra) => {
      if (badgeEl) {
        badgeEl.classList.toggle("online", Boolean(online));
        badgeEl.classList.toggle("offline", !online);
      }
      if (extra && typeof extra.p1Connected === "boolean") {
        connectedSlots[1] = extra.p1Connected;
      }
      if (extra && typeof extra.p2Connected === "boolean") {
        connectedSlots[2] = extra.p2Connected;
      }
      if (typeof online === "boolean" && !online) {
        connectedSlots[1] = false;
        connectedSlots[2] = false;
      }
      syncModeUI();
    }
  );
  if (codeEl) codeEl.textContent = host.code;
  host.init();
  syncModeUI();

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function nearestAlivePlayer(ex, ey) {
    const active = getActivePlayers().filter((pl) => !pl.dead && pl.lives > 0);
    if (active.length === 0) return p1;
    let best = active[0];
    let bestDist = Math.hypot(best.x - ex, best.y - ey);
    for (let i = 1; i < active.length; i++) {
      const d = Math.hypot(active[i].x - ex, active[i].y - ey);
      if (d < bestDist) {
        best = active[i];
        bestDist = d;
      }
    }
    return best;
  }

  function update(dt) {
    elapsed += dt;
    const inp1 = getPlayerInput(1);
    const inp2 = getPlayerInput(2);
    const startJustPressed =
      (inp1.start && !prevP1Buttons.start) ||
      (playerCountMode === 2 && inp2.start && !prevP2Buttons.start);
    const selectJustPressed =
      (inp1.select && !prevP1Buttons.select) ||
      (playerCountMode === 2 && inp2.select && !prevP2Buttons.select);

    if (gameState === "TITLE") {
      checkKonami(inp1);
      if (playerCountMode === 2) checkKonami(inp2);
      if (selectJustPressed) {
        setPlayerCount(playerCountMode === 1 ? 2 : 1);
      }
      if (startJustPressed) {
        resetRun();
      }
    } else if (gameState === "GAMEOVER" || gameState === "VICTORY") {
      if (startJustPressed) {
        resetRun();
      }
    } else if (gameState === "PLAYING") {
      const activePlayers = getActivePlayers();

      for (const pl of activePlayers) {
        const inp = pl.slot === 2 ? inp2 : inp1;
        const prevB = pl.slot === 2 ? prevP2Buttons.b : prevP1Buttons.b;

        if (pl.lives <= 0) continue;

        if (pl.dead) {
          pl.deathTimer -= dt;
          if (pl.deathTimer <= 0) {
            respawnPlayer(pl);
          }
        } else {
          stepPlayerPhysics(pl, inp, dt, level, audio);

          const minX = level.camX + 4;
          if (pl.x < minX) {
            pl.x = minX;
            if (pl.vx < 0) pl.vx = 0;
          }

          const autofire = pl.weapon === "MACHINE" || pl.rapid;
          const shouldFire = autofire ? inp.b : (inp.b && !prevB);
          if (shouldFire && pl.fireCooldown <= 0) {
            firePlayerWeapon(pl, bullets, audio);
          }
          pl.prevA = inp.a;
        }
      }

      const alivePlayers = activePlayers.filter((pl) => !pl.dead && pl.lives > 0);
      if (alivePlayers.length > 0) {
        const leadX = Math.max(...alivePlayers.map((pl) => pl.x));
        const maxCam = Math.max(0, level.width - 256);
        const targetCam = Math.min(maxCam, Math.max(level.camX, leadX - 96));
        level.camX = targetCam;
        if (maxCam > 0 && level.camX >= maxCam) {
          level.bossLocked = true;
        }
      }

      for (let i = level.enemies.length - 1; i >= 0; i--) {
        const e = level.enemies[i];
        if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);

        if (e.kind === "CAPSULE") {
          e.x -= 22 * dt;
          e.y = e.baseY + Math.sin(elapsed * 3.2 + e.phase) * 14;
          if (e.x < level.camX - 30) level.enemies.splice(i, 1);
        } else if (e.kind === "POWERUP") {
          e.vy = (e.vy || -40) + 180 * dt;
          e.y += e.vy * dt;
          if (e.y > level.waterY - 14) {
            e.y = level.waterY - 14;
            e.vy = 0;
          }
          let pickedUp = false;
          for (const pl of alivePlayers) {
            if (rectsOverlap(pl, e)) {
              if (e.weaponCode === "R") {
                pl.rapid = true;
              } else {
                pl.weapon = e.weaponCode;
              }
              audio.powerup();
              pickedUp = true;
              break;
            }
          }
          if (pickedUp) {
            level.enemies.splice(i, 1);
          }
        } else if (e.kind === "SOLDIER") {
          if (e.x < level.camX + 270 && e.x > level.camX - 30) {
            e.x += e.vx * dt;
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              e.shootTimer = 2.1;
              const target = nearestAlivePlayer(e.x, e.y);
              bullets.push({
                x: e.x,
                y: e.y + 8,
                vx: (target.x < e.x ? -1 : 1) * 95,
                vy: 0,
                w: 4,
                h: 4,
                fromPlayer: false,
                life: 2.5
              });
            }
            for (const pl of alivePlayers) {
              if (rectsOverlap(pl, e)) {
                killPlayer(pl, audio);
                break;
              }
            }
          }
        } else if (e.kind === "TURRET" || e.kind === "CORE") {
          if (e.x < level.camX + 260) {
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              e.shootTimer = e.kind === "CORE" ? 1.6 : 1.9;
              const target = nearestAlivePlayer(e.x, e.y);
              const dx = target.x - e.x;
              const dy = target.y - e.y;
              const len = Math.hypot(dx, dy) || 1;
              bullets.push({
                x: e.x,
                y: e.y + 6,
                vx: (dx / len) * 90,
                vy: (dy / len) * 90,
                w: 5,
                h: 5,
                fromPlayer: false,
                life: 3.0
              });
            }
          }
        }
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;

        if (b.life <= 0 || b.x < level.camX - 20 || b.x > level.camX + 276 || b.y < 0 || b.y > 240) {
          bullets.splice(i, 1);
          continue;
        }

        if (b.fromPlayer) {
          let hitSomething = false;
          for (let j = level.enemies.length - 1; j >= 0; j--) {
            const e = level.enemies[j];
            if (e.kind === "POWERUP") continue;
            if (rectsOverlap(b, e)) {
              e.hp -= b.dmg;
              e.flash = 0.08;
              hitSomething = true;

              if (e.hp <= 0) {
                audio.explosion();
                if (e.kind === "CAPSULE") {
                  level.enemies.push({
                    kind: "POWERUP",
                    weaponCode: e.weaponCode,
                    x: e.x,
                    y: e.y,
                    vy: -55,
                    w: 12,
                    h: 12,
                    hp: 1
                  });
                } else if (e.kind === "CORE") {
                  level.bossDefeated = true;
                  gameState = "VICTORY";
                  audio.stopBgm();
                }
                level.enemies.splice(j, 1);
              } else {
                audio.hit();
              }
              break;
            }
          }
          if (hitSomething) {
            bullets.splice(i, 1);
          }
        } else {
          let hitPlayer = false;
          for (const pl of alivePlayers) {
            if (rectsOverlap(b, pl)) {
              killPlayer(pl, audio);
              hitPlayer = true;
              break;
            }
          }
          if (hitPlayer) {
            bullets.splice(i, 1);
          }
        }
      }
    }

    prevP1Buttons = { ...inp1 };
    prevP2Buttons = { ...inp2 };
  }

  function render() {
    ctx.imageSmoothingEnabled = false;
    drawLevel1(ctx, level, elapsed);

    if (lastError) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
      ctx.fillRect(8, 8, 240, 28);
      ctx.fillStyle = "#f87171";
      ctx.font = "8px monospace";
      ctx.fillText(lastError.slice(0, 38), 12, 20);
    }

    if (gameState === "TITLE") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
      ctx.fillRect(16, 36, 224, 174);

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";

      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 24px monospace";
      ctx.fillText("CONTRA", 128, 48);

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px monospace";
      ctx.fillText("A JOLEVER", 128, 80);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "9px monospace";
      ctx.fillText("KONAMI CODE: U U D D L R L R B A", 128, 108);

      ctx.fillStyle = konamiBonus ? "#4ade80" : "#94a3b8";
      ctx.fillText(konamiBonus ? "30 LIVES UNLOCKED!" : "STANDARD: 3 LIVES", 128, 126);

      ctx.font = "bold 10px monospace";
      ctx.fillStyle = playerCountMode === 1 ? "#fde047" : "#94a3b8";
      ctx.fillText(`${playerCountMode === 1 ? "> " : "  "}1 PLAYER`, 78, 154);
      ctx.fillStyle = playerCountMode === 2 ? "#fde047" : "#94a3b8";
      ctx.fillText(`${playerCountMode === 2 ? "> " : "  "}2 PLAYERS`, 176, 154);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px monospace";
      ctx.fillText("PRESS START TO PLAY", 128, 184);
      ctx.restore();
      return;
    }

    for (const e of level.enemies) {
      drawEnemy(ctx, e, level.camX);
    }
    for (const b of bullets) {
      drawBullet(ctx, b, level.camX);
    }

    const activePlayers = getActivePlayers();
    for (const pl of activePlayers) {
      if (pl.lives > 0 || !pl.dead) {
        drawPlayer(ctx, pl, level.camX);
      }
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px monospace";
    if (playerCountMode === 1) {
      ctx.fillText(`LIVES:${p1.lives}`, 8, 28);
      ctx.fillText(`WPN:${p1.weapon}${p1.rapid ? "+R" : ""}`, 82, 28);
    } else {
      ctx.fillStyle = "#60a5fa";
      ctx.fillText(`1P:${p1.lives} [${p1.weapon.slice(0, 1)}${p1.rapid ? "R" : ""}]`, 8, 28);
      ctx.fillStyle = "#f87171";
      ctx.fillText(`2P:${p2.lives} [${p2.weapon.slice(0, 1)}${p2.rapid ? "R" : ""}]`, 84, 28);
    }

    const core = level.enemies.find((e) => e.kind === "CORE");
    const maxCoreHp = core?.maxHp || 32;
    if (core && (level.bossLocked || core.hp < maxCoreHp)) {
      const ratio = Math.max(0, Math.min(1, core.hp / maxCoreHp));
      const barX = 148;
      const barY = 28;
      const barW = 100;
      const barH = 6;

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = "bold 8px monospace";
      ctx.fillStyle = "#fde047";
      ctx.fillText("CORE", barX, barY - 9);

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

      ctx.fillStyle = ratio > 0.5 ? "#ef4444" : ratio > 0.25 ? "#f97316" : "#facc15";
      ctx.fillRect(barX, barY, Math.round(barW * ratio), barH);
      ctx.restore();
    }

    if (gameState === "GAMEOVER") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
      ctx.fillRect(36, 84, 184, 68);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 18px monospace";
      ctx.fillText("GAME OVER", 128, 96);
      ctx.fillStyle = "#ffffff";
      ctx.font = "10px monospace";
      ctx.fillText("PRESS START TO RETRY", 128, 124);
      ctx.restore();
    } else if (gameState === "VICTORY") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.fillRect(20, 76, 216, 88);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#4ade80";
      ctx.font = "bold 14px monospace";
      ctx.fillText("STAGE 1 CLEARED!", 128, 90);
      ctx.fillStyle = "#fde047";
      ctx.font = "9px monospace";
      ctx.fillText("A JOLEVER PRODUCTION", 128, 114);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("PRESS START TO PLAY AGAIN", 128, 138);
      ctx.restore();
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    try {
      update(dt);
      render();
    } catch (err) {
      lastError = err?.message || String(err);
    }
  }

  render();
  requestAnimationFrame(loop);
}

const params = new URLSearchParams(window.location.search);
if (params.get("pad") === "1") {
  initPadMode();
} else {
  initTVMode();
}
