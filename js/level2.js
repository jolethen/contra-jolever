export function createLevel2() {
  const width = 1400;
  const height = 240;
  const waterY = 236;
  const camX = 0;
  const camY = 0;

  // Explicit spawn coordinates for game.js (player height ~20px -> feet at y: 220)
  const spawns = [
    { x: 28, y: 200 },
    { x: 50, y: 200 }
  ];

  const platforms = [
    // Segment 1: Entry deck + jump gap
    { x: 0, y: 220, w: 280, h: 20, kind: "ground" },
    { x: 120, y: 176, w: 76, h: 10, kind: "ledge" },

    // Segment 2: Bridge run (clear 36px gap from 280 -> 316)
    { x: 316, y: 220, w: 260, h: 20, kind: "ground" },
    { x: 380, y: 172, w: 92, h: 10, kind: "ledge" },

    // Segment 3: Mid-base deck (clear 36px gap from 576 -> 612)
    { x: 612, y: 220, w: 280, h: 20, kind: "ground" },
    { x: 690, y: 176, w: 84, h: 10, kind: "ledge" },
    { x: 790, y: 142, w: 72, h: 10, kind: "ledge" },

    // Segment 4: Final approach + Boss Arena (clear 36px gap from 892 -> 928)
    { x: 928, y: 220, w: 472, h: 20, kind: "ground" },
    { x: 1010, y: 174, w: 88, h: 10, kind: "ledge" }
  ];

  const enemies = [
    // Weapon capsules along the run
    { id: 201, kind: "CAPSULE", weaponCode: "S", x: 150, y: 150, baseY: 150, phase: 0, w: 14, h: 8, hp: 1 },
    { id: 202, kind: "CAPSULE", weaponCode: "L", x: 420, y: 146, baseY: 146, phase: 1.2, w: 14, h: 8, hp: 1 },
    { id: 203, kind: "CAPSULE", weaponCode: "R", x: 820, y: 116, baseY: 116, phase: 2.1, w: 14, h: 8, hp: 1 },

    // Soldiers anchored flush to ground/ledges (y = surface - 20)
    { id: 210, kind: "SOLDIER", x: 220, y: 200, vx: -18, w: 12, h: 20, hp: 1, shootTimer: 1.6 },
    { id: 211, kind: "SOLDIER", x: 490, y: 200, vx: -20, w: 12, h: 20, hp: 1, shootTimer: 1.5 },
    { id: 212, kind: "SOLDIER", x: 760, y: 200, vx: -22, w: 12, h: 20, hp: 1, shootTimer: 1.4 },
    { id: 213, kind: "SOLDIER", x: 1060, y: 200, vx: -20, w: 12, h: 20, hp: 1, shootTimer: 1.5 },

    // Wall turrets along the base run
    { id: 220, kind: "TURRET", x: 332, y: 204, w: 16, h: 16, hp: 5, shootTimer: 2.0, flash: 0 },
    { id: 221, kind: "TURRET", x: 628, y: 204, w: 16, h: 16, hp: 5, shootTimer: 2.1, flash: 0 },

    // Boss Gate at the right end (2 guards + sliding/reactor CORE)
    { id: 222, kind: "TURRET", x: 1230, y: 156, w: 16, h: 16, hp: 6, shootTimer: 1.9, flash: 0, role: "BOSS_GUARD" },
    { id: 223, kind: "TURRET", x: 1230, y: 204, w: 16, h: 16, hp: 6, shootTimer: 2.1, flash: 0, role: "BOSS_GUARD" },
    {
      id: 224,
      kind: "CORE",
      x: 1306,
      y: 158,
      baseY: 158,
      vy: 24,
      minY: 112,
      maxY: 192,
      w: 28,
      h: 28,
      hp: 24,
      shootTimer: 2.2,
      flash: 0,
      phase: 1
    }
  ];

  return {
    name: "BASE RUN",
    scrollMode: "HORIZONTAL",
    width,
    height,
    waterY,
    camX,
    camY,
    spawn: spawns[0],
    spawns,
    bossLocked: false,
    bossDefeated: false,
    platforms,
    enemies
  };
}

export function drawLevel2(ctx, level, time) {
  const camX = level.camX ?? 0;

  // Base corridor sky/backdrop
  ctx.fillStyle = "#09111e";
  ctx.fillRect(0, 0, 256, 240);

  // Distant industrial pillars & overhead girders
  const pillarOffset = Math.round((camX * 0.5) % 64);
  ctx.fillStyle = "#111c2e";
  for (let x = -pillarOffset; x < 256; x += 64) {
    ctx.fillRect(x, 0, 14, 220);
    ctx.fillRect(x + 24, 34, 16, 6);
  }

  // Animated hazard strip along the boss bulkhead
  const gateX = Math.round(1260 - camX);
  if (gateX < 256 && gateX + 140 > 0) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(gateX, 68, 140, 152);
    const stripeShift = Math.round((time * 24) % 16);
    ctx.fillStyle = "#eab308";
    for (let x = gateX - stripeShift; x < gateX + 140; x += 16) {
      ctx.fillRect(x, 68, 8, 6);
    }
  }

  // Platforms (screen X = world X - camX)
  for (const p of level.platforms) {
    const sx = Math.round(p.x - camX);
    if (sx + p.w < 0 || sx > 256) continue;

    ctx.fillStyle = p.kind === "ground" ? "#334155" : "#475569";
    ctx.fillRect(sx, p.y, p.w, p.h);

    ctx.fillStyle = p.kind === "ground" ? "#38bdf8" : "#94a3b8";
    ctx.fillRect(sx, p.y, p.w, 3);
  }

  // Pit / chasm glow beneath gaps
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 236, 256, 4);
}
