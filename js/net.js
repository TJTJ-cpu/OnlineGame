// Phone-to-phone connection over WebRTC, using PeerJS's free public signaling server.
// The host's peer id is derived from the room code, so the guest can find it.
import { ICE_SERVERS } from './config.js';

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const peerOpts = () => (ICE_SERVERS.length ? { config: { iceServers: ICE_SERVERS } } : {});
export const makeCode = () => Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');

export class Net {
  constructor(prefix = 'ustwo-v1-') {
    this.prefix = prefix;   // peer-id prefix: keeps Us Two and Us All rooms apart
    this.peer = null;
    this.conn = null;
    this.role = null;     // 'h' host | 'g' guest
    this.code = null;
    this.closed = false;
    this.lastSeen = 0;
    this.reconnecting = false;
    this.onMessage = () => {};
    this.onStatus = () => {};   // 'connected' | 'lost' | 'reconnecting' | 'gone'
    setInterval(() => this._heartbeat(), 2000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || this.closed) return;
      this.lastSeen = Date.now();   // timers were paused in the background; don't declare the link dead
      if (this.peer && this.peer.disconnected && !this.peer.destroyed) { try { this.peer.reconnect(); } catch {} }
    });
  }

  send(msg) {
    if (this.conn && this.conn.open) { try { this.conn.send(msg); } catch {} }
  }

  async leave() {
    this.send({ t: 'bye' });
    this.closed = true;
    await sleep(150);
    try { this.peer && this.peer.destroy(); } catch {}
  }

  _openPeer(id) {
    return new Promise((resolve, reject) => {
      const p = id ? new Peer(id, peerOpts()) : new Peer(peerOpts());
      const fail = (e) => { p.destroy(); reject(e); };
      p.once('error', fail);
      p.once('open', () => {
        p.off('error', fail);
        p.on('error', (e) => console.warn('[net] peer error:', e.type));
        resolve(p);
      });
    });
  }

  // ---------- host
  async host(code = null, attempts = 6) {
    this.role = 'h';
    let lastErr;
    for (let i = 0; i < attempts && !this.closed; i++) {
      const c = code || makeCode();
      try {
        this.peer = await this._openPeer(this.prefix + c);
        this.code = c;
        this._setupHostPeer(this.peer);
        return c;
      } catch (e) {
        lastErr = e;
        // When re-opening the same code, the server may still hold the old id for a few seconds.
        await sleep(code ? 3000 : 300);
      }
    }
    throw lastErr || new Error('Could not create a room');
  }

  _setupHostPeer(p) {
    p.on('connection', (conn) => {
      conn.on('open', () => {
        if (this.conn && this.conn !== conn) { const old = this.conn; this.conn = null; try { old.close(); } catch {} }
        this._bind(conn);
      });
    });
    p.on('disconnected', () => this._keepSignaling(p));
    p.on('close', () => {
      if (this.closed || this.peer !== p) return;
      this.peer = null;
      this.host(this.code, 20).catch(() => this.onStatus('gone'));
    });
  }

  // Lost contact with the signaling server (not with the partner): keep trying to get back.
  async _keepSignaling(p) {
    if (p._retrying) return;
    p._retrying = true;
    while (!this.closed && !p.destroyed && p.disconnected) {
      try { p.reconnect(); } catch {}
      await sleep(3000);
    }
    p._retrying = false;
  }

  // ---------- guest
  async join(code, timeoutMs = 15000, retryIfMissing = false) {
    this.role = 'g';
    this.code = code.toUpperCase();
    await this._connectUntil(Date.now() + timeoutMs, retryIfMissing);
  }

  async _connectUntil(deadline, retryIfMissing = true) {
    let lastErr;
    while (!this.closed && Date.now() < deadline) {
      try {
        if (!this.peer || this.peer.destroyed || this.peer.disconnected) {
          try { this.peer && this.peer.destroy(); } catch {}
          this.peer = await this._openPeer();
        }
        await this._connect();
        return;
      } catch (e) {
        lastErr = e;
        if (e && e.type === 'peer-unavailable' && !retryIfMissing) throw e;
        await sleep(2000);
      }
    }
    throw lastErr || new Error('closed');
  }

  _connect() {
    return new Promise((resolve, reject) => {
      const peer = this.peer;
      const conn = peer.connect(this.prefix + this.code, { reliable: true, serialization: 'json' });
      let settled = false;
      const done = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        peer.off('error', onErr);
        if (err) { try { conn.close(); } catch {} reject(err); }
        else { this._bind(conn); resolve(); }
      };
      const onErr = (e) => { if (e.type === 'peer-unavailable') done(e); };
      const timer = setTimeout(() => done(new Error('timeout')), 10000);
      peer.on('error', onErr);
      conn.on('open', () => done());
    });
  }

  async _reconnect() {
    if (this.reconnecting) return;
    this.reconnecting = true;
    this.onStatus('reconnecting');
    try { await this._connectUntil(Date.now() + 120000); }
    catch { if (!this.closed) this.onStatus('gone'); }
    finally { this.reconnecting = false; }
  }

  // ---------- shared
  _bind(conn) {
    this.conn = conn;
    this.lastSeen = Date.now();
    conn.on('data', (m) => {
      this.lastSeen = Date.now();
      if (m && m.t !== 'ping') this.onMessage(m);
    });
    const lost = () => this._lost(conn);
    conn.on('close', lost);
    conn.on('error', lost);
    this.onStatus('connected');
  }

  _lost(conn) {
    if (this.conn !== conn) return;
    this.conn = null;
    try { conn.close(); } catch {}
    if (this.closed) return;
    this.onStatus('lost');
    if (this.role === 'g') this._reconnect();
  }

  _heartbeat() {
    if (this.closed || !this.conn || !this.conn.open) return;
    this.send({ t: 'ping' });
    if (Date.now() - this.lastSeen > 9000) this._lost(this.conn);
  }
}
