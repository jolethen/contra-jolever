export function resolveAim(input, facing, prone, inAir) {
  if (prone) {
    return facing >= 0 ? "RIGHT" : "LEFT";
  }

  const u = Boolean(input.up);
  const d = Boolean(input.down);
  const l = Boolean(input.left);
  const r = Boolean(input.right);

  if (u && r) return "UP_RIGHT";
  if (u && l) return "UP_LEFT";
  if (d && r && inAir) return "DOWN_RIGHT";
  if (d && l && inAir) return "DOWN_LEFT";
  if (u) return "UP";
  if (d && inAir) return "DOWN";
  if (r) return "RIGHT";
  if (l) return "LEFT";
  return facing >= 0 ? "RIGHT" : "LEFT";
}

export function aimVector(aimDir) {
  switch (aimDir) {
    case "UP": return { x: 0, y: -1 };
    case "UP_RIGHT": return { x: 0.7071, y: -0.7071 };
    case "UP_LEFT": return { x: -0.7071, y: -0.7071 };
    case "DOWN": return { x: 0, y: 1 };
    case "DOWN_RIGHT": return { x: 0.7071, y: 0.7071 };
    case "DOWN_LEFT": return { x: -0.7071, y: 0.7071 };
    case "LEFT": return { x: -1, y: 0 };
    case "RIGHT":
    default: return { x: 1, y: 0 };
  }
}

export function stepPlayerPhysics(player, input, dt, level, audio) {
  if (!player || player.dead) return;

  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }
  if (player.fireCooldown > 0) {
    player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  }

  const moveSpeed = 96; // px/sec at 256x240 scale
  const gravity = 460;
  const jumpVel = -195;

  const pressingLeft = Boolean(input.left);
  const pressingRight = Boolean(input.right);
  const pressingDown = Boolean(input.down);
  const pressingJump = Boolean(input.a);
  const pressingFire = Boolean(input.b);
  const jumpJustPressed = pressingJump && !Boolean(player.prevA);

  const standingOnLedge = !player.inAir && level.platforms.some((plat) => {
    if (plat.kind !== "ledge") return false;
    const withinX = player.x + player.w > plat.x + 2 && player.x < plat.x + plat.w - 2;
    const onTop = Math.abs((player.y + player.h) - plat.y) <= 2;
    return withinX && onTop;
  });

  // Require down + fresh jump on a ledge (and not holding B) to drop through
  const dropThrough = pressingDown && jumpJustPressed && standingOnLedge && !pressingFire;

  const prevH = player.h || 20;

  if (!player.inAir && pressingDown && !pressingLeft && !pressingRight && !dropThrough) {
    player.prone = true;
    player.vx = 0;
    player.moving = false;
  } else {
    player.prone = false;
    if (pressingLeft && !pressingRight) {
      player.vx = -moveSpeed;
      player.facing = -1;
      player.moving = true;
    } else if (pressingRight && !pressingLeft) {
      player.vx = moveSpeed;
      player.facing = 1;
      player.moving = true;
    } else {
      player.vx = 0;
      player.moving = false;
    }
  }

  // Hitbox adjusts when prone; keep feet anchored when standing back up on ground
  const nextH = player.prone ? 8 : 20;
  if (!player.inAir && nextH > prevH) {
    player.y -= nextH - prevH;
  }
  player.h = nextH;

  if (dropThrough) {
    player.dropTimer = 0.22;
    player.inAir = true;
    player.y += 2;
  } else if (jumpJustPressed && !player.inAir && !player.prone) {
    player.vy = jumpVel;
    player.inAir = true;
    audio.jump();
  }

  if (player.dropTimer > 0) {
    player.dropTimer = Math.max(0, player.dropTimer - dt);
  }

  // Horizontal movement & camera clamp
  const prevX = player.x;
  player.x += player.vx * dt;
  const minX = Math.max(0, level.camX);
  const maxX = Math.min(level.width - player.w, level.camX + 256 - player.w);
  if (player.x < minX) player.x = minX;
  if (player.x > maxX) player.x = maxX;
  if (player.x === prevX && player.moving) {
    player.moving = false;
  }

  // Vertical movement & platform landing
  const prevBottom = player.y + player.h;
  player.vy += gravity * dt;
  player.y += player.vy * dt;
  const nextBottom = player.y + player.h;

  let landed = false;
  if (player.vy >= 0) {
    for (const plat of level.platforms) {
      if (player.dropTimer > 0 && plat.kind === "ledge") continue;
      const withinX = player.x + player.w > plat.x + 2 && player.x < plat.x + plat.w - 2;
      if (withinX && prevBottom <= plat.y + 4 && nextBottom >= plat.y) {
        player.y = plat.y - player.h;
        player.vy = 0;
        landed = true;
        break;
      }
    }
  }

  player.inAir = !landed;
  player.prevA = pressingJump;
  player.animTimer += dt;
  player.aimDir = resolveAim(input, player.facing, player.prone, player.inAir);

  // Falling into water pit kills immediately
  if (player.y > level.waterY) {
    killPlayer(player, audio);
  }
}

export function killPlayer(player, audio) {
  if (!player || player.dead || player.invulnTimer > 0) return;
  player.dead = true;
  player.deathTimer = 1.1;
  player.weapon = "RIFLE";
  player.rapid = false;
  audio.playerDeath();
}
