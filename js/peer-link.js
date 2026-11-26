export class TVPeerHost {
  constructor(onCodeReady, onInput, onStatusChange) {
    this.onCodeReady = onCodeReady;
    this.onInput = onInput;
    this.onStatusChange = onStatusChange;
    this.code = String(Math.floor(1000 + Math.random() * 9000));
    this.peer = null;
    this.conn = null;
  }

  init() {
    if (typeof Peer === "undefined") {
      this.onStatusChange(false);
      return;
    }

    const peerId = `contra-tv-${this.code}`;
    this.peer = new Peer(peerId, { debug: 0 });

    this.peer.on("open", () => {
      this.onCodeReady(this.code);
    });

    this.peer.on("connection", (conn) => {
      this.conn = conn;
      conn.on("open", () => {
        this.onStatusChange(true);
      });
      conn.on("data", (data) => {
        if (data && typeof data === "object") {
          this.onInput(data);
        }
      });
      conn.on("close", () => {
        if (this.conn === conn) {
          this.conn = null;
          this.onStatusChange(false);
        }
      });
      conn.on("error", () => {
        this.onStatusChange(false);
      });
    });

    this.peer.on("disconnected", () => {
      this.onStatusChange(false);
    });

    this.peer.on("error", () => {
      this.onStatusChange(false);
    });
  }
}

export class PadPeerClient {
  constructor(onStatusChange) {
    this.onStatusChange = onStatusChange;
    this.peer = null;
    this.conn = null;
    this.lastSent = "";
  }

  connect(code) {
    const cleanCode = String(code || "").trim();
    if (!/^\d{4}$/.test(cleanCode) || typeof Peer === "undefined") {
      this.onStatusChange("ENTER 4-DIGIT CODE", false);
      return;
    }

    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }

    this.onStatusChange("CONNECTING...", false);
    this.peer = new Peer(undefined, { debug: 0 });

    this.peer.on("open", () => {
      const targetId = `contra-tv-${cleanCode}`;
      const conn = this.peer.connect(targetId, { reliable: false });
      this.conn = conn;

      conn.on("open", () => {
        this.lastSent = "";
        this.onStatusChange("CONNECTED TO TV", true);
      });

      conn.on("close", () => {
        this.onStatusChange("DISCONNECTED", false);
      });

      conn.on("error", () => {
        this.onStatusChange("CONNECTION FAILED", false);
      });
    });

    this.peer.on("error", () => {
      this.onStatusChange("TV NOT FOUND", false);
    });
  }

  sendState(state) {
    if (!this.conn || !this.conn.open) return;
    const payload = {
      u: state.up ? 1 : 0,
      d: state.down ? 1 : 0,
      l: state.left ? 1 : 0,
      r: state.right ? 1 : 0,
      a: state.a ? 1 : 0,
      b: state.b ? 1 : 0,
      st: state.start ? 1 : 0,
      sl: state.select ? 1 : 0
    };
    const serialized = JSON.stringify(payload);
    if (serialized === this.lastSent) return;
    this.lastSent = serialized;
    this.conn.send(payload);
  }
                 }
    
