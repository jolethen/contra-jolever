export function createEmptyInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
    select: false
  };
}

export function setPadSlotBadge(slotLabel) {
  const el = document.getElementById("pad-slot");
  if (!el) return;
  el.textContent = slotLabel ? `SLOT: ${slotLabel}` : "SLOT: --";
}

export function togglePadFullscreen() {
  const padView = document.getElementById("pad-view") || document.documentElement;
  const fsBtn = document.getElementById("fullscreen-btn");

  const isFs = Boolean(
    document.fullscreenElement || document.webkitFullscreenElement
  );

  if (!isFs) {
    const req =
      padView.requestFullscreen ||
      padView.webkitRequestFullscreen ||
      document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen;
    if (req) {
      Promise.resolve(req.call(padView)).catch(() => {
        // Fallback: keep viewport locked to 100dvh if fullscreen is restricted
      });
    }
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) {
      Promise.resolve(exit.call(document)).catch(() => {});
    }
  }

  if (fsBtn) {
    setTimeout(() => {
      const active = Boolean(
        document.fullscreenElement || document.webkitFullscreenElement
      );
      fsBtn.classList.toggle("active", active);
      fsBtn.textContent = active ? "EXIT FS" : "FULL";
    }, 80);
  }
}

export class PhoneControllerUI {
  constructor(onStateChange) {
    this.onStateChange = onStateChange;
    this.state = createEmptyInput();
    this.dpadZone = document.getElementById("dpad-zone");
    this.dpadPointerId = null;
    this.buttonPointers = new Map(); // pointerId -> btnName
    this.arms = {
      up: document.querySelector(".dpad-up"),
      down: document.querySelector(".dpad-down"),
      left: document.querySelector(".dpad-left"),
      right: document.querySelector(".dpad-right")
    };
    this.actionBtns = Array.from(document.querySelectorAll("[data-btn]"));
    this.fsBtn = document.getElementById("fullscreen-btn");
    this._bindEvents();
    this._bindFullscreen();
  }

  _snapshot() {
    return {
      up: Boolean(this.state.up),
      down: Boolean(this.state.down),
      left: Boolean(this.state.left),
      right: Boolean(this.state.right),
      a: Boolean(this.state.a),
      b: Boolean(this.state.b),
      start: Boolean(this.state.start),
      select: Boolean(this.state.select)
    };
  }

  _emit() {
    this._syncVisuals();
    this.onStateChange(this._snapshot());
  }

  _syncVisuals() {
    this.arms.up?.classList.toggle("active", this.state.up);
    this.arms.down?.classList.toggle("active", this.state.down);
    this.arms.left?.classList.toggle("active", this.state.left);
    this.arms.right?.classList.toggle("active", this.state.right);

    for (const el of this.actionBtns) {
      const key = el.dataset.btn;
      el.classList.toggle("active", Boolean(this.state[key]));
    }
  }

  _updateDpadFromPoint(clientX, clientY) {
    if (!this.dpadZone) return;
    const rect = this.dpadZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    this._clearDpad();
    if (dist < 14) return;

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
    const right = angle >= -22.5 && angle < 22.5;
    const downRight = angle >= 22.5 && angle < 67.5;
    const down = angle >= 67.5 && angle < 112.5;
    const downLeft = angle >= 112.5 && angle < 157.5;
    const left = angle >= 157.5 || angle < -157.5;
    const upLeft = angle >= -157.5 && angle < -112.5;
    const up = angle >= -112.5 && angle < -67.5;
    const upRight = angle >= -67.5 && angle < -22.5;

    this.state.right = right || downRight || upRight;
    this.state.left = left || downLeft || upLeft;
    this.state.down = down || downRight || downLeft;
    this.state.up = up || upLeft || upRight;
  }

  _clearDpad() {
    this.state.up = false;
    this.state.down = false;
    this.state.left = false;
    this.state.right = false;
  }

  _resetAllInputs() {
    this.dpadPointerId = null;
    this.buttonPointers.clear();
    this.state = createEmptyInput();
    this._emit();
  }

  _bindFullscreen() {
    if (!this.fsBtn) return;
    this.fsBtn.addEventListener("click", (e) => {
      e.preventDefault();
      togglePadFullscreen();
    });

    const onFsChange = () => {
      const active = Boolean(
        document.fullscreenElement || document.webkitFullscreenElement
      );
      this.fsBtn.classList.toggle("active", active);
      this.fsBtn.textContent = active ? "EXIT FS" : "FULL";
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
  }

  _bindEvents() {
    if (this.dpadZone) {
      this.dpadZone.style.touchAction = "none";

      this.dpadZone.addEventListener("pointerdown", (e) => {
        if (this.dpadPointerId !== null) return;
        e.preventDefault();
        this.dpadPointerId = e.pointerId;
        this.dpadZone.setPointerCapture?.(e.pointerId);
        this._updateDpadFromPoint(e.clientX, e.clientY);
        this._emit();
      });

      this.dpadZone.addEventListener("pointermove", (e) => {
        if (e.pointerId !== this.dpadPointerId) return;
        e.preventDefault();
        this._updateDpadFromPoint(e.clientX, e.clientY);
        this._emit();
      });

      const releaseDpad = (e) => {
        if (e.pointerId !== this.dpadPointerId) return;
        e.preventDefault();
        this.dpadPointerId = null;
        this._clearDpad();
        this._emit();
      };

      this.dpadZone.addEventListener("pointerup", releaseDpad);
      this.dpadZone.addEventListener("pointercancel", releaseDpad);
      this.dpadZone.addEventListener("lostpointercapture", releaseDpad);
    }

    const rebuildActionButtons = () => {
      const active = new Set(this.buttonPointers.values());
      for (const el of this.actionBtns) {
        const key = el.dataset.btn;
        if (key) this.state[key] = active.has(key);
      }
    };

    for (const el of this.actionBtns) {
      const btn = el.dataset.btn;
      if (!btn) continue;
      el.style.touchAction = "none";

      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.buttonPointers.set(e.pointerId, btn);
        el.setPointerCapture?.(e.pointerId);
        rebuildActionButtons();
        this._emit();
      });

      const releaseBtn = (e) => {
        if (!this.buttonPointers.has(e.pointerId)) return;
        e.preventDefault();
        this.buttonPointers.delete(e.pointerId);
        rebuildActionButtons();
        this._emit();
      };

      el.addEventListener("pointerup", releaseBtn);
      el.addEventListener("pointercancel", releaseBtn);
      el.addEventListener("lostpointercapture", releaseBtn);
    }

    window.addEventListener("blur", () => this._resetAllInputs());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this._resetAllInputs();
    });
  }
}

export class KeyboardInput {
  constructor() {
    this.state = createEmptyInput();
    window.addEventListener("keydown", (e) => this._onKey(e, true));
    window.addEventListener("keyup", (e) => this._onKey(e, false));
    window.addEventListener("blur", () => {
      this.state = createEmptyInput();
    });
  }

  _onKey(e, pressed) {
    const code = e.code;
    let mapped = true;
    switch (code) {
      case "ArrowUp":
      case "KeyW":
        this.state.up = pressed;
        break;
      case "ArrowDown":
      case "KeyS":
        this.state.down = pressed;
        break;
      case "ArrowLeft":
      case "KeyA":
        this.state.left = pressed;
        break;
      case "ArrowRight":
      case "KeyD":
        this.state.right = pressed;
        break;
      case "KeyZ":
      case "Space":
        this.state.a = pressed;
        break;
      case "KeyX":
      case "KeyJ":
        this.state.b = pressed;
        break;
      case "Enter":
        this.state.start = pressed;
        break;
      case "ShiftLeft":
      case "ShiftRight":
        this.state.select = pressed;
        break;
      default:
        mapped = false;
    }
    if (mapped) e.preventDefault();
  }
}
