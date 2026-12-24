import http from 'node:http';
import os from 'node:os';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { CARD_DEFS, EXPECTED_DECK_TOTAL, ROLE_DISTRIBUTION } from './cards.js';
import { GameManager } from './engine.js';

const PORT = Number(process.env.PORT || 3001);

const app = express();
app.use(cors());
app.use(express.json());

function getLanAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push({ name, address: iface.address });
      }
    }
  }
  return addresses;
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, game: 'Bite', deckSize: EXPECTED_DECK_TOTAL, timestamp: Date.now() });
});

app.get('/privacy', (_req, res) => {
  const supportEmail = String(process.env.SUPPORT_EMAIL || 'support@bitegame.app')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Privacy Policy — Bite</title>
  <style>
    body { margin: 0; font-family: Georgia, serif; background: #0d060a; color: #f1e6d2; line-height: 1.6; }
    main { max-width: 720px; margin: 0 auto; padding: 40px 22px 64px; }
    h1 { color: #e8c55a; letter-spacing: 0.08em; margin-bottom: 6px; }
    h2 { color: #e8c55a; margin-top: 28px; font-size: 1.15rem; }
    .meta { color: #b9a48c; font-style: italic; margin-top: 0; }
    li { margin-bottom: 6px; }
    code { color: #f5d97d; }
  </style>
</head>
<body>
  <main>
    <h1>Privacy Policy for Bite</h1>
    <p class="meta">Effective Date: December 21, 2026 &bull; Developer: Evan Ward &bull; Artwork: Daniel Humble</p>
    <p><strong>Bite</strong> is a 3–10 player secret-role card drafting game. We collect only the minimal data required for multiplayer gameplay.</p>
    <h2>Information We Collect</h2>
    <ul>
      <li><strong>Display Name &amp; Crest Icon:</strong> Entered voluntarily so players in your room can identify you. Saved locally on your device and kept temporarily in server memory during active rooms.</li>
      <li><strong>Game Session State:</strong> Room codes, transient reconnect tokens, card plays, and match outcomes. Stored in server memory only and discarded automatically when rooms close or become inactive.</li>
      <li><strong>Local Preferences:</strong> Server address and music mute preference saved locally on your device.</li>
    </ul>
    <h2>Information We Do Not Collect</h2>
    <ul>
      <li>No user accounts, passwords, email addresses, or phone numbers.</li>
      <li>No location data, contacts, camera, or microphone access.</li>
      <li>No advertising IDs, third-party analytics, or tracking.</li>
      <li>No payments or in-app purchases.</li>
    </ul>
    <h2>Data Retention &amp; Deletion</h2>
    <p>Active game rooms are deleted automatically from server memory after inactivity. Uninstalling the app removes all locally stored preferences from your device.</p>
    <h2>Children's Privacy</h2>
    <p>Bite is not directed to children under 13 and does not knowingly collect personal information from children.</p>
    <h2>Contact</h2>
    <p>Questions about this policy? Contact <code>${supportEmail}</code>.</p>
  </main>
</body>
</html>`);
});

app.get('/api/info', (_req, res) => {
  const lan = getLanAddresses();
  res.json({
    game: 'Bite',
    port: PORT,
    deckSize: EXPECTED_DECK_TOTAL,
    lanAddresses: lan.map((a) => a.address),
    recommendedWsUrl: lan[0] ? `ws://${lan[0].address}:${PORT}` : `ws://localhost:${PORT}`,
  });
});

app.get('/api/cards', (_req, res) => {
  res.json({ cards: CARD_DEFS, deckSize: EXPECTED_DECK_TOTAL, roleDistribution: ROLE_DISTRIBUTION });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const clientMeta = new Map();
const roomSockets = new Map();

function broadcastRoom(room) {
  const sockets = roomSockets.get(room.code);
  if (!sockets) return;
  for (const ws of sockets) {
    if (ws.readyState !== 1) continue;
    const meta = clientMeta.get(ws);
    if (!meta) continue;
    const view = gameManager.getPlayerView(room, meta.playerId);
    ws.send(JSON.stringify({ type: 'STATE_UPDATE', state: view }));
  }
}

const gameManager = new GameManager(broadcastRoom);

function attachSocketToRoom(ws, roomCode, playerId) {
  const prev = clientMeta.get(ws);
  if (prev && prev.roomCode && roomSockets.has(prev.roomCode)) {
    roomSockets.get(prev.roomCode).delete(ws);
  }
  clientMeta.set(ws, { roomCode, playerId });
  if (!roomSockets.has(roomCode)) {
    roomSockets.set(roomCode, new Set());
  }
  roomSockets.get(roomCode).add(ws);
}

function send(ws, payload) {
  if (ws.readyState === 1) ws.send(JSON.stringify(payload));
}

wss.on('connection', (ws) => {
  send(ws, {
    type: 'WELCOME',
    serverInfo: {
      game: 'Bite',
      port: PORT,
      deckSize: EXPECTED_DECK_TOTAL,
      lanAddresses: getLanAddresses().map((a) => a.address),
    },
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      send(ws, { type: 'ERROR', message: 'Invalid message payload.' });
      return;
    }
    const meta = clientMeta.get(ws);

    switch (msg.type) {
      case 'CREATE_ROOM': {
        const { room, playerId, token } = gameManager.createRoom({
          hostName: msg.name,
          crest: msg.crest,
        });
        attachSocketToRoom(ws, room.code, playerId);
        send(ws, { type: 'SESSION', roomCode: room.code, playerId, token });
        send(ws, { type: 'STATE_UPDATE', state: gameManager.getPlayerView(room, playerId) });
        break;
      }
      case 'JOIN_ROOM': {
        const res = gameManager.joinRoom({
          code: msg.code,
          name: msg.name,
          crest: msg.crest,
          token: msg.token,
        });
        if (res.error) return send(ws, { type: 'ERROR', message: res.error });
        attachSocketToRoom(ws, res.room.code, res.playerId);
        send(ws, {
          type: 'SESSION',
          roomCode: res.room.code,
          playerId: res.playerId,
          token: res.token,
          rejoined: Boolean(res.rejoined),
        });
        broadcastRoom(res.room);
        break;
      }
      case 'ADD_BOT': {
        if (!meta) return;
        const res = gameManager.addBot(meta.roomCode, meta.playerId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'REMOVE_BOT': {
        if (!meta) return;
        const res = gameManager.removeBot(meta.roomCode, meta.playerId, msg.botId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'SET_TIMER': {
        if (!meta) return;
        const res = gameManager.setTurnTimer(meta.roomCode, meta.playerId, msg.seconds);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'SET_EXPANSION': {
        if (!meta) return;
        const res = gameManager.setExpansion(meta.roomCode, meta.playerId, {
          revenantEnabled:
            typeof msg.revenantEnabled === 'boolean' ? msg.revenantEnabled : undefined,
          ghostEnabled:
            typeof msg.ghostEnabled === 'boolean' ? msg.ghostEnabled : undefined,
          necromancerEnabled:
            typeof msg.necromancerEnabled === 'boolean' ? msg.necromancerEnabled : undefined,
          krampusEnabled:
            typeof msg.krampusEnabled === 'boolean' ? msg.krampusEnabled : undefined,
          werewolfEnabled:
            typeof msg.werewolfEnabled === 'boolean' ? msg.werewolfEnabled : undefined,
        });
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'USE_WOLFSBANE': {
        if (!meta) return;
        const res = gameManager.useWolfsbaneRemoveVenom(meta.roomCode, meta.playerId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'CHOOSE_HYBRID_DECK': {
        if (!meta) return;
        const res = gameManager.setHybridDeckChoice(meta.roomCode, meta.playerId, msg.deckChoice);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'USE_FRUIT_CAKE': {
        if (!meta) return;
        const res = gameManager.useFruitCake(meta.roomCode, meta.playerId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'START_GAME':
      case 'PLAY_AGAIN': {
        if (!meta) return;
        const res = gameManager.startGame(meta.roomCode, meta.playerId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'PLAY_DAYLIGHT': {
        if (!meta) return;
        const res = gameManager.playDaylight(meta.roomCode, meta.playerId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'SKIP_DAYLIGHT': {
        if (!meta) return;
        gameManager.skipDaylight(meta.roomCode, meta.playerId);
        break;
      }
      case 'SUBMIT_DRAFT_PICK': {
        if (!meta) return;
        const res = gameManager.submitDraftPick(
          meta.roomCode,
          meta.playerId,
          msg.cardUid,
          msg.targetPlayerId || null
        );
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'UNSELECT_DRAFT_PICK': {
        if (!meta) return;
        gameManager.unselectDraftPick(meta.roomCode, meta.playerId, msg.targetPlayerId || null);
        break;
      }
      case 'SUBMIT_PLAY_CARDS': {
        if (!meta) return;
        const res = gameManager.submitPlayCards(
          meta.roomCode,
          meta.playerId,
          msg.assignments,
          msg.targetPlayerId || null
        );
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'UNSELECT_PLAY_CARDS': {
        if (!meta) return;
        gameManager.unselectPlayCards(meta.roomCode, meta.playerId);
        break;
      }
      case 'TRIGGER_KEEP_DOWN': {
        if (!meta) return;
        const res = gameManager.triggerKeepDown(meta.roomCode, meta.playerId, msg.action);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'SKIP_PRE_RESOLVE': {
        if (!meta) return;
        gameManager.skipPreResolve(meta.roomCode, meta.playerId);
        break;
      }
      case 'SUBMIT_CHOICE': {
        if (!meta) return;
        const res = gameManager.submitPromptChoice(
          meta.roomCode,
          meta.playerId,
          msg.promptId,
          msg.choice
        );
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'USE_FEED': {
        if (!meta) return;
        const res = gameManager.useFeed(meta.roomCode, meta.playerId, msg.targetId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'USE_VERVAIN_CURSE': {
        if (!meta) return;
        const res = gameManager.useVervainRemoveCurse(meta.roomCode, meta.playerId);
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'REMOVE_STATUS_WITH_HOLY': {
        if (!meta) return;
        const res = gameManager.useRemoveRevenantStatus(
          meta.roomCode,
          meta.playerId,
          msg.statusCardId
        );
        if (res?.error) send(ws, { type: 'ERROR', message: res.error });
        break;
      }
      case 'READY_NEXT_ROUND': {
        if (!meta) return;
        gameManager.readyNextRound(meta.roomCode, meta.playerId);
        break;
      }
      case 'LEAVE_ROOM': {
        if (!meta) return;
        if (roomSockets.has(meta.roomCode)) roomSockets.get(meta.roomCode).delete(ws);
        clientMeta.delete(ws);
        gameManager.leaveRoom(meta.roomCode, meta.playerId);
        send(ws, { type: 'LEFT_ROOM' });
        break;
      }
      case 'PING': {
        send(ws, { type: 'PONG', t: Date.now() });
        break;
      }
      default:
        send(ws, { type: 'ERROR', message: `Unknown action: ${msg.type}` });
    }
  });

  ws.on('close', () => {
    const meta = clientMeta.get(ws);
    if (!meta) return;
    if (roomSockets.has(meta.roomCode)) roomSockets.get(meta.roomCode).delete(ws);
    clientMeta.delete(ws);
    gameManager.markDisconnected(meta.roomCode, meta.playerId);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const lans = getLanAddresses();
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log(`║      BITE — Multiplayer Server (${EXPECTED_DECK_TOTAL} cards)     ║`);
  console.log('╚════════════════════════════════════════════════╝');
  console.log(`  Local:   http://localhost:${PORT}`);
  for (const l of lans) {
    console.log(`  Phone:   ws://${l.address}:${PORT}  (${l.name})`);
  }
  console.log('\n  Share the Phone URL with friends on the same Wi-Fi!\n');
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down Bite server...`);
  for (const ws of wss.clients) {
    try {
      ws.close(1001, 'Server shutting down');
    } catch {
      // Ignore already closed sockets
    }
  }
  wss.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
