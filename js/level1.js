export function createLevel1() {
  const width = 1680;
  const height = 240;
  const waterY = 216;
  const camX = 0;
  const camY = 0;

  const spawns = [
    { x: 28, y: 176 },
    { x: 48, y: 176 }
  ];

  // Standalone timber-and-steel bridge span over open water (does not chain into a mid island)
  const bridges = [
    {
      id: "bridge_a",
      x: 340,
      y: 192,
      segW: 28,
      segCount: 4,
      h: 12,
      triggered: false,
      elapsed: 0,
      stepDelay: 0.22,
      segments: Array.from({ length: 4 }, (_, idx) => ({
        index: idx,
        collapsed: false,
        blastTimer: 0
      }))
    }
  ];

  const platforms = [
    // Starting jungle bank & ledges
    { x: 0, y: 196, w: 340, h: 44, kind: "ground" },
    { x: 110, y: 152, w: 120, h: 10, kind: "ledge" },
    { x: 245, y: 132, w: 86, h: 10, kind: "ledge" },

    // Detached Bridge A segments (non-lethal collapse -> drops to waterY)
    { x: 340, y: 192, w: 28, h: 12, kind: "bridge", bridgeId: "bridge_a", segIndex: 0 },
    { x: 368, y: 192, w: 28, h: 12, kind: "bridge", bridgeId: "bridge_a", segIndex: 1 },
    { x: 396, y: 192, w: 28, h: 12, kind: "bridge", bridgeId: "bridge_a", segIndex: 2 },
    { x: 424, y: 192, w: 28, h: 12, kind: "bridge", bridgeId: "bridge_a", segIndex: 3 },

    // Upper Cliff & Turret Approach (after open river gap from 452 -> 696)
    { x: 696, y: 196, w: 660, h: 44, kind: "ground" },
    { x: 750, y: 156, w: 112, h: 10, kind: "ledge" },
    { x: 895, y: 132, w: 124, h: 10, kind: "ledge" },
    { x: 1055, y: 114, w: 120, h: 10, kind: "ledge" },
    { x: 1205, y: 144, w: 118, h: 10, kind: "ledge" },

    // Castle forecourt & Defense Wall base
    { x: 1356, y: 196, w: 324, h: 44, kind: "ground" }
  ];

  const enemies = [
    // Weapon capsules along the run
    { id: 1, kind: "CAPSULE", weaponCode: "S", x: 265, y: 86, baseY: 86, phase: 0, w: 14, h: 8, hp: 1 },
    { id: 2, kind: "CAPSULE", weaponCode: "M", x: 520, y: 86, baseY: 86, phase: 1.4, w: 14, h: 8, hp: 1 },
    { id: 3, kind: "CAPSULE", weaponCode: "L", x: 940, y: 82, baseY: 82, phase: 2.2, w: 14, h: 8, hp: 1 },
    { id: 4, kind: "CAPSULE", weaponCode: "R", x: 1240, y: 88, baseY: 88, phase: 0.9, w: 14, h: 8, hp: 1 },

    // Jungle foot soldiers & cliff/pop-up threats
    { id: 10, kind: "SOLDIER", x: 240, y: 176, vx: -26, w: 12, h: 20, hp: 1, shootTimer: 1.5 },
    { id: 11, kind: "SOLDIER", x: 790, y: 136, vx: -24, w: 12, h: 20, hp: 1, shootTimer: 1.6 },
    { id: 12, kind: "SOLDIER", x: 1090, y: 94, vx: -26, w: 12, h: 20, hp: 1, shootTimer: 1.4 },
    { id: 13, kind: "TURRET", x: 860, y: 180, w: 16, h: 16, hp: 4, shootTimer: 1.9, flash: 0, role: "CLIFF_CANNON" },
    { id: 14, kind: "TURRET", x: 1165, y: 180, w: 16, h: 16, hp: 4, shootTimer: 2.0, flash: 0, role: "POPUP_THREAT" },

    // Castle Defense Wall: Rotating Gun, Ledders, 2 Destroi cannons, central CORE
    { id: 20, kind: "TURRET", x: 1396, y: 180, w: 16, h: 16, hp: 5, shootTimer: 1.8, flash: 0, role: "ROTATING_GUN" },
    { id: 21, kind: "TURRET", x: 1414, y: 74, w: 16, h: 16, hp: 5, shootTimer: 2.1, flash: 0, role: "LEDGER_GUARD" },
    { id: 22, kind: "TURRET", x: 1484, y: 74, w: 16, h: 16, hp: 5, shootTimer: 2.2, flash: 0, role: "LEDGER_GUARD" },
    { id: 23, kind: "TURRET", x: 1424, y: 126, w: 16, h: 16, hp: 6, shootTimer: 1.9, flash: 0, role: "DESTROI_CANNON" },
    { id: 24, kind: "TURRET", x: 1424, y: 162, w: 16, h: 16, hp: 6, shootTimer: 2.0, flash: 0, role: "DESTROI_CANNON" },
    { id: 25, kind: "CORE", x: 1476, y: 164, w: 28, h: 28, hp: 20, shootTimer: 2.3, flash: 0, role: "DEFENSE_CORE" }
  ];

  return {
    name: "JUNGLE",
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
    bridges,
    platforms,
    enemies
  };
}

export function stepLevel1Bridges(level, dt, players = [], audio = null) {
  if (!level?.bridges?.length || !level.platforms?.length) return;

  const activePlayers = players.filter((p) => p && !p.dead && p.lives > 0);
  for (const bridge of level.bridges) {
    const spanEnd = bridge.x + bridge.segW * bridge.segCount;
    if (!bridge.triggered) {
      const entered = activePlayers.some(
        (p) => p.x + p.w >= bridge.x + 12 && p.x <= spanEnd && p.y + p.h >= bridge.y - 24
      );
      if (entered) bridge.triggered = true;
    }
    if (!bridge.triggered) continue;

    bridge.elapsed += dt;
    for (const seg of bridge.segments) {
      if (seg.blastTimer > 0) seg.blastTimer = Math.max(0, seg.blastTimer - dt);
      const triggerAt = seg.index * bridge.stepDelay;
      if (!seg.collapsed && bridge.elapsed >= triggerAt) {
        seg.collapsed = true;
        seg.blastTimer = 0.35;
        audio?.explosion?.();
        const platIdx = level.platforms.findIndex(
          (pl) => pl.kind === "bridge" && pl.bridgeId === bridge.id && pl.segIndex === seg.index
        );
        if (platIdx !== -1) level.platforms.splice(platIdx, 1);
      }
    }
  }
}

export function drawLevel1(ctx, level, time) {
  const camX = level.camX ?? 0;

  // Deep dark backdrop
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, 256, 240);

  // Ribbed dark tree trunks along upper jungle
  const trunkSpan = 16;
  const trunkStart = Math.floor((camX * 0.5) / trunkSpan) * trunkSpan;
  const trunkOffset = Math.round(camX * 0.5) - trunkStart;

  for (let sx = -trunkOffset - trunkSpan; sx < 264; sx += trunkSpan) {
    ctx.fillStyle = "#0b130e";
    ctx.fillRect(sx, 24, 12, 82);
    ctx.fillStyle = "#182b1d";
    ctx.fillRect(sx + 2, 24, 2, 82);
    ctx.fillRect(sx + 7, 24, 2, 82);
  }

  // Hanging top palm/fern fronds
  const frondSpan = 16;
  const frondStart = Math.floor((camX * 0.65) / frondSpan) * frondSpan;
  const frondOffset = Math.round(camX * 0.65) - frondStart;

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

  // Platforms & detached timber-and-steel bridge
  for (const p of level.platforms) {
    const sx = Math.round(p.x - camX);
    if (sx + p.w < 0 || sx > 256) continue;

    if (p.kind === "bridge") {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(sx, p.y, p.w, p.h);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(sx, p.y, p.w, 3);
      ctx.fillStyle = "#475569";
      ctx.fillRect(sx + 2, p.y + p.h - 3, Math.max(0, p.w - 4), 3);
      continue;
    }

    ctx.fillStyle = "#22c55e";
    ctx.fillRect(sx, p.y, p.w, 4);
    ctx.fillStyle = "#84cc16";
    ctx.fillRect(sx, p.y, p.w, 2);

    ctx.fillStyle = "#16a34a";
    for (let gx = 2; gx < p.w - 2; gx += 6) {
      ctx.fillRect(sx + gx, p.y + 4, 2, 3 + ((gx + Math.round(p.x)) % 3));
    }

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

    if (p.kind === "ledge" && p.y <= 156) {
      for (let bx = 8; bx < p.w - 10; bx += 18) {
        ctx.fillStyle = "#166534";
        ctx.fillRect(sx + bx, p.y - 4, 10, 4);
        ctx.fillStyle = "#65a30d";
        ctx.fillRect(sx + bx + 2, p.y - 5, 6, 3);
      }
    }
  }

  // Sequential bridge blast puffs (non-lethal visual feedback)
  for (const bridge of level.bridges || []) {
    for (const seg of bridge.segments) {
      if (seg.blastTimer <= 0) continue;
      const bx = Math.round(bridge.x + seg.index * bridge.segW - camX);
      if (bx + bridge.segW < 0 || bx > 256) continue;
      const pulse = Math.round(seg.blastTimer * 28);
      ctx.fillStyle = pulse % 2 === 0 ? "#f97316" : "#fde047";
      ctx.fillRect(bx + 2, bridge.y - 8, bridge.segW - 4, 14);
    }
  }

  // Castle fortress housing the final turrets & core
  const castleX = Math.round(1396 - camX);
  if (castleX < 256 && castleX + 148 > 0) {
    // Left & right flanking towers
    ctx.fillStyle = "#475569";
    ctx.fillRect(castleX, 58, 22, 138);
    ctx.fillRect(castleX + 114, 58, 22, 138);

    // Main keep wall
    ctx.fillStyle = "#64748b";
    ctx.fillRect(castleX + 18, 76, 100, 120);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(castleX + 24, 84, 88, 108);

    // Crenellations / battlements across towers & keep
    ctx.fillStyle = "#94a3b8";
    for (let tx = castleX; tx < castleX + 136; tx += 12) {
      ctx.fillRect(tx, 50, 7, 8);
    }

    // Stone masonry joints
    ctx.fillStyle = "#334155";
    for (let ry = 88; ry < 188; ry += 14) {
      ctx.fillRect(castleX + 24, ry, 88, 2);
    }

    // Upper Ledder parapet trim & recessed core arch
    ctx.fillStyle = "#475569";
    ctx.fillRect(castleX + 18, 102, 100, 4);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(castleX + 74, 152, 38, 44);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.strokeRect(castleX + 74.5, 152.5, 37, 43);

    // Corner rivets
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(castleX + 3, 62, 2, 2);
    ctx.fillRect(castleX + 131, 62, 2, 2);
    ctx.fillRect(castleX + 3, 191, 2, 2);
    ctx.fillRect(castleX + 131, 191, 2, 2);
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
