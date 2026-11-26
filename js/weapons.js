import { aimVector } from "./physics.js";

export function firePlayerWeapon(player, bullets, audio) {
  const dir = aimVector(player.aimDir);
  const muzzleX = player.x + player.w / 2 + dir.x * 10;
  const muzzleY = player.y + (player.prone ? 4 : 8) + dir.y * 10;
  const baseSpeed = player.rapid ? 275 : 215;

  if (player.weapon === "SPREAD") {
    const baseAngle = Math.atan2(dir.y, dir.x);
    const spreads = [-0.28, -0.14, 0, 0.14, 0.28];
    for (const offset of spreads) {
      const a = baseAngle + offset;
      bullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(a) * baseSpeed,
        vy: Math.sin(a) * baseSpeed,
        w: 5,
        h: 5,
        dmg: 1,
        fromPlayer: true,
        color: "#38bdf8",
        life: 1.1
      });
    }
    player.fireCooldown = player.rapid ? 0.16 : 0.22;
    audio.shoot("SPREAD");
    return;
  }

  if (player.weapon === "LASER") {
    bullets.push({
      x: muzzleX,
      y: muzzleY,
      vx: dir.x * 340,
      vy: dir.y * 340,
      w: Math.abs(dir.x) > 0.5 ? 12 : 4,
      h: Math.abs(dir.y) > 0.5 ? 12 : 4,
      dmg: 2,
      fromPlayer: true,
      color: "#f472b6",
      life: 1.2
    });
    player.fireCooldown = player.rapid ? 0.14 : 0.2;
    audio.shoot("LASER");
    return;
  }

  if (player.weapon === "MACHINE") {
    bullets.push({
      x: muzzleX,
      y: muzzleY,
      vx: dir.x * (baseSpeed + 30),
      vy: dir.y * (baseSpeed + 30),
      w: 5,
      h: 4,
      dmg: 1,
      fromPlayer: true,
      color: "#fde047",
      life: 1.0
    });
    player.fireCooldown = player.rapid ? 0.07 : 0.1;
    audio.shoot("MACHINE");
    return;
  }

  // Default Rifle
  bullets.push({
    x: muzzleX,
    y: muzzleY,
    vx: dir.x * baseSpeed,
    vy: dir.y * baseSpeed,
    w: 5,
    h: 4,
    dmg: 1,
    fromPlayer: true,
    color: "#fde047",
    life: 1.0
  });
  player.fireCooldown = player.rapid ? 0.13 : 0.18;
  audio.shoot("RIFLE");
      }
