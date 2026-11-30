import { TVPeerHost, PadPeerClient } from "./peer-link.js";
import { createEmptyInput, PhoneControllerUI, KeyboardInput } from "./controller.js";
import { RetroAudio } from "./audio.js";
import { drawPlayer, drawEnemy, drawBullet } from "./sprites.js";
import { stepPlayerPhysics, killPlayer } from "./physics.js";
import { firePlayerWeapon } from "./weapons.js";
import { createLevel1, drawLevel1 } from "./level1.js";

const KONAMI_SEQ = ["u", "u", "d", "d", "l", "r", "l", "r", "b", "a"];

function initPadMode() {
  document.getElementById("tv-view")?.classList.add("hidden");
  document.getElementById("pad-view")?.classList.remove("hidden");

  const statusEl = document.getElementById("pad-status");
  const codeInput = document.getElementById("code-input");
  const connectBtn = document.getElementById("connect-btn");

  const client = new PadPeerClient((msg, ok) => {
    if (statusEl) {
      statusEl.textContent = msg;
      statusEl.classList.toggle("connected", Boolean(ok));
    }
  });

  const padUI = new PhoneControllerUI((state) => {
    client.sendState(state);
  });

  connectBtn?.addEventListener("click", () => {
    client.connect(codeInput?.value || "");
    client.sendState(padUI.state);
  });
}

function initTVMode() {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const codeEl = document.getElementById("room-code");
  const badgeEl = document.getElementById("conn-badge");
  const audio = new RetroAudio();
  const kb = new KeyboardInput();

  let padInput = createEmptyInput();
  let gameState = "TITLE"; // TITLE | PLAYING | VICTORY | GAMEOVER
  let lives = 3;
  let konamiBonus = false;
  let konamiIndex = 0;
  let prevButtons = {};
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

  const player = {
    x: 40,
    y: 120,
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
    prevA: false
  };

  function resetRun() {
    level = createLevel1();
    bullets = [];
    lives = konamiBonus ? 30 : 3;
    player.x = 40;
    player.y = 120;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.aimDir = "RIGHT";
    player.prone = false;
    player.inAir = true;
    player.weapon = "RIFLE";
    player.rapid = false;
    player.fireCooldown = 0;
    player.dropTimer = 0;
    player.invulnTimer = 2.0;
    player.dead = false;
    player.deathTimer = 0;
    gameState = "PLAYING";
    audio.unlock();
    audio.startBgm();
  }

  function respawnPlayer() {
    lives -= 1;
    if (lives <= 0) {
      lives = 0;
      gameState = "GAMEOVER";
      audio.stopBgm();
      return;
    }
    player.x = Math.max(24, level.camX + 28);
    player.y = 40;
    player.vx = 0;
    player.vy = 0;
    player.prone = false;
    player.inAir = true;
    player.weapon = "RIFLE";
    player.rapid = false;
    player.dead = false;
    player.invulnTimer = 2.5;
    audio.startBgm();
  }

  function mergeInput() {
    return {
      up: Boolean(padInput.up) || Boolean(kb.state.up),
      down: Boolean(padInput.down) || Boolean(kb.state.down),
      left: Boolean(padInput.left) || Boolean(kb.state.left),
      right: Boolean(padInput.right) || Boolean(kb.state.right),
      a: Boolean(padInput.a) || Boolean(kb.state.a),
      b: Boolean(padInput.b) || Boolean(kb.state.b),
      start: Boolean(padInput.start) || Boolean(kb.state.start),
      select: Boolean(padInput.select) || Boolean(kb.state.select)
    };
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

  const host = new TVPeerHost(
    (code) => {
      if (codeEl) codeEl.textContent = code;
    },
    (pkt) => {
      padInput = {
        up: Boolean(pkt.up ?? pkt.u),
        down: Boolean(pkt.down ?? pkt.d),
        left: Boolean(pkt.left ?? pkt.l),
        right: Boolean(pkt.right ?? pkt.r),
        a: Boolean(pkt.a),
        b: Boolean(pkt.b),
        start: Boolean(pkt.start ?? pkt.st),
        select: Boolean(pkt.select ?? pkt.sl)
      };
    },
    (online) => {
      if (!badgeEl) return;
      badgeEl.classList.toggle("online", online);
      badgeEl.classList.toggle("offline", !online);
    }
  );
  host.init();

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function update(dt) {
    elapsed += dt;
    const inp = mergeInput();
    const startJustPressed = inp.start && !prevButtons.start;

    if (gameState === "TITLE") {
      checkKonami(inp);
      if (startJustPressed) {
        resetRun();
      }
    } else if (gameState === "GAMEOVER" || gameState === "VICTORY") {
      if (startJustPressed) {
        resetRun();
      }
    } else if (gameState === "PLAYING") {
      if (player.dead) {
        player.deathTimer -= dt;
        if (player.deathTimer <= 0) {
          respawnPlayer();
        }
      } else {
        stepPlayerPhysics(player, inp, dt, level, audio);

        // Camera forward scroll (locks at Defense Wall arena)
        const maxCam = Math.max(0, level.width - 256);
        const targetCam = Math.min(maxCam, Math.max(level.camX, player.x - 96));
        level.camX = targetCam;
        if (maxCam > 0 && level.camX >= maxCam) {
          level.bossLocked = true;
        }

        // Firing
        const autofire = player.weapon === "MACHINE" || player.rapid;
        const shouldFire = autofire ? inp.b : (inp.b && !prevButtons.b);
        if (shouldFire && player.fireCooldown <= 0) {
          firePlayerWeapon(player, bullets, audio);
        }
        player.prevA = inp.a;
      }

      // Update enemies & capsules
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
          if (!player.dead && rectsOverlap(player, e)) {
            if (e.weaponCode === "R") {
              player.rapid = true;
            } else {
              player.weapon = e.weaponCode;
            }
            audio.powerup();
            level.enemies.splice(i, 1);
          }
        } else if (e.kind === "SOLDIER") {
          if (e.x < level.camX + 270 && e.x > level.camX - 30) {
            e.x += e.vx * dt;
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              e.shootTimer = 2.1;
              bullets.push({
                x: e.x,
                y: e.y + 8,
                vx: (player.x < e.x ? -1 : 1) * 95,
                vy: 0,
                w: 4,
                h: 4,
                fromPlayer: false,
                life: 2.5
              });
            }
            if (!player.dead && rectsOverlap(player, e)) {
              killPlayer(player, audio);
            }
          }
        } else if (e.kind === "TURRET" || e.kind === "CORE") {
          if (e.x < level.camX + 260) {
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              e.shootTimer = e.kind === "CORE" ? 1.6 : 1.9;
              const dx = player.x - e.x;
              const dy = player.y - e.y;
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

      // Update bullets & collisions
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
        } else if (!player.dead && rectsOverlap(b, player)) {
          bullets.splice(i, 1);
          killPlayer(player, audio);
        }
      }
    }

    prevButtons = { ...inp };
  }

  function render() {
    ctx.imageSmoothingEnabled = false;
    drawLevel1(ctx, level, elapsed);

    if (gameState === "TITLE") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
      ctx.fillRect(16, 36, 224, 168);

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "top";

      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 24px monospace";
      ctx.fillText("CONTRA", 128, 52);

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 11px monospace";
      ctx.fillText("A JOLEVER", 128, 86);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "9px monospace";
      ctx.fillText("KONAMI CODE: U U D D L R L R B A", 128, 120);

      ctx.fillStyle = konamiBonus ? "#4ade80" : "#94a3b8";
      ctx.fillText(konamiBonus ? "30 LIVES UNLOCKED!" : "STANDARD: 3 LIVES", 128, 140);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px monospace";
      ctx.fillText("PRESS START TO PLAY", 128, 174);
      ctx.restore();
      return;
    }

    for (const e of level.enemies) {
      drawEnemy(ctx, e, level.camX);
    }
    for (const b of bullets) {
      drawBullet(ctx, b, level.camX);
    }
    drawPlayer(ctx, player, level.camX);

    // Top-left NES HUD
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px monospace";
    ctx.fillText(`LIVES:${lives}`, 8, 28);
    ctx.fillText(`WPN:${player.weapon}${player.rapid ? "+R" : ""}`, 82, 28);

    // Core HP bar when at the Defense Wall arena or once damaged
    const core = level.enemies.find((e) => e.kind === "CORE");
    if (core && (level.bossLocked || core.hp < 32)) {
      const maxHp = 32;
      const ratio = Math.max(0, Math.min(1, core.hp / maxHp));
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
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

const params = new URLSearchParams(window.location.search);
if (params.get("pad") === "1") {
  initPadMode();
} else {
  initTVMode();
                                                }
