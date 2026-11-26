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

export class PhoneControllerUI {
  constructor(onStateChange) {
    this.onStateChange = onStateChange;
    this.state = createEmptyInput();
    this.dpadZone = document.getElementById("dpad-zone");
    this.arms = {
      up: document.querySelector(".dpad-up"),
      down: document.querySelector(".dpad-down"),
      left: document.querySelector(".dpad-left"),
      right: document.querySelector(".dpad-right")
    };
    this.actionBtns = Array.from(document.querySelectorAll("[data-btn]"));
    this._bindEvents();
  }

  _emit() {
    this._syncVisuals();
    this.onStateChange({ ...this.state });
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

    if (dist < 14) {
      this.state.up = false;
      this.state.down = false;
      this.state.left = false;
      this.state.right = false;
      return;
    }

    const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // -180..180
    // 8-way sectors (45 deg each)
    this.state.right = angle >= -22.5 && angle < 22.5;
    this.state.downRight = angle >= 22.5 && angle < 67.5;
    this.state.down = angle >= 67.5 && angle < 112.5;
    this.state.downLeft = angle >= 112.5 && angle < 157.5;
    this.state.left = angle >= 157.5 || angle < -157.5;
    this.state.upLeft = angle >= -157.5 && angle < -112.5;
    this.state.up = angle >= -112.5 && angle < -67.5;
    this.state.upRight = angle >= -67.5 && angle < -22.5;

    if (this.state.downRight) {
      this.state.down = true;
      this.state.right = true;
    } else if (this.state.downLeft) {
      this.state.down = true;
      this.state.left = true;
    } else if (this.state.upLeft) {
      this.state.up = true;
      this.state.left = true;
    } else if (this.state.upRight) {
      this.state.up = true;
      this.state.right = true;
    }
  }

  _clearDpad() {
    this.state.up = false;
    this.state.down = false;
    this.state.left = false;
    this.state.right = false;
  }

  _bindEvents() {
    if (this.dpadZone) {
      this.dpadZone.addEventListener("touchstart", (e) => {
        e.preventDefault();
        const t = e.changedTouches[0];
        if (t) {
          this._updateDpadFromPoint(t.clientX, t.clientY);
          this._emit();
        }
      }, { passive: false });

      this.dpadZone.addEventListener("touchmove", (e) => {
        e.preventDefault();
        const t = e.changedTouches[0];
        if (t) {
          this._updateDpadFromPoint(t.clientX, t.clientY);
          this._emit();
        }
      }, { passive: false });

      const endTouch = (e) => {
        e.preventDefault();
        if (e.touches.length === 0) {
          this._clearDpad();
          this._emit();
        }
      };

      this.dpadZone.addEventListener("touchend", endTouch, { passive: false });
      this.dpadZone.addEventListener("touchcancel", endTouch, { passive: false });
    }

    for (const el of this.actionBtns) {
      const btn = el.dataset.btn;
      const setBtn = (pressed) => {
        this.state[btn] = pressed;
        this._emit();
      };

      el.addEventListener("touchstart", (e) => {
        e.preventDefault();
        setBtn(true);
      }, { passive: false });

      el.addEventListener("touchend", (e) => {
        e.preventDefault();
        setBtn(false);
      }, { passive: false });

      el.addEventListener("touchcancel", (e) => {
        e.preventDefault();
        setBtn(false);
      }, { passive: false });

      el.addEventListener("mousedown", () => setBtn(true));
      el.addEventListener("mouseup", () => setBtn(false));
      el.addEventListener("mouseleave", () => setBtn(false));
    }
  }
}

export class KeyboardInput {
  constructor() {
    this.state = createEmptyInput();
    window.addEventListener("keydown", (e) => this._onKey(e, true));
    window.addEventListener("keyup", (e) => this._onKey(e, false));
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
      
