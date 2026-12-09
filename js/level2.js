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

    // Climbing ledges going upward (y decreases as you climb)
    { x: 24, y: 1055, w: 84, h: 10, kind: "ledge" },
    { x: 144, y: 995, w: 88, h: 10, kind: "ledge" },
    { x: 36, y: 930, w: 96, h: 10, kind: "ledge" },
    { x: 152, y: 865, w: 84, h: 10, kind: "ledge" },
    { x: 20, y: 795, w: 90, h: 10, kind: "ledge" },
    { x: 132, y: 730, w: 100, h: 10, kind: "ledge" },
    { x: 42, y: 660, w: 92, h: 10, kind: "ledge" },
    { x: 150, y: 590, w: 86, h: 10, kind: "ledge" },
    { x: 28, y: 520, w: 94, h: 10, kind: "ledge" },
    { x: 140, y: 450, w: 92, h: 10, kind: "ledge" },
    { x: 32, y: 380, w: 96, h: 10, kind: "ledge" },
    { x: 146, y: 310, w: 88, h: 10, kind: "ledge" },
    { x: 48, y: 240, w: 160, h: 12, kind: "ledge" },

    // Summit boss arena
    { x: 16, y: 165, w: 224, h: 14, kind: "ground" }
  ];

  const enemies = [
    // Capsules along the climb
    { id: 201, kind: "CAPSULE", weaponCode: "S", x: 160, y: 950, baseY: 950, phase: 0, w: 14, h: 8, hp: 1 },
    { id: 202, kind: "CAPSULE", weaponCode: "L", x: 64, y: 750, baseY: 750, phase: 1.4, w: 14, h: 8, hp: 1 },
    { id: 203, kind: "CAPSULE", weaponCode: "R", x: 168, y: 480, baseY: 480, phase: 2.2, w: 14, h: 8, hp: 1 },

    // Soldiers patrolling ledges
    { id: 210, kind: "SOLDIER", x: 170, y: 975, vx: -20, w: 12, h: 20, hp: 1, shootTimer: 1.5 },
    { id: 211, kind: "SOLDIER", x: 65, y: 775, vx: 20, w: 12, h: 20, hp: 1, shootTimer: 1.4 },
    { id: 212, kind: "SOLDIER", x: 175, y: 570, vx: -22, w: 12, h: 20, hp: 1, shootTimer: 1.3 },
    { id: 213, kind: "SOLDIER", x: 60, y: 360, vx: 22, w: 12, h: 20, hp: 1, shootTimer: 1.2 },

    // Waterfall wall turrets & Summit Core
    { id: 220, kind: "TURRET", x: 24, y: 636, w: 16, h: 16, hp: 9, shootTimer: 1.5, flash: 0 },
    { id: 221, kind: "TURRET", x: 216, y: 426, w: 16, h: 16, hp: 9, shootTimer: 1.6, flash: 0 },
    { id: 222, kind: "TURRET", x: 36, y: 120, w: 16, h: 16, hp: 10, shootTimer: 1.4, flash: 0 },
    { id: 223, kind: "TURRET", x: 204, y: 120, w: 16, h: 16, hp: 10, shootTimer: 1.7, flash: 0 },
    { id: 224, kind: "CORE", x: 114, y: 112, w: 28, h: 28, hp: 38, shootTimer: 1.7, flash: 0 }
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
    
