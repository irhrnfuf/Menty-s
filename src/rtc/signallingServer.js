const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const LIVE_ROOMS = new Map();
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const TURN_CREDENTIAL_TTL_SEC = 3600; // 1 hour short-lived credentials

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch (e) {
        cookies[key] = val;
      }
    }
  });
  return cookies;
}

function buildIceServers(userId) {
  const stunEnv = process.env.STUN_URLS || 'stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302';
  const stunUrls = stunEnv
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  const iceServers = [];
  if (stunUrls.length > 0) {
    iceServers.push({ urls: stunUrls });
  }

  const turnEnv = process.env.TURN_URLS || process.env.TURN_URL || '';
  const turnUrls = turnEnv
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  let turnConfigured = false;
  if (turnUrls.length > 0) {
    const turnSecret = process.env.TURN_SECRET;
    if (turnSecret) {
      // Short-lived coturn REST API HMAC-SHA1 credentials
      const unixExpiry = Math.floor(Date.now() / 1000) + TURN_CREDENTIAL_TTL_SEC;
      const username = `${unixExpiry}:${userId || 'menty-user'}`;
      const credential = crypto
        .createHmac('sha1', turnSecret)
        .update(username)
        .digest('base64');
      iceServers.push({ urls: turnUrls, username, credential });
      turnConfigured = true;
    } else if (process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
      iceServers.push({
        urls: turnUrls,
        username: process.env.TURN_USERNAME,
        credential: process.env.TURN_CREDENTIAL
      });
      turnConfigured = true;
    }
  }

  return { iceServers, turnConfigured };
}

function isMentorSession(session) {
  if (!session || !session.role) return false;
  const r = String(session.role).toLowerCase();
  return r.includes('mentor') || r.includes('dean') || r.includes('faculty');
}

function isUserAuthorizedForRoom(session, room) {
  if (!session || !room) return false;
  if (isMentorSession(session)) {
    return room.mentorEmail === session.email || room.mentorId === session.userId;
  }
  if (String(session.role).toLowerCase() === 'student') {
    return Boolean(session.studentId && session.studentId === room.studentId);
  }
  return false;
}

function serializeRoomForUser(room) {
  const participants = [];
  for (const [, p] of room.participants.entries()) {
    participants.push({
      userId: p.userId,
      name: p.name,
      role: p.role,
      micMuted: Boolean(p.micMuted),
      camOff: Boolean(p.camOff),
      screenSharing: Boolean(p.screenSharing),
      handRaised: Boolean(p.handRaised),
      joinedAt: p.joinedAt
    });
  }
  return {
    roomId: room.roomId,
    mentorId: room.mentorId,
    mentorName: room.mentorName,
    studentId: room.studentId,
    studentName: room.studentName,
    createdAt: room.createdAt,
    status: room.status,
    durationMinutes: room.durationMinutes,
    participants
  };
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    try {
      ws.send(JSON.stringify(payload));
    } catch (e) {
      // Ignore closed socket write errors
    }
  }
}

function broadcastToRoom(room, payload, excludeUserId = null) {
  for (const [uid, participant] of room.participants.entries()) {
    if (excludeUserId && uid === excludeUserId) continue;
    sendJson(participant.ws, payload);
  }
}

function terminateRoom(room, reason = 'Meeting ended by host') {
  if (!room || room.status === 'ended') return;
  room.status = 'ended';
  room.endedAt = new Date().toISOString();

  broadcastToRoom(room, {
    type: 'meeting-ended',
    roomId: room.roomId,
    reason
  });

  for (const [, participant] of room.participants.entries()) {
    try {
      participant.ws.close(1000, reason);
    } catch (e) {
      // Ignore
    }
  }
  room.participants.clear();
}

function attachRtcSignalling(app, server, { SESSION_STORE, SESSION_COOKIE_NAME, loadStudentsFromFile, logSecurityEvent }) {
  function getAuthenticatedSession(req) {
    const token = req.cookies ? req.cookies[SESSION_COOKIE_NAME] : null;
    if (!token || !SESSION_STORE.has(token)) return null;
    const session = SESSION_STORE.get(token);
    if (session.expiresAt && session.expiresAt < Date.now()) {
      SESSION_STORE.delete(token);
      return null;
    }
    return session;
  }

  // --------------------------------------------------------------------------
  // 1. REST Endpoints for Meeting Lifecycle & ICE Configuration
  // --------------------------------------------------------------------------

  // Create or retrieve an active room for a mentor–student pair
  app.post('/api/rtc/rooms', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (!isMentorSession(session)) {
      return res.status(403).json({ success: false, message: 'Only mentors can create meeting rooms' });
    }

    const { studentId, durationMinutes } = req.body || {};
    if (!studentId || typeof studentId !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid studentId is required' });
    }

    const students = loadStudentsFromFile();
    const student = students.find((s) => s.id === studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Reuse an existing non-ended room for the same mentor + student
    for (const room of LIVE_ROOMS.values()) {
      if (room.status !== 'ended' && room.mentorEmail === session.email && room.studentId === student.id) {
        return res.json({ success: true, room: serializeRoomForUser(room) });
      }
    }

    const roomId = `room-${crypto.randomBytes(6).toString('hex')}`;
    const room = {
      roomId,
      mentorId: session.userId,
      mentorName: session.name,
      mentorEmail: session.email,
      studentId: student.id,
      studentName: student.name,
      createdAt: new Date().toISOString(),
      lastActivityAt: Date.now(),
      status: 'waiting',
      durationMinutes: Number(durationMinutes) > 0 ? Number(durationMinutes) : 10,
      participants: new Map()
    };

    LIVE_ROOMS.set(roomId, room);
    if (logSecurityEvent) {
      logSecurityEvent('RTC_ROOM_CREATED', session.email, req.ip, 'SUCCESS', { roomId, studentId: student.id });
    }

    return res.status(201).json({ success: true, room: serializeRoomForUser(room) });
  });

  // List active rooms for the authenticated user (Mentor or Student)
  app.get('/api/rtc/rooms/active', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const rooms = [];
    for (const room of LIVE_ROOMS.values()) {
      if (room.status !== 'ended' && isUserAuthorizedForRoom(session, room)) {
        rooms.push(serializeRoomForUser(room));
      }
    }
    return res.json({ success: true, rooms });
  });

  // Get specific room metadata (membership validated)
  app.get('/api/rtc/rooms/:roomId', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const room = LIVE_ROOMS.get(req.params.roomId);
    if (!room || room.status === 'ended') {
      return res.status(404).json({ success: false, message: 'Meeting room not found or has ended' });
    }
    if (!isUserAuthorizedForRoom(session, room)) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this meeting room' });
    }

    return res.json({ success: true, room: serializeRoomForUser(room) });
  });

  // End meeting room for all participants
  app.post('/api/rtc/rooms/:roomId/end', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const room = LIVE_ROOMS.get(req.params.roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Meeting room not found' });
    }
    if (!isMentorSession(session) || (room.mentorEmail !== session.email && room.mentorId !== session.userId)) {
      return res.status(403).json({ success: false, message: 'Only the host mentor can terminate this meeting' });
    }

    terminateRoom(room, 'Meeting ended by mentor');
    if (logSecurityEvent) {
      logSecurityEvent('RTC_ROOM_ENDED', session.email, req.ip, 'SUCCESS', { roomId: room.roomId });
    }
    return res.json({ success: true, message: 'Meeting terminated for all participants' });
  });

  // Return STUN/TURN ICE server configuration (authenticated, short-lived credentials)
  app.get('/api/rtc/ice-config', (req, res) => {
    const session = getAuthenticatedSession(req);
    if (!session) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const config = buildIceServers(session.userId);
    return res.json({
      success: true,
      iceServers: config.iceServers,
      turnConfigured: config.turnConfigured
    });
  });

  // --------------------------------------------------------------------------
  // 2. WebSocket Signalling Server (/ws/meetings)
  // --------------------------------------------------------------------------
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(req.url, 'http://localhost');
    } catch (e) {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    if (parsedUrl.pathname !== '/ws/meetings') {
      return; // Not our WebSocket endpoint
    }

    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE_NAME];
    const session = token && SESSION_STORE.has(token) ? SESSION_STORE.get(token) : null;

    if (!session || (session.expiresAt && session.expiresAt < Date.now())) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    const roomId = parsedUrl.searchParams.get('roomId');
    const room = roomId ? LIVE_ROOMS.get(roomId) : null;
    if (!room || room.status === 'ended') {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    if (!isUserAuthorizedForRoom(session, room)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req, { session, room });
    });
  });

  wss.on('connection', (ws, req, { session, room }) => {
    const userId = session.userId;
    const participantRole = isMentorSession(session) ? 'mentor' : 'student';

    // Close any previous stale connection for this same userId to avoid duplicates
    const existing = room.participants.get(userId);
    if (existing && existing.ws !== ws) {
      try {
        existing.ws.close(4001, 'Replaced by new connection');
      } catch (e) {
        // Ignore
      }
      room.participants.delete(userId);
    }

    const participant = {
      ws,
      userId,
      name: session.name,
      role: participantRole,
      micMuted: false,
      camOff: false,
      screenSharing: false,
      handRaised: false,
      joinedAt: new Date().toISOString(),
      msgTimestamps: []
    };

    room.participants.set(userId, participant);
    room.lastActivityAt = Date.now();
    if (room.participants.size >= 2) {
      room.status = 'active';
    }

    // Send room snapshot + self identity to the newly connected client
    sendJson(ws, {
      type: 'room-joined',
      roomId: room.roomId,
      self: {
        userId: participant.userId,
        name: participant.name,
        role: participant.role
      },
      room: serializeRoomForUser(room)
    });

    // Notify the other participant that this peer joined
    broadcastToRoom(
      room,
      {
        type: 'participant-joined',
        roomId: room.roomId,
        participant: {
          userId: participant.userId,
          name: participant.name,
          role: participant.role,
          micMuted: false,
          camOff: false,
          screenSharing: false,
          handRaised: false
        }
      },
      userId
    );

    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (raw) => {
      // Rate limit: max 80 signalling messages per 10s per socket
      const now = Date.now();
      participant.msgTimestamps = participant.msgTimestamps.filter((ts) => now - ts < 10000);
      if (participant.msgTimestamps.length >= 80) {
        sendJson(ws, { type: 'error', code: 'RATE_LIMITED', message: 'Signalling rate limit exceeded' });
        return;
      }
      participant.msgTimestamps.push(now);
      room.lastActivityAt = now;

      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch (e) {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'ping':
          sendJson(ws, { type: 'pong', ts: now });
          break;

        case 'webrtc-offer':
          if (!msg.sdp || typeof msg.sdp !== 'object') return;
          broadcastToRoom(
            room,
            {
              type: 'webrtc-offer',
              fromUserId: userId,
              fromRole: participantRole,
              sdp: msg.sdp
            },
            userId
          );
          break;

        case 'webrtc-answer':
          if (!msg.sdp || typeof msg.sdp !== 'object') return;
          broadcastToRoom(
            room,
            {
              type: 'webrtc-answer',
              fromUserId: userId,
              fromRole: participantRole,
              sdp: msg.sdp
            },
            userId
          );
          break;

        case 'ice-candidate':
          if (!msg.candidate || typeof msg.candidate !== 'object') return;
          broadcastToRoom(
            room,
            {
              type: 'ice-candidate',
              fromUserId: userId,
              fromRole: participantRole,
              candidate: msg.candidate
            },
            userId
          );
          break;

        case 'media-state':
          if (typeof msg.micMuted === 'boolean') participant.micMuted = msg.micMuted;
          if (typeof msg.camOff === 'boolean') participant.camOff = msg.camOff;
          if (typeof msg.screenSharing === 'boolean') participant.screenSharing = msg.screenSharing;
          broadcastToRoom(
            room,
            {
              type: 'media-state',
              fromUserId: userId,
              fromRole: participantRole,
              micMuted: participant.micMuted,
              camOff: participant.camOff,
              screenSharing: participant.screenSharing
            },
            userId
          );
          break;

        case 'raise-hand':
          participant.handRaised = Boolean(msg.raised);
          broadcastToRoom(
            room,
            {
              type: 'raise-hand',
              fromUserId: userId,
              fromName: participant.name,
              fromRole: participantRole,
              raised: participant.handRaised
            },
            userId
          );
          break;

        case 'reaction':
          if (typeof msg.emoji !== 'string' || msg.emoji.length > 8) return;
          broadcastToRoom(
            room,
            {
              type: 'reaction',
              fromUserId: userId,
              fromName: participant.name,
              emoji: msg.emoji
            },
            userId
          );
          break;

        case 'end-meeting':
          if (participantRole === 'mentor') {
            terminateRoom(room, 'Meeting ended by mentor');
          }
          break;

        default:
          break;
      }
    });

    ws.on('close', () => {
      const current = room.participants.get(userId);
      if (current && current.ws === ws) {
        room.participants.delete(userId);
        room.lastActivityAt = Date.now();
        if (room.status !== 'ended') {
          if (room.participants.size < 2) {
            room.status = 'waiting';
          }
          broadcastToRoom(room, {
            type: 'participant-left',
            roomId: room.roomId,
            userId,
            role: participantRole,
            name: participant.name
          });
        }
      }
    });
  });

  // Periodic WebSocket heartbeat & abandoned room cleanup
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [, room] of LIVE_ROOMS.entries()) {
      for (const [, p] of room.participants.entries()) {
        if (p.ws.isAlive === false) {
          p.ws.terminate();
          continue;
        }
        p.ws.isAlive = false;
        try {
          p.ws.ping();
        } catch (e) {
          // Ignore
        }
      }
      if (room.status === 'ended' && now - room.lastActivityAt > 5 * 60 * 1000) {
        LIVE_ROOMS.delete(room.roomId);
      } else if (room.participants.size === 0 && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        LIVE_ROOMS.delete(room.roomId);
      }
    }
  }, 30000);

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }
}

module.exports = {
  attachRtcSignalling
};
