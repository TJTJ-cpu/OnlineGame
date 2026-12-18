// Us All connection: like Net, but the host keeps one connection per guest (star layout).
// Guests behave exactly like a Net guest (auto-reconnect included).
import { Net } from './net.js';

export class GroupNet extends Net {
  constructor() {
    super('usall-v1-');
    this.conns = new Set();
    this.onPeerLost = () => {};   // host only: (conn) => {}
  }

  // Host: send to every guest. Guest: send to the host.
  send(msg) {
    if (this.role !== 'h') return super.send(msg);
    for (const c of this.conns) this.sendTo(c, msg);
  }

  sendTo(conn, msg) {
    if (conn && conn.open) { try { conn.send(msg); } catch {} }
  }

  _setupHostPeer(p) {
    p.on('connection', (conn) => conn.on('open', () => this._bindGuest(conn)));
    p.on('disconnected', () => this._keepSignaling(p));
    p.on('close', () => {
      if (this.closed || this.peer !== p) return;
      this.peer = null;
      this.host(this.code, 20).catch(() => this.onStatus('gone'));
    });
  }

  _bindGuest(conn) {
    conn.lastSeen = Date.now();
    this.conns.add(conn);
    conn.on('data', (m) => {
      conn.lastSeen = Date.now();
      if (m && m.t !== 'ping') this.onMessage(m, conn);
    });
    const lost = () => this._dropGuest(conn);
    conn.on('close', lost);
    conn.on('error', lost);
  }

  _dropGuest(conn) {
    if (!this.conns.delete(conn)) return;
    try { conn.close(); } catch {}
    if (!this.closed) this.onPeerLost(conn);
  }

  _heartbeat() {
    if (this.role !== 'h') return super._heartbeat();
    if (this.closed) return;
    const now = Date.now();
    for (const c of [...this.conns]) {
      this.sendTo(c, { t: 'ping' });
      if (now - c.lastSeen > 9000) this._dropGuest(c);
    }
  }
}
