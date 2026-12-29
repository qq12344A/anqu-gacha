/* ============================================================
   暗区摸金王 · 远程控制客户端
   仅负责：
   1. 向后台报告当前客户编号和本机存档摘要；
   2. 接收管理员发来的重置指令并清空本机对应版本存档。
   客户抽卡记录仍然只保存在客户自己的浏览器 localStorage。
   ============================================================ */

(() => {
  'use strict';

  if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;

  const config = window.GACHA_CONFIG;
  if (!config) return;

  const editionConfig = config.editions || {};
  const editionList = Array.isArray(editionConfig.list) ? editionConfig.list : [];
  if (!editionList.length) return;

  const activeStorageKey = String(editionConfig.activeStorageKey || 'anqu-gacha-v2-active-edition');
  const defaultEditionId = String(editionConfig.defaultId || editionList[0].id);
  const ID_KEY = 'anqu-gacha-remote-client-id';
  const LABEL_KEY = 'anqu-gacha-remote-client-label';

  function readLocal(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeLocal(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function removeLocal(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      // localStorage 不可用时忽略。
    }
  }

  function readJson(key) {
    const raw = readLocal(key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  function safeCount(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) return 0;
    return Math.round(number);
  }

  function sanitizeLabel(value) {
    return String(value || '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, 80);
  }

  function randomId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = Math.floor(Math.random() * 256);
      }
    }
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  let clientId = readLocal(ID_KEY);
  if (!clientId || !/^[A-Za-z0-9_-]{8,120}$/.test(clientId)) {
    clientId = randomId();
    writeLocal(ID_KEY, clientId);
  }

  const params = new URLSearchParams(window.location.search);
  const queryLabel = sanitizeLabel(params.get('client'));
  if (queryLabel) writeLocal(LABEL_KEY, queryLabel);
  let clientLabel = queryLabel || sanitizeLabel(readLocal(LABEL_KEY));

  function currentActiveEditionId() {
    const saved = String(readLocal(activeStorageKey) || '');
    return editionList.some((edition) => edition.id === saved) ? saved : defaultEditionId;
  }

  function summarizeEdition(edition) {
    const saved = readJson(edition.storageKey);
    if (!saved) {
      return {
        name: edition.name,
        currency: safeCount(edition.initial),
        totalPulls: 0,
        totalValue: 0,
        ownedCount: 0,
        roomHistory: 0,
        roomRound: 0
      };
    }

    const owned = saved.owned && typeof saved.owned === 'object' ? saved.owned : {};
    const room = saved.room && typeof saved.room === 'object' ? saved.room : null;
    return {
      name: edition.name,
      currency: safeCount(saved.currency),
      totalPulls: safeCount(saved.totalPulls),
      totalValue: safeCount(saved.totalValue),
      ownedCount: Object.values(owned).filter((count) => safeCount(count) > 0).length,
      roomHistory: room && Array.isArray(room.history) ? room.history.length : 0,
      roomRound: room ? safeCount(room.round) : 0
    };
  }

  function readState() {
    const editions = {};
    editionList.forEach((edition) => {
      editions[edition.id] = summarizeEdition(edition);
    });
    const kicker = document.querySelector('#stage-kicker');
    return {
      activeEdition: currentActiveEditionId(),
      viewLabel: kicker ? String(kicker.textContent || '').trim() : '',
      editions
    };
  }

  function performReset(command) {
    if (command === 'reset-all') {
      editionList.forEach((edition) => removeLocal(edition.storageKey));
    } else if (command === 'reset-current') {
      const activeId = currentActiveEditionId();
      const target = editionList.find((edition) => edition.id === activeId) || editionList[0];
      if (target) removeLocal(target.storageKey);
    } else {
      return;
    }
    window.setTimeout(() => window.location.reload(), 80);
  }

  function refreshStateSoon() {
    window.setTimeout(() => sendState(true), 180);
  }

  function fallbackOpenRoom() {
    if (document.querySelector('.room-card')) return;
    const openButton = document.querySelector('#open-room');
    if (!openButton) return;
    openButton.click();
    window.setTimeout(() => {
      const input = document.querySelector('#room-password');
      if (!input) return;
      input.value = String((config.security && config.security.roomPassword) || '');
      const confirm = document.querySelector('#modal-body .dialog-btn--primary');
      if (confirm) confirm.click();
    }, 150);
  }

  function handleCommand(message) {
    const command = String(message.command || '');

    if (command === 'reset-current' || command === 'reset-all') {
      performReset(command);
      return;
    }

    const api = window.__gachaRemote;

    if (command === 'set-edition') {
      const editionId = String(message.editionId || '');
      if (!editionList.some((edition) => edition.id === editionId)) return;
      if (api && typeof api.setEdition === 'function') {
        api.setEdition(editionId);
      } else {
        writeLocal(activeStorageKey, editionId);
        window.setTimeout(() => window.location.reload(), 80);
        return;
      }
      refreshStateSoon();
      return;
    }

    if (command === 'open-room') {
      if (api && typeof api.openRoom === 'function') api.openRoom();
      else fallbackOpenRoom();
      refreshStateSoon();
      return;
    }

    if (command === 'close-room') {
      if (api && typeof api.closeRoom === 'function') {
        api.closeRoom();
      } else {
        const closeButton = document.querySelector('#room-close');
        if (closeButton) closeButton.click();
      }
      refreshStateSoon();
    }
  }

  let socket = null;
  let reconnectTimer = 0;
  let reconnectDelay = 1000;
  let lastStatePayload = '';

  function send(payload) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    try {
      socket.send(JSON.stringify(payload));
      return true;
    } catch (error) {
      return false;
    }
  }

  function sendState(force = false) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const state = readState();
    const payload = JSON.stringify(state);
    if (!force && payload === lastStatePayload) return;
    lastStatePayload = payload;
    send({ type: 'state', state });
  }

  function scheduleReconnect() {
    if (reconnectTimer) return;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = 0;
      connect();
    }, reconnectDelay);
    reconnectDelay = Math.min(Math.round(reconnectDelay * 1.6), 10000);
  }

  function connect() {
    if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const endpoint = `${protocol}//${window.location.host}/ws`;

    try {
      socket = new WebSocket(endpoint);
    } catch (error) {
      socket = null;
      scheduleReconnect();
      return;
    }

    socket.addEventListener('open', () => {
      reconnectDelay = 1000;
      const state = readState();
      lastStatePayload = JSON.stringify(state);
      send({
        type: 'hello',
        clientId,
        label: clientLabel,
        state
      });
    });

    socket.addEventListener('message', (event) => {
      let message;
      try {
        message = JSON.parse(event.data);
      } catch (error) {
        return;
      }
      if (message && message.type === 'command') {
        handleCommand(message);
      }
    });

    socket.addEventListener('error', () => {
      // close 事件会负责重连。
    });

    socket.addEventListener('close', () => {
      socket = null;
      lastStatePayload = '';
      scheduleReconnect();
    });
  }

  window.setInterval(() => sendState(false), 1500);
  window.addEventListener('online', () => {
    if (!socket) connect();
  });

  connect();
})();
