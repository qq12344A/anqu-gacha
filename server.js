'use strict';

/**
 * 暗区摸金王 · 远程控制服务
 * ------------------------------------------------------------
 * 静态页面 + WebSocket 在线状态 + 管理员远程重置。
 * 客户记录仍然保存在客户自己的浏览器 localStorage；
 * 本服务只负责让管理员把“重置当前版本 / 重置全部版本”指令发给在线页面。
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer, WebSocket } = require('ws');

const ROOT = __dirname;
const ENV_FILE = path.join(ROOT, '.env');

if (fs.existsSync(ENV_FILE) && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile(ENV_FILE);
  } catch (error) {
    console.warn('[remote] 无法读取 .env:', error.message);
  }
}

const PORT = Number(process.env.PORT) || 8787;
const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || '').trim();
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const SESSION_TIMEOUT_MS = 8000;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '32kb' }));

const adminTokens = new Map();
const loginFailures = new Map();
const clients = new Map();
const admins = new Set();

function passwordEquals(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createAdminToken() {
  const token = crypto.randomBytes(32).toString('hex');
  adminTokens.set(token, Date.now() + ADMIN_TOKEN_TTL_MS);
  return token;
}

function validateAdminToken(token) {
  const expiresAt = adminTokens.get(token);
  if (!expiresAt) return false;
  if (expiresAt < Date.now()) {
    adminTokens.delete(token);
    return false;
  }
  return true;
}

function getRequestIp(req) {
  return String(req.ip || (req.socket && req.socket.remoteAddress) || 'unknown');
}

function loginBlocked(ip) {
  const record = loginFailures.get(ip);
  if (!record) return false;
  if (record.resetAt < Date.now()) {
    loginFailures.delete(ip);
    return false;
  }
  return record.count >= LOGIN_MAX_FAILURES;
}

function noteLoginFailure(ip) {
  const now = Date.now();
  const record = loginFailures.get(ip);
  if (!record || record.resetAt < now) {
    loginFailures.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    record.count += 1;
  }
}

function clearLoginFailures(ip) {
  loginFailures.delete(ip);
}

function sanitizeLabel(value) {
  return String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 80);
}

function sanitizeClientId(value) {
  const raw = String(value || '').trim();
  if (/^[A-Za-z0-9_-]{8,120}$/.test(raw)) return raw;
  return crypto.randomUUID();
}

function nonNegativeInt(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : 0;
}

function sanitizeClientState(input) {
  if (!input || typeof input !== 'object') return null;
  const editions = {};
  if (input.editions && typeof input.editions === 'object' && !Array.isArray(input.editions)) {
    Object.entries(input.editions).slice(0, 12).forEach(([id, edition]) => {
      if (!edition || typeof edition !== 'object') return;
      editions[String(id).slice(0, 40)] = {
        name: sanitizeLabel(edition.name || id),
        currency: nonNegativeInt(edition.currency),
        totalPulls: nonNegativeInt(edition.totalPulls),
        totalValue: nonNegativeInt(edition.totalValue),
        ownedCount: nonNegativeInt(edition.ownedCount),
        roomHistory: nonNegativeInt(edition.roomHistory),
        roomRound: nonNegativeInt(edition.roomRound)
      };
    });
  }

  return {
    activeEdition: String(input.activeEdition || '').slice(0, 40),
    viewLabel: sanitizeLabel(input.viewLabel),
    receivedAt: Date.now(),
    editions
  };
}

function clientSnapshot(client) {
  return {
    clientId: client.clientId,
    label: client.label,
    connections: client.sockets.size,
    firstSeen: client.firstSeen,
    lastSeen: client.lastSeen,
    state: client.state
  };
}

function broadcastSnapshot() {
  const payload = JSON.stringify({
    type: 'snapshot',
    now: Date.now(),
    clients: Array.from(clients.values()).map(clientSnapshot)
  });
  for (const socket of admins) {
    if (socket.readyState === WebSocket.OPEN) socket.send(payload);
  }
}

function sendJson(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

/* ---------- HTTP ---------- */

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ ok: false, error: '后台尚未设置 ADMIN_PASSWORD 环境变量' });
  }

  const ip = getRequestIp(req);
  if (loginBlocked(ip)) {
    return res.status(429).json({ ok: false, error: '尝试次数过多，请稍后再试' });
  }

  const password = String((req.body && req.body.password) || '');
  if (!passwordEquals(password, ADMIN_PASSWORD)) {
    noteLoginFailure(ip);
    return res.status(401).json({ ok: false, error: '密码错误' });
  }

  clearLoginFailures(ip);
  const token = createAdminToken();
  return res.json({ ok: true, token });
});

app.post('/api/admin/logout', (req, res) => {
  const header = String(req.headers.authorization || '');
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (token) adminTokens.delete(token);
  res.json({ ok: true });
});

app.get('/healthz', (req, res) => {
  res.json({
    ok: true,
    clients: clients.size,
    admins: admins.size,
    time: Date.now()
  });
});

function sendPage(file, req, res) {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(ROOT, file));
}

app.get(['/', '/index.html'], (req, res) => sendPage('index.html', req, res));
app.get(['/admin', '/admin.html'], (req, res) => sendPage('admin.html', req, res));
app.get('/favicon.ico', (req, res) => res.status(204).end());

app.use('/css', express.static(path.join(ROOT, 'css')));
app.use('/js', express.static(path.join(ROOT, 'js')));
app.use('/assets', express.static(path.join(ROOT, 'assets')));

app.use((req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

/* ---------- WebSocket ---------- */

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

function attachAdmin(socket) {
  socket.role = 'admin';
  admins.add(socket);
  sendJson(socket, { type: 'auth-ok' });
  broadcastSnapshot();
}

function attachClient(socket, message) {
  const clientId = sanitizeClientId(message.clientId);
  const label = sanitizeLabel(message.label);
  let client = clients.get(clientId);

  if (!client) {
    client = {
      clientId,
      label,
      sockets: new Set(),
      state: null,
      firstSeen: Date.now(),
      lastSeen: Date.now()
    };
    clients.set(clientId, client);
  } else if (label) {
    client.label = label;
  }

  client.sockets.add(socket);
  client.lastSeen = Date.now();
  client.state = sanitizeClientState(message.state);

  socket.role = 'client';
  socket.clientId = clientId;
  sendJson(socket, { type: 'hello-ok', clientId });
  broadcastSnapshot();
}

function handleAdminMessage(socket, message) {
  if (message.type !== 'command') return;

  const command = String(message.command || '');
  const requestId = String(message.requestId || '');
  const targetId = String(message.clientId || '');
  const editionId = String(message.editionId || '');
  const allowed = new Set([
    'reset-current',
    'reset-current-all',
    'reset-all',
    'set-edition',
    'open-room',
    'close-room'
  ]);

  if (!allowed.has(command)) {
    sendJson(socket, { type: 'command-result', requestId, ok: false, message: '不支持的指令' });
    return;
  }

  if (command === 'set-edition' && !/^[A-Za-z0-9_-]{1,40}$/.test(editionId)) {
    sendJson(socket, { type: 'command-result', requestId, ok: false, message: '版本参数无效' });
    return;
  }

  let targets = [];
  if (command === 'reset-current-all') {
    targets = Array.from(clients.values());
  } else {
    const client = clients.get(targetId);
    if (!client) {
      sendJson(socket, { type: 'command-result', requestId, ok: false, message: '该客户已离线' });
      return;
    }
    targets = [client];
  }

  const clientCommand = command === 'reset-current-all' ? 'reset-current' : command;
  const actionLabels = {
    'reset-current': '重置当前版本',
    'reset-all': '重置全部版本',
    'reset-current-all': '全部在线客户重置当前版本',
    'set-edition': '切换版本',
    'open-room': '打开主客房',
    'close-room': '返回抽卡'
  };
  let sent = 0;

  targets.forEach((client) => {
    client.sockets.forEach((clientSocket) => {
      if (clientSocket.readyState !== WebSocket.OPEN) return;
      const payload = {
        type: 'command',
        command: clientCommand,
        commandId: crypto.randomUUID(),
        sentAt: Date.now()
      };
      if (clientCommand === 'set-edition') payload.editionId = editionId;
      sendJson(clientSocket, payload);
      sent += 1;
    });
  });

  sendJson(socket, {
    type: 'command-result',
    requestId,
    ok: sent > 0,
    message: sent > 0
      ? `已发送${actionLabels[command] || '指令'}（${sent} 个在线页面）`
      : '没有可接收指令的在线页面'
  });
}

wss.on('connection', (socket) => {
  socket.isAlive = true;
  socket.role = 'unknown';
  socket.isAdmin = false;
  socket.clientId = null;

  const sessionTimer = setTimeout(() => {
    if (socket.role === 'unknown') socket.close(4008, 'session timeout');
  }, SESSION_TIMEOUT_MS);

  socket.on('pong', () => {
    socket.isAlive = true;
  });

  socket.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch (error) {
      return;
    }
    if (!message || typeof message !== 'object') return;

    if (socket.role === 'unknown') {
      if (message.type === 'auth') {
        clearTimeout(sessionTimer);
        if (!validateAdminToken(String(message.token || ''))) {
          sendJson(socket, { type: 'auth-failed' });
          socket.close(4003, 'unauthorized');
          return;
        }
        socket.isAdmin = true;
        attachAdmin(socket);
        return;
      }

      if (message.type === 'hello') {
        clearTimeout(sessionTimer);
        attachClient(socket, message);
        return;
      }
      return;
    }

    if (socket.role === 'admin') {
      handleAdminMessage(socket, message);
      return;
    }

    if (socket.role === 'client' && message.type === 'state') {
      const client = clients.get(socket.clientId);
      if (!client) return;
      client.state = sanitizeClientState(message.state);
      client.lastSeen = Date.now();
      broadcastSnapshot();
    }
  });

  socket.on('close', () => {
    clearTimeout(sessionTimer);
    if (socket.role === 'admin') {
      admins.delete(socket);
      return;
    }
    if (socket.role !== 'client') return;
    const client = clients.get(socket.clientId);
    if (!client) return;
    client.sockets.delete(socket);
    if (!client.sockets.size) {
      clients.delete(client.clientId);
    } else {
      client.lastSeen = Date.now();
    }
    broadcastSnapshot();
  });

  socket.on('error', () => {
    // 连接错误由 close 事件统一清理。
  });
});

const heartbeat = setInterval(() => {
  wss.clients.forEach((socket) => {
    if (socket.isAlive === false) {
      socket.terminate();
      return;
    }
    socket.isAlive = false;
    try {
      socket.ping();
    } catch (error) {
      socket.terminate();
    }
  });
}, 30000);
heartbeat.unref();

const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [token, expiresAt] of adminTokens) {
    if (expiresAt < now) adminTokens.delete(token);
  }
  for (const [ip, record] of loginFailures) {
    if (record.resetAt < now) loginFailures.delete(ip);
  }
}, 60000);
cleanup.unref();

server.listen(PORT, () => {
  console.log(`[remote] 站点: http://localhost:${PORT}`);
  console.log(`[remote] 管理后台: http://localhost:${PORT}/admin`);
  if (!ADMIN_PASSWORD) {
    console.warn('[remote] 警告：尚未设置 ADMIN_PASSWORD，管理后台无法登录。');
  }
});
