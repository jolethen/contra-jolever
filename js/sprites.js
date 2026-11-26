export function drawPlayer(ctx, p, camX) {
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
    return; // classic NES blink during respawn invulnerability
  }

  const x = Math.round(p.x - camX);
  const y = Math.round(p.y);
  const dir = p.facing >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(x + p.w / 2, y + p.h / 2);

  if (p.inAir && !p.shooting) {
    // Tucked somersault jump
    const spin = (p.animTimer * 16) * dir;
    ctx.rotate(spin);
    ctx.fillStyle = "#3b82f6"; // blue headband/shirt
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = "#f59e0b"; // skin/gear
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = "#ef4444"; // red headband tail
    ctx.fillRect(-7, -2, 3, 2);
    ctx.restore();
    return;
  }

  if (p.prone) {
    // Lying flat prone pose
    ctx.scale(dir, 1);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(-10, 1, 14, 5);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(2, 0, 5, 4);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-12, 1, 4, 2);
    // Rifle barrel
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(6, 2, 7, 2);
    ctx.restore();
    return;
  }

  // Standing / running pose
  ctx.scale(dir, 1);
  const stride = Math.sin(p.animTimer * 18) * 3;

  // Legs
  ctx.fillStyle = "#1e3a8a";
  ctx.fillRect(-4, 2, 3, 8 + (p.moving ? stride : 0));
  ctx.fillRect(1, 2, 3, 8 - (p.moving ? stride : 0));

  // Torso
  ctx.fillStyle = "#3b82f6";
  ctx.fillRect(-5, -6, 10, 9);

  // Head + red headband
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(-4, -13, 8, 7);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(-4, -12, 8, 2);
  ctx.fillRect(-8, -12, 4, 2);

  // Gun arm / aim barrel
  ctx.fillStyle = "#e2e8f0";
  const aim = p.aimDir;
  if (aim === "UP") {
    ctx.fillRect(0, -20, 3, 8);
  } else if (aim === "UP_RIGHT") {
    ctx.fillRect(4, -17, 7, 3);
  } else if (aim === "DOWN_RIGHT") {
    ctx.fillRect(4, -1, 7, 3);
  } else if (aim === "DOWN") {
    ctx.fillRect(0, 5, 3, 7);
  } else {
    ctx.fillRect(4, -6, 8, 3);
  }

  ctx.restore();
}

export function drawEnemy(ctx, e, camX) {
  const x = Math.round(e.x - camX);
  const y = Math.round(e.y);
  if (x < -32 || x > 288) return;

  if (e.kind === "SOLDIER") {
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(x + 2, y, 8, 5); // red beret/helmet
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x + 2, y + 5, 8, 5);
    ctx.fillStyle = "#475569";
    ctx.fillRect(x + 1, y + 10, 10, 10);
  } else if (e.kind === "TURRET") {
    ctx.fillStyle = "#64748b";
    ctx.fillRect(x, y + 4, 16, 12);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x + 4, y + 6, 8, 6);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(x - 4, y + 8, 6, 3);
  } else if (e.kind === "CAPSULE") {
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x, y, 14, 8);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x + 7, y, 7, 8);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, 13, 7);
  } else if (e.kind === "POWERUP") {
    ctx.fillStyle = e.hp > 0 ? "#1d4ed8" : "#1d4ed8";
    ctx.fillRect(x, y, 12, 12);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px monospace";
    ctx.fillText(e.weaponCode || "S", x + 3, y + 9);
  } else if (e.kind === "CORE") {
    ctx.fillStyle = e.flash > 0 ? "#ffffff" : "#ef4444";
    ctx.fillRect(x, y, e.w, e.h);
    ctx.strokeStyle = "#fde047";
    ctx.strokeRect(x + 2, y + 2, e.w - 4, e.h - 4);
  }
}

export function drawBullet(ctx, b, camX) {
  const x = Math.round(b.x - camX);
  const y = Math.round(b.y);
  ctx.fillStyle = b.fromPlayer ? (b.color || "#fde047") : "#fb7185";
  ctx.fillRect(x - 2, y - 2, b.w || 5, b.h || 4);
    }
  
