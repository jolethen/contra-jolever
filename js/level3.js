export function createLevel3() {
  const width = 1500;
  const waterY = 218;
  const camX = 0;

  const platforms = [
    { x: 0, y: 196, w: 460, h: 44, kind: "ground" },
    { x: 170, y: 146, w: 110, h: 10, kind: "ledge" },
    { x: 320, y: 118, w: 110, h: 10, kind: "ledge" },

    { x: 510, y: 184, w: 150, h: 24, kind: "ground" },
    { x: 710, y: 166, w: 150, h: 24, kind: "ground" },
    { x: 740, y: 114, w: 100, h: 10, kind: "ledge" },

    { x: 920, y: 196, w: 580, h: 44, kind: "ground" },
    { x: 1040, y: 144, w: 115, h: 10, kind: "ledge" },
    { x: 1210, y: 116, w: 115, h: 10, kind: "ledge" }
  ];

  const enemies = [
    { id: 301, kind: "CAPSULE", weaponCode: "S", x: 260, y: 82, baseY: 82, phase: 0.4, w: 14, h: 8, hp: 1 },
    { id: 302, kind: "CAPSULE", weaponCode: "L", x: 780, y: 74, baseY: 74, phase: 1.8, w: 14, h: 8, hp: 1 },
    { id: 303, kind: "CAPSULE", weaponCode: "R", x: 1150, y: 78, baseY: 78, phase: 2.7, w: 14, h: 8, hp: 1 },

    { id: 310, kind: "SOLDIER", x: 350, y: 176, vx: -34, w: 12, h: 20, hp: 1, shootTimer: 1.2 },
    { id: 311, kind: "SOLDIER", x: 580, y: 164, vx: -32, w: 12, h: 20, hp: 1, shootTimer: 1.3 },
    { id: 312, kind: "SOLDIER", x: 780, y: 146, vx: -35, w: 12, h: 20, hp: 1, shootTimer: 1.1 },
    { id: 313, kind: "SOLDIER", x: 1100, y: 176, vx: -36, w: 12, h: 20, hp: 1, shootTimer: 1.2 },

    { id: 320, kind: "TURRET", x: 1360, y: 152, w: 16, h: 16, hp: 10, shootTimer: 1.2, flash: 0 },
    { id: 321, kind: "TURRET", x: 1360, y: 104, w: 16, h: 16, hp: 10, shootTimer: 1.4, flash: 0 },
    { id: 322, kind: "CORE", x: 1415, y: 128, w: 30, h: 30, hp: 46, shootTimer: 1.45, flash: 0 }
  ];

  return {
    name: "ALIEN LAIR",
    scrollMode: "HORIZONTAL",
    width,
    waterY,
    camX,
    bossLocked: false,
    bossDefeated: false,
    platforms,
    enemies
  };
}

export function drawLevel3(ctx, level, time) {
  ctx.fillStyle = "#12061f";
  ctx.fillRect(0, 0, 256, 240);

  // Alien rib arches & glowing veins in background
  const span = 24;
  const start = Math.floor((level.camX * 0.5) / span) * span;
  const offset = Math.round(level.camX * 0.5) - start;
  const pulse = Math.round((Math.sin(time * 4) + 1) * 0.5 * 60);

  for (let sx = -offset - span; sx < 268; sx += span) {
    ctx.fillStyle = "#240d3d";
    ctx.fillRect(sx, 20, 10, 176);
    ctx.fillStyle = pulse > 30 ? "#a855f7" : "#7e22ce";
    ctx.fillRect(sx + 4, 32, 2, 140);
  }

  for (const p of level.platforms) {
    const sx = Math.round(p.x - level.camX);
    if (sx + p.w < 0 || sx > 256) continue;

    ctx.fillStyle = "#c084fc";
    ctx.fillRect(sx, p.y, p.w, 3);
    ctx.fillStyle = "#3b0764";
    ctx.fillRect(sx, p.y + 3, p.w, Math.max(0, p.h - 3));
    ctx.fillStyle = "#581c87";
    ctx.fillRect(sx + 2, p.y + 5, Math.max(0, p.w - 4), 4);
  }

  // Acid/energy hazard below
  const wy = level.waterY + Math.round(Math.sin(time * 6) * 1.5);
  ctx.fillStyle = "#7e22ce";
  ctx.fillRect(0, wy, 256, 240 - wy);
  ctx.fillStyle = "#e879f9";
  ctx.fillRect(0, wy, 256, 2);
     }
  
