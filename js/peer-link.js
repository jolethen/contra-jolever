export class TVPeerHost {
  constructor(onCodeReady, onInput, onStatusChange) {
    this.onCodeReady = onCodeReady;
    this.onInput = onInput;
    this.onStatusChange = onStatusChange;
    this.code = String(Math.floor(1000 + Math.random() * 9000));
    this.peer = null;
    this.conn = null;
    this.conns = [];
    this.connSlots = new Map();
  }

  _assignSlot(conn) {
    const used = new Set(this.connSlots.values());
    if (!used.has(1)) return 1;
    if (!used.has(2)) return 2;
    return null; // extra spectator/overflow connection
  }

  _emitStatus() {
    const used = new Set(this.connSlots.values());
    const p1Connected = used.has(1);
    const p2Connected = used.has(2);
    const anyOnline = this.conns.some((c) => c && c.open);
    this.onStatusChange(anyOnline, { p1Connected, p2Connected });
  }

  init() {
    if (typeof Peer === "undefined") {
      this.onStatusChange(false, { p1Connected: false, p2Connected: false });
      return;
    }

    const peerId = `contra-tv-${this.code}`;
    this.peer = new Peer(peerId, { debug: 0 });

    this.peer.on("open", () => {
      this.onCodeReady(this.code);
      this._emitStatus();
    });

    this.peer.on("connection", (conn) => {
      this.conn = conn;
      this.conns.push(conn);

      const assignedSlot = this._assignSlot(conn);
      if (assignedSlot === 1 || assignedSlot === 2) {
        this.connSlots.set(conn, assignedSlot);
      }

      conn.on("open", () => {
        const slot = this.connSlots.get(conn);
        if ((slot === 1 || slot === 2) && typeof conn.send === "function") {
          try {
            conn.send({ type: "slot", slot });
          } catch (_) {}
        }
        this._emitStatus();
      });

      conn.on("data", (data) => {
        if (!data || typeof data !== "object") return;
        const slot = this.connSlots.get(conn);
        if (slot === 1 || slot === 2) {
          this.onInput({ ...data, slot }, slot);
        }
      });

      const cleanupConn = () => {
        this.connSlots.delete(conn);
        this.conns = this.conns.filter((c) => c !== conn);
        if (this.conn === conn) {
          this.conn = this.conns[this.conns.length - 1] || null;
        }
        this._emitStatus();
      };

      conn.on("close", cleanupConn);
      conn.on("error", cleanupConn);
    });

    this.peer.on("disconnected", () => {
      this._emitStatus();
    });

    this.peer.on("error", () => {
      this._emitStatus();
    });
  }
}

export class PadPeerClient {
  constructor(onStatusChange, onData) {
    this.onStatusChange = onStatusChange;
    this.onData = typeof onData === "function" ? onData : null;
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

      conn.on("data", (data) => {
        if (typeof this.onData === "function") {
          this.onData(data);
        }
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
      
