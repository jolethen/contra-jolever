export function drawPlayer(ctx, p, camX) {
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
    return; // classic NES blink during respawn invulnerability
  }

  const x = Math.round(p.x - camX);
  const y = Math.round(p.y);
  const dir = p.facing >= 0 ? 1 : -1;
  const isP2 = p.palette === "RED" || p.slot === 2;

  const outline = "#090d16";
  const headband = isP2 ? "#facc15" : "#dc2626";
  const skin = "#eab686";
  const skinShade = "#b87a4b";
  const pants = isP2 ? "#dc2626" : "#1d4ed8";
  const pantsLight = isP2 ? "#fca5a5" : "#60a5fa";
  const gunDark = "#334155";
  const gunLight = "#cbd5e1";

  ctx.save();
  ctx.translate(x + p.w / 2, y + p.h / 2);

  // Tucked somersault jump
  if (p.inAir && !p.shooting) {
    const spin = p.animTimer * 16 * dir;
    ctx.rotate(spin);

    ctx.fillStyle = outline;
    ctx.fillRect(-6, -6, 12, 12);

    ctx.fillStyle = skin;
    ctx.fillRect(-4, -4, 8, 8);

    ctx.fillStyle = pants;
    ctx.fillRect(-4, 0, 8, 4);

    ctx.fillStyle = headband;
    ctx.fillRect(-8, -3, 4, 2);
    ctx.fillRect(-4, -4, 8, 2);

    ctx.restore();
    return;
  }

  // Lying flat prone pose
  if (p.prone) {
    ctx.scale(dir, 1);

    // Legs & boots stretched back
    ctx.fillStyle = outline;
    ctx.fillRect(-12, 1, 13, 6);
    ctx.fillStyle = pants;
    ctx.fillRect(-11, 2, 11, 4);
    ctx.fillStyle = pantsLight;
    ctx.fillRect(-8, 2, 3, 1);

    // Torso, head & headband forward
    ctx.fillStyle = outline;
    ctx.fillRect(0, 0, 10, 7);
    ctx.fillStyle = skin;
    ctx.fillRect(1, 1, 8, 5);
    ctx.fillStyle = headband;
    ctx.fillRect(1, 1, 6, 2);
    ctx.fillStyle = outline;
    ctx.fillRect(7, 3, 1, 1);

    // Hand & rifle barrel pointing forward
    ctx.fillStyle = skinShade;
    ctx.fillRect(5, 3, 3, 2);
    ctx.fillStyle = gunDark;
    ctx.fillRect(7, 2, 7, 3);
    ctx.fillStyle = gunLight;
    ctx.fillRect(8, 2, 5, 1);

    ctx.restore();
    return;
  }

  // Standing / running pose with articulated legs, torso, hands & rifle
  ctx.scale(dir, 1);
  const stride = p.moving ? Math.sin(p.animTimer * 18) * 3 : 0;
  const legLeftH = Math.max(4, Math.round(8 + stride));
  const legRightH = Math.max(4, Math.round(8 - stride));

  // Back leg & front leg (pants + outline + highlight)
  ctx.fillStyle = outline;
  ctx.fillRect(-5, 2, 4, legLeftH + 1);
  ctx.fillRect(1, 2, 4, legRightH + 1);

  ctx.fillStyle = pants;
  ctx.fillRect(-4, 2, 3, legLeftH);
  ctx.fillRect(2, 2, 3, legRightH);

  ctx.fillStyle = pantsLight;
  ctx.fillRect(2, 3, 1, 2);
  ctx.fillRect(-4, 3, 1, 2);

  // Muscular torso with shadow & highlight
  ctx.fillStyle = outline;
  ctx.fillRect(-5, -6, 10, 9);
  ctx.fillStyle = skin;
  ctx.fillRect(-4, -5, 8, 7);
  ctx.fillStyle = skinShade;
  ctx.fillRect(-4, -5, 2, 7);
  ctx.fillRect(-3, 0, 7, 2);

  // Head + headband & trailing tail
  ctx.fillStyle = outline;
  ctx.fillRect(-5, -14, 10, 8);
  ctx.fillStyle = headband;
  ctx.fillRect(-9, -13, 4, 2);
  ctx.fillStyle = skin;
  ctx.fillRect(-4, -13, 8, 6);
  ctx.fillStyle = headband;
  ctx.fillRect(-4, -13, 8, 2);
  ctx.fillStyle = outline;
  ctx.fillRect(2, -10, 1, 1);

  // Gun barrel + hands/arms per aim direction
  const aim = p.aimDir || "RIGHT";
  if (aim === "UP") {
    ctx.fillStyle = outline;
    ctx.fillRect(-1, -21, 5, 10);
    ctx.fillStyle = gunDark;
    ctx.fillRect(0, -20, 3, 8);
    ctx.fillStyle = gunLight;
    ctx.fillRect(1, -19, 1, 6);
    // Hands holding gun
    ctx.fillStyle = skin;
    ctx.fillRect(-1, -9, 5, 3);
    ctx.fillRect(-1, -5, 5, 3);
  } else if (aim === "UP_RIGHT") {
    ctx.fillStyle = outline;
    ctx.fillRect(3, -18, 9, 5);
    ctx.fillStyle = gunDark;
    ctx.fillRect(4, -17, 7, 3);
    ctx.fillStyle = gunLight;
    ctx.fillRect(5, -17, 5, 1);
    // Support & trigger hands
    ctx.fillStyle = skin;
    ctx.fillRect(1, -11, 3, 3);
    ctx.fillRect(4, -8, 3, 3);
  } else if (aim === "DOWN_RIGHT") {
    ctx.fillStyle = outline;
    ctx.fillRect(3, -2, 9, 5);
    ctx.fillStyle = gunDark;
    ctx.fillRect(4, -1, 7, 3);
    ctx.fillStyle = gunLight;
    ctx.fillRect(5, -1, 5, 1);
    // Hands
    ctx.fillStyle = skin;
    ctx.fillRect(1, -4, 3, 3);
    ctx.fillRect(4, -2, 3, 3);
  } else if (aim === "DOWN") {
    ctx.fillStyle = outline;
    ctx.fillRect(-1, 4, 5, 9);
    ctx.fillStyle = gunDark;
    ctx.fillRect(0, 5, 3, 7);
    ctx.fillStyle = gunLight;
    ctx.fillRect(1, 6, 1, 5);
    // Hands
    ctx.fillStyle = skin;
    ctx.fillRect(-1, 2, 5, 3);
  } else {
    // Classic forward rifle + both hands
    ctx.fillStyle = outline;
    ctx.fillRect(3, -7, 10, 5);
    ctx.fillStyle = gunDark;
    ctx.fillRect(4, -6, 8, 3);
    ctx.fillStyle = gunLight;
    ctx.fillRect(5, -6, 6, 1);
    // Hands gripping rifle
    ctx.fillStyle = skin;
    ctx.fillRect(1, -6, 3, 3);
    ctx.fillRect(6, -5, 3, 2);
  }

  ctx.restore();
}

export function drawEnemy(ctx, e, camX) {
  const x = Math.round(e.x - camX);
  const y = Math.round(e.y);
  if (x < -32 || x > 288) return;

  if (e.kind === "SOLDIER") {
    const step = Math.floor(performance.now() * 0.012) % 2;
    ctx.fillStyle = "#090d16";
    ctx.fillRect(x + 1, y, 10, 20);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(x + 2, y + 1, 7, 4);
    ctx.fillRect(x + 1, y + 5, 4, 5);
    ctx.fillRect(x + 5, y + 5, 4, 5);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 3, y + 10, 6, 5);
    ctx.fillStyle = "#f8fafc";
    if (step === 0) {
      ctx.fillRect(x + 2, y + 15, 3, 4);
      ctx.fillRect(x + 7, y + 14, 3, 5);
    } else {
      ctx.fillRect(x + 1, y + 14, 3, 5);
      ctx.fillRect(x + 6, y + 15, 4, 4);
    }
  } else if (e.kind === "TURRET") {
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(x - 1, y - 1, 18, 18);
    ctx.fillStyle = "#334155";
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x, y, 2, 2);
    ctx.fillRect(x + 14, y, 2, 2);
    ctx.fillRect(x, y + 14, 2, 2);
    ctx.fillRect(x + 14, y + 14, 2, 2);
    ctx.fillStyle = e.flash > 0 ? "#ffffff" : "#ef4444";
    ctx.fillRect(x + 5, y + 5, 5, 5);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x - 4, y + 8, 8, 3);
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
    // Outer armored housing
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(x, y, e.w, e.h);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, e.w - 1, e.h - 1);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 4, y + 4, e.w - 8, e.h - 8);

    // Corner rivets
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x + 2, y + 2, 2, 2);
    ctx.fillRect(x + e.w - 4, y + 2, 2, 2);
    ctx.fillRect(x + 2, y + e.h - 4, 2, 2);
    ctx.fillRect(x + e.w - 4, y + e.h - 4, 2, 2);

    // Pulsing central reactor eye
    const pulse = Math.sin(performance.now() * 0.01) > 0;
    ctx.fillStyle = e.flash > 0 ? "#ffffff" : (pulse ? "#ef4444" : "#f97316");
    ctx.fillRect(x + 8, y + 8, e.w - 16, e.h - 16);
    ctx.strokeStyle = "#fde047";
    ctx.strokeRect(x + 7.5, y + 7.5, e.w - 15, e.h - 15);
  }
}

export function drawBullet(ctx, b, camX) {
  const x = Math.round(b.x - camX);
  const y = Math.round(b.y);
  ctx.fillStyle = b.fromPlayer ? (b.color || "#fde047") : "#fb7185";
  ctx.fillRect(x - 2, y - 2, b.w || 5, b.h || 4);
    }
    
