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
  // Deep dark backdrop
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, 256, 240);

  // Ribbed dark tree trunks & top fern canopy along upper jungle
  const trunkSpan = 16;
  const trunkStart = Math.floor((level.camX * 0.5) / trunkSpan) * trunkSpan;
  const trunkOffset = Math.round(level.camX * 0.5) - trunkStart;

  for (let sx = -trunkOffset - trunkSpan; sx < 264; sx += trunkSpan) {
    ctx.fillStyle = "#0b130e";
    ctx.fillRect(sx, 24, 12, 82);
    ctx.fillStyle = "#182b1d";
    ctx.fillRect(sx + 2, 24, 2, 82);
    ctx.fillRect(sx + 7, 24, 2, 82);
  }

  // Hanging top palm/fern fronds
  const frondSpan = 16;
  const frondStart = Math.floor((level.camX * 0.65) / frondSpan) * frondSpan;
  const frondOffset = Math.round(level.camX * 0.65) - frondStart;

  for (let sx = -frondOffset - frondSpan; sx < 268; sx += frondSpan) {
    ctx.fillStyle = "#15803d";
    ctx.fillRect(sx + 4, 0, 8, 12);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(sx + 1, 8, 4, 12);
    ctx.fillRect(sx + 6, 10, 4, 14);
    ctx.fillRect(sx + 11, 8, 4, 12);
    ctx.fillStyle = "#bef264";
    ctx.fillRect(sx + 2, 16, 2, 8);
    ctx.fillRect(sx + 7, 18, 2, 10);
    ctx.fillRect(sx + 12, 16, 2, 8);
  }

  // Platforms (grass top cap + mossy olive boulder cliff face)
  for (const p of level.platforms) {
    const sx = Math.round(p.x - level.camX);
    if (sx + p.w < 0 || sx > 256) continue;

    // Grass cap & hanging grass blades
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(sx, p.y, p.w, 4);
    ctx.fillStyle = "#84cc16";
    ctx.fillRect(sx, p.y, p.w, 2);

    ctx.fillStyle = "#16a34a";
    for (let gx = 2; gx < p.w - 2; gx += 6) {
      ctx.fillRect(sx + gx, p.y + 4, 2, 3 + ((gx + Math.round(p.x)) % 3));
    }

    // Rock cliff body below grass
    const bodyY = p.y + 5;
    const bodyH = Math.max(0, p.h - 5);
    if (bodyH > 0) {
      ctx.fillStyle = "#11180d";
      ctx.fillRect(sx, bodyY, p.w, bodyH);

      const blockW = 14;
      const blockH = 12;
      for (let by = 0; by < bodyH; by += blockH) {
        const rowIndex = Math.floor(by / blockH);
        const stagger = (rowIndex % 2) * 7;
        for (let bx = -stagger; bx < p.w; bx += blockW) {
          const rx = sx + bx + 1;
          const ry = bodyY + by + 1;
          const rw = Math.min(blockW - 2, sx + p.w - rx);
          const rh = Math.min(blockH - 2, bodyY + bodyH - ry);
          if (rw <= 0 || rh <= 0) continue;

          ctx.fillStyle = "#4d5d1a";
          ctx.fillRect(rx, ry, rw, rh);

          if (rw >= 3 && rh >= 3) {
            ctx.fillStyle = "#7c8b28";
            ctx.fillRect(rx + 1, ry + 1, Math.max(1, rw - 3), Math.max(1, rh - 3));
          }
          if (rw >= 4 && rh >= 4) {
            ctx.fillStyle = "#a3b636";
            ctx.fillRect(rx + 2, ry + 1, Math.max(1, rw - 5), 2);
          }
        }
      }
    }

    // Small jungle bushes along upper ridge
    if (p.kind === "ledge" && p.y <= 150) {
      for (let bx = 8; bx < p.w - 10; bx += 18) {
        ctx.fillStyle = "#166534";
        ctx.fillRect(sx + bx, p.y - 4, 10, 4);
        ctx.fillStyle = "#65a30d";
        ctx.fillRect(sx + bx + 2, p.y - 5, 6, 3);
      }
    }
  }

  // Defense Wall structure near the end of Stage 1
  const wallX = Math.round(1415 - level.camX);
  if (wallX < 256 && wallX + 100 > 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(wallX, 72, 92, 124);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1;
    ctx.strokeRect(wallX + 0.5, 72.5, 91, 123);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(wallX + 6, 78, 80, 112);

    // Corner rivets on wall frame
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(wallX + 2, 74, 2, 2);
    ctx.fillRect(wallX + 88, 74, 2, 2);
    ctx.fillRect(wallX + 2, 192, 2, 2);
    ctx.fillRect(wallX + 88, 192, 2, 2);
  }

  // Animated water hazard with white foam ripples
  const waveOffset = Math.round(Math.sin(time * 5) * 1.5);
  const wy = level.waterY + waveOffset;
  ctx.fillStyle = "#1d6fe8";
  ctx.fillRect(0, wy, 256, 240 - wy);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, wy, 256, 2);
  const foamShift = Math.round((time * 24) % 12);
  for (let fx = -foamShift; fx < 256; fx += 12) {
    ctx.fillRect(fx, wy + 2, 6, 1);
    ctx.fillRect(fx + 3, wy + 6, 5, 1);
  }
    }
        
