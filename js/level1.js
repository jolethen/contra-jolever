export function createLevel1() {
  const width = 1600;
  const waterY = 216;
  const camX = 0;

  const platforms = [
    // Starting upper ridge & lower jungle floor
    { x: 0, y: 150, w: 220, h: 16, kind: "ledge" },
    { x: 0, y: 196, w: 520, h: 44, kind: "ground" },
    { x: 240, y: 144, w: 120, h: 10, kind: "ledge" },
    { x: 400, y: 124, w: 130, h: 10, kind: "ledge" },

    // Mid-jungle islands over water
    { x: 560, y: 188, w: 140, h: 20, kind: "ground" },
    { x: 610, y: 136, w: 110, h: 10, kind: "ledge" },
    { x: 750, y: 176, w: 160, h: 24, kind: "ground" },

    // Approach to Defense Wall base
    { x: 960, y: 196, w: 640, h: 44, kind: "ground" },
    { x: 1080, y: 148, w: 120, h: 10, kind: "ledge" },
    { x: 1240, y: 122, w: 110, h: 10, kind: "ledge" }
  ];

  const enemies = [
    // Flying weapon capsules
    { id: 1, kind: "CAPSULE", weaponCode: "S", x: 310, y: 84, baseY: 84, phase: 0, w: 14, h: 8, hp: 1 },
    { id: 2, kind: "CAPSULE", weaponCode: "M", x: 650, y: 76, baseY: 76, phase: 1.5, w: 14, h: 8, hp: 1 },
    { id: 3, kind: "CAPSULE", weaponCode: "L", x: 1030, y: 88, baseY: 88, phase: 2.4, w: 14, h: 8, hp: 1 },
    { id: 4, kind: "CAPSULE", weaponCode: "R", x: 1260, y: 74, baseY: 74, phase: 0.8, w: 14, h: 8, hp: 1 },

    // Jungle foot soldiers
    { id: 10, kind: "SOLDIER", x: 340, y: 176, vx: -28, w: 12, h: 20, hp: 1, shootTimer: 1.4 },
    { id: 11, kind: "SOLDIER", x: 470, y: 104, vx: -24, w: 12, h: 20, hp: 1, shootTimer: 1.8 },
    { id: 12, kind: "SOLDIER", x: 640, y: 168, vx: -30, w: 12, h: 20, hp: 1, shootTimer: 1.2 },
    { id: 13, kind: "SOLDIER", x: 820, y: 156, vx: -28, w: 12, h: 20, hp: 1, shootTimer: 1.6 },
    { id: 14, kind: "SOLDIER", x: 1140, y: 176, vx: -32, w: 12, h: 20, hp: 1, shootTimer: 1.3 },

    // Defense Wall turrets & central core
    { id: 20, kind: "TURRET", x: 1420, y: 152, w: 16, h: 16, hp: 8, shootTimer: 1.3, flash: 0 },
    { id: 21, kind: "TURRET", x: 1420, y: 106, w: 16, h: 16, hp: 8, shootTimer: 1.7, flash: 0 },
    { id: 22, kind: "CORE", x: 1470, y: 132, w: 28, h: 28, hp: 32, shootTimer: 2.0, flash: 0 }
  ];

  return {
    width,
    waterY,
    camX,
    bossLocked: false,
    bossDefeated: false,
    platforms,
    enemies
  };
}

export function drawLevel1(ctx, level, time) {
  // Deep night jungle sky
  ctx.fillStyle = "#060d1a";
  ctx.fillRect(0, 0, 256, 240);

  // Subtle parallax stars
  ctx.fillStyle = "#94a3b8";
  for (let i = 0; i < 24; i++) {
    const starX = (((i * 43 - Math.floor(level.camX * 0.15)) % 256) + 256) % 256;
    const starY = (i * 19) % 72;
    ctx.fillRect(starX, starY, 1, 1);
  }

  // Midground jungle canopy & trunks
  ctx.fillStyle = "#0f2922";
  for (let i = 0; i < 16; i++) {
    const bx = Math.round(i * 44 - ((level.camX * 0.35) % 44));
    ctx.fillRect(bx, 68, 26, 148);
    ctx.fillStyle = "#14382c";
    ctx.fillRect(bx - 4, 58, 34, 14);
    ctx.fillStyle = "#0f2922";
  }

  // Platforms (grass top cap + earthy base)
  for (const p of level.platforms) {
    const sx = Math.round(p.x - level.camX);
    if (sx + p.w < 0 || sx > 256) continue;

    ctx.fillStyle = p.kind === "ground" ? "#15803d" : "#4ade80";
    ctx.fillRect(sx, p.y, p.w, 5);

    ctx.fillStyle = "#5c3317";
    ctx.fillRect(sx, p.y + 5, p.w, Math.max(0, p.h - 5));

    ctx.fillStyle = "#3e220f";
    for (let tx = 6; tx < p.w - 8; tx += 16) {
      ctx.fillRect(sx + tx, p.y + 8, 6, 4);
    }
  }

  // Defense Wall structure near the end of Stage 1
  const wallX = Math.round(1415 - level.camX);
  if (wallX < 256 && wallX + 100 > 0) {
    ctx.fillStyle = "#334155";
    ctx.fillRect(wallX, 72, 92, 124);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(wallX + 8, 80, 76, 108);
    ctx.fillStyle = "#475569";
    ctx.fillRect(wallX + 16, 90, 60, 8);
  }

  // Animated water hazard
  const waveOffset = Math.round(Math.sin(time * 5) * 2);
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(0, level.waterY + waveOffset, 256, 240 - level.waterY);
  ctx.fillStyle = "#7dd3fc";
  ctx.fillRect(0, level.waterY + waveOffset, 256, 2);
}
