import api from './api';

class RealtimeMessageService {
  constructor() {
    this.ws = null;
    this.userId = null;
    this.listeners = new Map();
    this.reconnectTimer = null;
    this.heartbeatTimer = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 15;
    this.baseReconnectDelay = 1000;
    this.isExplicitlyClosed = false;

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (!this.isExplicitlyClosed && this.userId) {
          this.reconnectAttempts = 0;
          this.connect(this.userId);
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && !this.isExplicitlyClosed && this.userId) {
          if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
            this.reconnectAttempts = 0;
            this.connect(this.userId);
          }
        }
      });
    }
  }

  getWsUrl(userId) {
    let baseUrl = '';
    if (typeof window !== 'undefined' && window.location) {
      const hostname = window.location.hostname;
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

      // When accessing locally on localhost or 127.0.0.1
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        const wsBase = import.meta.env.VITE_WS_BASE_URL;
        if (wsBase && (wsBase.includes('localhost') || wsBase.includes('127.0.0.1'))) {
          const cleanWs = wsBase.replace(/\/+$/, '');
          baseUrl = `${cleanWs}/api/messages/ws/${encodeURIComponent(userId)}`;
        } else {
          baseUrl = `${wsProtocol}//127.0.0.1:8000/api/messages/ws/${encodeURIComponent(userId)}`;
        }
      } else {
        // When accessing via LAN IP or hostname (e.g. http://192.168.1.4:3000)
        const wsBase = import.meta.env.VITE_WS_BASE_URL;
        if (wsBase && !wsBase.includes('localhost') && !wsBase.includes('127.0.0.1')) {
          const cleanWs = wsBase.replace(/\/+$/, '');
          if (cleanWs.startsWith('ws://') || cleanWs.startsWith('wss://')) {
            baseUrl = `${cleanWs}/api/messages/ws/${encodeURIComponent(userId)}`;
          } else {
            const host = cleanWs.replace(/^https?:\/\//, '');
            baseUrl = `${wsProtocol}//${host}/api/messages/ws/${encodeURIComponent(userId)}`;
          }
        } else {
          baseUrl = `${wsProtocol}//${hostname}:8000/api/messages/ws/${encodeURIComponent(userId)}`;
        }
      }
    } else {
      baseUrl = `ws://127.0.0.1:8000/api/messages/ws/${encodeURIComponent(userId)}`;
    }

    const token = typeof window !== 'undefined' ? sessionStorage.getItem('mpx_auth_token') : null;
    if (token) {
      baseUrl += `${baseUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
    }
    return baseUrl;
  }

  connect(userId) {
    if (!userId) return;

    if (
      this.ws &&
      this.userId === userId &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.disconnect();
    this.userId = userId;
    this.isExplicitlyClosed = false;

    try {
      const url = this.getWsUrl(userId);
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.startHeartbeat();
        this.emit('connection_status', { connected: true });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.type) {
            this.emit(data.type, data);
            this.emit('message', data);
          }
        } catch (err) {
          console.error('[Realtime] Failed to parse message:', err);
        }
      };

      this.ws.onclose = () => {
        this.stopHeartbeat();
        this.emit('connection_status', { connected: false });
        if (!this.isExplicitlyClosed) {
          this.scheduleReconnect();
        }
      };

      this.ws.onerror = (err) => {
        if (!this.isExplicitlyClosed) {
          console.warn('[Realtime] WebSocket error:', err);
        }
      };
    } catch (err) {
      console.error('[Realtime] Failed to connect WebSocket:', err);
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer || this.isExplicitlyClosed || !this.userId) return;

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn('[Realtime] Maximum reconnect attempts reached. Waiting for online status.');
      return;
    }

    const delay = Math.min(this.baseReconnectDelay * Math.pow(1.5, this.reconnectAttempts), 10000);
    this.reconnectAttempts += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.isExplicitlyClosed && this.userId) {
        this.connect(this.userId);
      }
    }, delay);
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify({ type: 'ping' }));
        } catch {}
      }
    }, 25000);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  disconnect() {
    this.isExplicitlyClosed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopHeartbeat();
    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      try {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        if (socket.readyState === WebSocket.OPEN) {
          socket.close(1000, 'Explicit disconnect');
        } else if (socket.readyState === WebSocket.CONNECTING) {
          socket.onopen = () => {
            try {
              socket.close(1000, 'Explicit disconnect');
            } catch {}
          };
        }
      } catch {}
    }
  }

  on(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType).add(callback);
    return () => this.off(eventType, callback);
  }

  off(eventType, callback) {
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType).delete(callback);
    }
  }

  emit(eventType, data) {
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType).forEach((callback) => {
        try {
          callback(data);
        } catch (err) {
          console.error('[Realtime] Listener callback error:', err);
        }
      });
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(data));
        return true;
      } catch (err) {
        console.error('[Realtime] Send error:', err);
      }
    }
    return false;
  }

  async sendTypingStart({ conversationId, recipientId, senderId, senderName, memberIds = [] }) {
    if (!conversationId || !senderId) return;
    const payload = {
      type: 'typing_start',
      conversation_id: String(conversationId),
      sender_id: String(senderId),
      sender_name: senderName || 'User',
      recipient_id: recipientId ? String(recipientId) : null,
      member_ids: (memberIds || []).map(String),
      timestamp: Date.now() / 1000,
    };

    const sent = this.send(payload);
    if (!sent) {
      try {
        await api.post('/api/messages/typing', payload);
      } catch {}
    }
  }

  async sendTypingStop({ conversationId, recipientId, senderId, senderName, memberIds = [] }) {
    if (!conversationId || !senderId) return;
    const payload = {
      type: 'typing_stop',
      conversation_id: String(conversationId),
      sender_id: String(senderId),
      sender_name: senderName || 'User',
      recipient_id: recipientId ? String(recipientId) : null,
      member_ids: (memberIds || []).map(String),
      timestamp: Date.now() / 1000,
    };

    const sent = this.send(payload);
    if (!sent) {
      try {
        await api.post('/api/messages/typing', payload);
      } catch {}
    }
  }
}

export const realtimeMessageService = new RealtimeMessageService();
export default realtimeMessageService;
