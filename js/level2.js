export function createLevel2() {
  const width = 256;
  const height = 1200;
  const waterY = 1170;
  const camX = 0;
  const camY = height - 240; // Starts near bottom (960) and climbs toward 0

  // Note: physics checks top-surface landing when vy >= 0 and feet cross p.y
  const platforms = [
    // Starting base ledge near bottom
    { x: 0, y: 1120, w: 256, h: 24, kind: "ground" },

    // Climbing ledges spaced for ~40px jump arcs (y decreases as you climb)
    { x: 24, y: 1080, w: 92, h: 10, kind: "ledge" },
    { x: 140, y: 1040, w: 92, h: 10, kind: "ledge" },
    { x: 32, y: 998, w: 96, h: 10, kind: "ledge" },
    { x: 144, y: 956, w: 88, h: 10, kind: "ledge" },
    { x: 28, y: 914, w: 94, h: 10, kind: "ledge" },
    { x: 136, y: 872, w: 96, h: 10, kind: "ledge" },
    { x: 36, y: 830, w: 94, h: 10, kind: "ledge" },
    { x: 146, y: 788, w: 88, h: 10, kind: "ledge" },
    { x: 26, y: 746, w: 96, h: 10, kind: "ledge" },
    { x: 140, y: 704, w: 92, h: 10, kind: "ledge" },
    { x: 34, y: 662, w: 94, h: 10, kind: "ledge" },
    { x: 148, y: 620, w: 86, h: 10, kind: "ledge" },
    { x: 30, y: 578, w: 96, h: 10, kind: "ledge" },
    { x: 142, y: 536, w: 90, h: 10, kind: "ledge" },
    { x: 36, y: 494, w: 94, h: 10, kind: "ledge" },
    { x: 146, y: 452, w: 88, h: 10, kind: "ledge" },
    { x: 32, y: 410, w: 96, h: 10, kind: "ledge" },
    { x: 144, y: 368, w: 90, h: 10, kind: "ledge" },
    { x: 44, y: 324, w: 168, h: 12, kind: "ledge" },

    // Summit boss arena
    { x: 16, y: 278, w: 224, h: 14, kind: "ground" }
  ];

  const enemies = [
    // Capsules along the climb
    { id: 201, kind: "CAPSULE", weaponCode: "S", x: 160, y: 1010, baseY: 1010, phase: 0, w: 14, h: 8, hp: 1 },
    { id: 202, kind: "CAPSULE", weaponCode: "L", x: 64, y: 800, baseY: 800, phase: 1.4, w: 14, h: 8, hp: 1 },
    { id: 203, kind: "CAPSULE", weaponCode: "R", x: 168, y: 505, baseY: 505, phase: 2.2, w: 14, h: 8, hp: 1 },

    // Soldiers anchored flush to ledges (plat.y - 20)
    { id: 210, kind: "SOLDIER", x: 170, y: 1020, vx: -20, w: 12, h: 20, hp: 1, shootTimer: 1.6 },
    { id: 211, kind: "SOLDIER", x: 65, y: 810, vx: 20, w: 12, h: 20, hp: 1, shootTimer: 1.6 },
    { id: 212, kind: "SOLDIER", x: 175, y: 600, vx: -22, w: 12, h: 20, hp: 1, shootTimer: 1.5 },
    { id: 213, kind: "SOLDIER", x: 60, y: 390, vx: 22, w: 12, h: 20, hp: 1, shootTimer: 1.5 },

    // Waterfall wall turrets & Summit Core (tuned for fair Stage 2 pacing)
    { id: 220, kind: "TURRET", x: 16, y: 730, w: 16, h: 16, hp: 5, shootTimer: 2.0, flash: 0 },
    { id: 221, kind: "TURRET", x: 224, y: 520, w: 16, h: 16, hp: 5, shootTimer: 2.1, flash: 0 },
    { id: 222, kind: "TURRET", x: 36, y: 234, w: 16, h: 16, hp: 5, shootTimer: 2.0, flash: 0 },
    { id: 223, kind: "TURRET", x: 204, y: 234, w: 16, h: 16, hp: 5, shootTimer: 2.3, flash: 0 },
    { id: 224, kind: "CORE", x: 114, y: 228, w: 28, h: 28, hp: 22, shootTimer: 2.4, flash: 0 }
  ];

  return {
    name: "WATERFALL ASCENT",
    scrollMode: "VERTICAL",
    width,
    height,
    waterY,
    camX,
    camY,
    bossLocked: false,
    bossDefeated: false,
    platforms,
    enemies
  };
}

export function drawLevel2(ctx, level, time) {
  const camY = level.camY ?? 0;

  // Deep waterfall cavern backdrop
  ctx.fillStyle = "#061322";
  ctx.fillRect(0, 0, 256, 240);

  // Cascading vertical waterfall ribbons
  const shift = Math.round((time * 48) % 24);
  for (let x = 16; x < 240; x += 32) {
    ctx.fillStyle = "#0e3a66";
    ctx.fillRect(x, 0, 14, 240);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(x + 3, 0, 8, 240);

    ctx.fillStyle = "#bae6fd";
    for (let y = -24 + shift; y < 240; y += 24) {
      ctx.fillRect(x + 4, y, 2, 10);
      ctx.fillRect(x + 9, y + 8, 2, 8);
    }
  }

  // Left & right rocky canyon walls
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 14, 240);
  ctx.fillRect(242, 0, 14, 240);

  // Platforms (screen Y = world Y - camY)
  for (const p of level.platforms) {
    const sy = Math.round(p.y - camY);
    if (sy + p.h < 0 || sy > 240) continue;

    ctx.fillStyle = "#14532d";
    ctx.fillRect(p.x, sy, p.w, 4);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(p.x, sy, p.w, 2);

    ctx.fillStyle = "#334155";
    ctx.fillRect(p.x, sy + 4, p.w, Math.max(0, p.h - 4));
    ctx.fillStyle = "#64748b";
    ctx.fillRect(p.x + 2, sy + 5, Math.max(0, p.w - 4), 2);
  }

  // Bottom splash/water line if visible
  const wy = Math.round(level.waterY - camY);
  if (wy < 240) {
    ctx.fillStyle = "#1d6fe8";
    ctx.fillRect(0, wy, 256, 240 - wy);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, wy, 256, 2);
  }
}
