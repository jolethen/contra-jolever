import { PadPeerClient } from "./peer-link.js";
import { PhoneControllerUI, setPadSlotBadge } from "./controller.js";

export function initPadMode() {
  document.getElementById("tv-view")?.classList.add("hidden");
  document.getElementById("pad-view")?.classList.remove("hidden");

  const statusEl = document.getElementById("pad-status");
  const codeInput = document.getElementById("code-input");
  const connectBtn = document.getElementById("connect-btn");
  setPadSlotBadge(null);

  const client = new PadPeerClient(
    (msg, ok) => {
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.classList.toggle("connected", Boolean(ok));
      }
      if (!ok) setPadSlotBadge(null);
    },
    (data) => {
      if (data?.type === "slot" && (data.slot === 1 || data.slot === 2)) {
        setPadSlotBadge(`P${data.slot}`);
      }
    }
  );

  const padUI = new PhoneControllerUI((state) => client.sendState(state));

  connectBtn?.addEventListener("click", () => {
    client.connect(codeInput?.value || "");
    client.sendState(padUI.state);
  });
}
