/* 영역전개 io - 실시간 방 통신 (Supabase Realtime Broadcast + Presence)
 * 외부 SDK 없이 WebSocket Phoenix 프로토콜만 사용한다.
 * 아래 키는 공개용 publishable key(클라이언트 포함용)다.
 */
(function () {
  'use strict';

  const CONFIG = Object.assign({
    SUPABASE_URL: 'https://vclsxbhvzvbwdqikgbtt.supabase.co',
    SUPABASE_KEY: 'sb_publishable_3EZDKkaFM-tufFUbaiWoqQ_zwZas4F2',
    TOPIC_PREFIX: 'domainio:room:',
  }, window.DIO_CONFIG || {});

  class RealtimeRoom {
    constructor(opts) {
      this.url = (opts.url || CONFIG.SUPABASE_URL).replace(/^http/, 'ws') + '/realtime/v1/websocket';
      this.key = opts.key || CONFIG.SUPABASE_KEY;
      this.roomCode = opts.roomCode;
      this.clientId = opts.clientId;
      this.topic = opts.topic || ('realtime:' + CONFIG.TOPIC_PREFIX + opts.roomCode);
      this.onPresence = opts.onPresence || (() => {});
      this.onBroadcast = opts.onBroadcast || (() => {});
      this.onStatus = opts.onStatus || (() => {});
      this.ws = null;
      this.ref = 0;
      this.joined = false;
      this.closed = false;
      this.presenceMap = {};   // key -> state object
      this.retry = 0;
      this.hbTimer = null;
      this.reconnectTimer = null;
      this.trackedState = null;
      this._connect();
    }

    _connect() {
      if (this.closed) return;
      const url = this.url + '?apikey=' + encodeURIComponent(this.key) + '&vsn=1.0.0';
      let ws;
      try { ws = new WebSocket(url); } catch (e) { this._scheduleReconnect(); return; }
      this.ws = ws;
      this.joined = false;

      ws.onopen = () => {
        if (this.closed) { try { ws.close(); } catch {} return; }
        this.retry = 0;
        this._sendRaw({
          topic: this.topic,
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false, ack: false },
              presence: { key: this.clientId },
            },
          },
          ref: String(++this.ref),
        });
      };

      ws.onmessage = ev => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (!msg || !msg.event) return;

        if (msg.event === 'phx_reply') {
          if (msg.payload && msg.payload.status === 'ok') {
            if (!this.joined) {
              this.joined = true;
              this.onStatus('online');
              this._startHeartbeat();
              if (this.trackedState) this.track(this.trackedState);
            }
          } else if (msg.payload && msg.payload.status === 'error') {
            this.onStatus('error');
          }
          return;
        }

        if (msg.event === 'presence_state') {
          this.presenceMap = {};
          for (const k of Object.keys(msg.payload || {})) {
            const metas = msg.payload[k] && msg.payload[k].metas;
            if (metas && metas.length) this.presenceMap[k] = metas[metas.length - 1];
          }
          this.onPresence(this._list());
          return;
        }

        if (msg.event === 'presence_diff') {
          const joins = (msg.payload && msg.payload.joins) || {};
          const leaves = (msg.payload && msg.payload.leaves) || {};
          // 같은 키가 상태 갱신(재트랙)되면 leaves와 joins가 함께 온다: leaves를 먼저 지우고 joins를 적용
          for (const k of Object.keys(leaves)) {
            const cur = this.presenceMap[k];
            if (!cur) continue;
            const leaveRefs = new Set((leaves[k].metas || []).map(m => m.phx_ref));
            if (leaveRefs.size === 0 || leaveRefs.has(cur.phx_ref)) delete this.presenceMap[k];
          }
          for (const k of Object.keys(joins)) {
            const metas = joins[k].metas;
            if (metas && metas.length) this.presenceMap[k] = metas[metas.length - 1];
          }
          this.onPresence(this._list());
          return;
        }

        if (msg.event === 'broadcast') {
          const p = msg.payload || {};
          if (p.event) this.onBroadcast(p.event, p.payload || {});
        }
      };

      ws.onclose = () => {
        if (this.closed) return;
        this.joined = false;
        this._stopHeartbeat();
        this.onStatus('reconnecting');
        this._scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose가 뒤따라 호출된다
      };
    }

    _list() {
      return Object.values(this.presenceMap).map(m => Object.assign({}, m));
    }

    _scheduleReconnect() {
      if (this.closed) return;
      clearTimeout(this.reconnectTimer);
      const delay = Math.min(8000, 700 * Math.pow(1.6, this.retry++));
      this.reconnectTimer = setTimeout(() => this._connect(), delay);
    }

    _startHeartbeat() {
      this._stopHeartbeat();
      this.hbTimer = setInterval(() => {
        this._sendRaw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++this.ref) });
      }, 25000);
    }
    _stopHeartbeat() {
      if (this.hbTimer) { clearInterval(this.hbTimer); this.hbTimer = null; }
    }

    _sendRaw(obj) {
      if (!this.ws || this.ws.readyState !== 1) return false;
      try { this.ws.send(JSON.stringify(obj)); return true; } catch { return false; }
    }

    track(state) {
      this.trackedState = state;
      if (!this.joined) return;
      this._sendRaw({
        topic: this.topic,
        event: 'presence',
        payload: { type: 'presence', event: 'track', payload: state },
        ref: String(++this.ref),
      });
    }

    send(event, payload) {
      if (!this.joined) return false;
      return this._sendRaw({
        topic: this.topic,
        event: 'broadcast',
        payload: { type: 'broadcast', event, payload },
        ref: String(++this.ref),
      });
    }

    leave() {
      this.closed = true;
      this._stopHeartbeat();
      clearTimeout(this.reconnectTimer);
      if (this.joined) {
        this._sendRaw({ topic: this.topic, event: 'phx_leave', payload: {}, ref: String(++this.ref) });
      }
      const ws = this.ws;
      setTimeout(() => { try { if (ws) ws.close(); } catch {} }, 120);
      this.ws = null;
      this.joined = false;
    }
  }

  window.DIO_NET = { RealtimeRoom, CONFIG };
})();
