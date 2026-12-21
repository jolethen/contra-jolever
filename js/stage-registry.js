import { createEmptyInput } from "./controller.js";
import { createLevel1, drawLevel1 } from "./level1.js";
import { createLevel2, drawLevel2 } from "./level2.js";
import { createLevel3, drawLevel3 } from "./level3.js";

export const KONAMI_SEQ = ["u", "u", "d", "d", "l", "r", "l", "r", "b", "a"];
export const TOTAL_STAGES = 3;

export function buildStage(stageNum) {
  if (stageNum === 2) return createLevel2();
  if (stageNum === 3) return createLevel3();
  return createLevel1();
}

export function drawStage(ctx, stageNum, level, elapsed) {
  if (stageNum === 2) return drawLevel2(ctx, level, elapsed);
  if (stageNum === 3) return drawLevel3(ctx, level, elapsed);
  return drawLevel1(ctx, level, elapsed);
}

export function normalizePacket(pkt) {
  if (!pkt || typeof pkt !== "object") return createEmptyInput();
  return {
    up: Boolean(pkt.up ?? pkt.u),
    down: Boolean(pkt.down ?? pkt.d),
    left: Boolean(pkt.left ?? pkt.l),
    right: Boolean(pkt.right ?? pkt.r),
    a: Boolean(pkt.a),
    b: Boolean(pkt.b),
    start: Boolean(pkt.start ?? pkt.st),
    select: Boolean(pkt.select ?? pkt.sl)
  };
}

export function createPlayerState(slot, x, y, palette) {
  return {
    slot, palette, x, y, w: 12, h: 20, vx: 0, vy: 0,
    facing: 1, aimDir: "RIGHT", prone: false, inAir: true, moving: false,
    weapon: "RIFLE", rapid: false, fireCooldown: 0, dropTimer: 0,
    invulnTimer: 0, dead: false, deathTimer: 0, animTimer: 0,
    prevA: false, prevB: false, lives: 3
  };
}

export function getStageSpawn(stageNum, slot) {
  if (stageNum === 2) {
    return { x: slot === 2 ? 140 : 100, y: 1100 };
  }
  return { x: slot === 2 ? 24 : 40, y: 120 };
}
