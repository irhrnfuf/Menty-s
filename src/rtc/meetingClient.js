/**
 * Menty AI — Real-Time WebRTC & WebSocket Meeting Client
 * Handles 1-to-1 peer-to-peer audio/video, screen sharing, ICE negotiation,
 * presence, reactions, hand-raise signalling, and reconnection.
 */
(function (global) {
  'use strict';

  class MentyMeetingClient {
    constructor(options = {}) {
      this.roomId = options.roomId || null;
      this.role = options.role || 'mentor'; // 'mentor' | 'student'
      this.callbacks = options.callbacks || {};

      this.ws = null;
      this.pc = null;
      this.localStream = null;
      this.remoteStream = null;
      this.remoteScreenStream = null;
      this.remoteScreenSharing = false;
      this.screenStream = null;
      this.screenSender = null;
      this.iceServers = [];
      this.turnConfigured = false;

      this.pendingIceCandidates = [];
      this.makingOffer = false;
      this.ignoreOffer = false;
      this.isPolite = this.role === 'student';

      this.isMicMuted = false;
      this.isCamOff = false;
      this.isScreenSharing = false;
      this.isClosed = false;

      this.wsReconnectAttempts = 0;
      this.maxWsReconnects = 4;
      this.wsReconnectTimer = null;
      this.statsInterval = null;
      this.speakingInterval = null;
      this.audioCtx = null;
    }

    emit(name, payload) {
      const fn = this.callbacks[name];
      if (typeof fn === 'function') {
        try {
          fn(payload);
        } catch (err) {
          console.warn(`[MentyRTC] Callback error (${name}):`, err);
        }
      }
    }

    setStatus(state, detail = '') {
      this.emit('onConnectionState', { state, detail });
    }

    async fetchIceConfig() {
      try {
        const res = await fetch('/api/rtc/ice-config', { credentials: 'include' });
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.iceServers)) {
          this.iceServers = data.iceServers;
          this.turnConfigured = Boolean(data.turnConfigured);
          return;
        }
      } catch (e) {
        // Fallback to public STUN if config endpoint unreachable
      }
      this.iceServers = [{ urls: ['stun:stun.l.google.com:19302'] }];
      this.turnConfigured = false;
    }

    async acquireLocalMedia() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.emit('onMediaError', {
          code: 'UNSUPPORTED_BROWSER',
          message: 'Camera/microphone API is unavailable in this browser context.'
        });
        return null;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
        this.localStream = stream;
        this.isCamOff = stream.getVideoTracks().length === 0;
        this.isMicMuted = stream.getAudioTracks().length === 0;
      } catch (err) {
        // Try audio-only fallback if camera failed or was denied
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          this.localStream = audioOnly;
          this.isCamOff = true;
          this.isMicMuted = false;
          this.emit('onMediaError', {
            code: err.name === 'NotAllowedError' ? 'CAMERA_DENIED' : 'CAMERA_UNAVAILABLE',
            message: 'Camera unavailable or permission denied. Joined with microphone audio only.'
          });
        } catch (audioErr) {
          this.localStream = null;
          this.isCamOff = true;
          this.isMicMuted = true;
          this.emit('onMediaError', {
            code: audioErr.name === 'NotAllowedError' ? 'MEDIA_DENIED' : 'MEDIA_UNAVAILABLE',
            message: 'Camera and microphone access denied or unavailable. Joined in listen-only mode.'
          });
        }
      }

      if (this.localStream) {
        this.localStream.getTracks().forEach((track) => {
          track.onended = () => {
            if (track.kind === 'video') {
              this.isCamOff = true;
              this.emit('onLocalMediaChanged', { stream: this.localStream, micMuted: this.isMicMuted, camOff: true });
              this.sendSignalling({ type: 'media-state', micMuted: this.isMicMuted, camOff: true });
            }
          };
        });
      }

      this.emit('onLocalStream', {
        stream: this.localStream,
        micMuted: this.isMicMuted,
        camOff: this.isCamOff
      });
      return this.localStream;
    }

    async connect(roomId) {
      this.roomId = roomId;
      this.isClosed = false;
      this.setStatus('joining', 'Joining meeting...');

      await this.fetchIceConfig();
      await this.acquireLocalMedia();
      this.openWebSocket();
    }

    openWebSocket() {
      if (this.isClosed || !this.roomId) return;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}/ws/meetings?roomId=${encodeURIComponent(this.roomId)}`;

      try {
        this.ws = new WebSocket(wsUrl);
      } catch (err) {
        this.setStatus('failed', 'Unable to open signalling socket');
        return;
      }

      this.ws.onopen = () => {
        this.wsReconnectAttempts = 0;
        this.setStatus('waiting', 'Waiting for participant...');
      };

      this.ws.onmessage = async (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch (e) {
          return;
        }
        await this.handleSignallingMessage(msg);
      };

      this.ws.onclose = (event) => {
        if (this.isClosed) return;
        if (event.code === 1000 || event.code === 4001) {
          this.setStatus('disconnected', event.reason || 'Disconnected');
          return;
        }
        if (this.wsReconnectAttempts < this.maxWsReconnects) {
          this.wsReconnectAttempts++;
          const delay = Math.min(1000 * Math.pow(2, this.wsReconnectAttempts - 1), 8000);
          this.setStatus('reconnecting', `Reconnecting (${this.wsReconnectAttempts}/${this.maxWsReconnects})...`);
          this.wsReconnectTimer = setTimeout(() => this.openWebSocket(), delay);
        } else {
          this.setStatus('failed', 'Signalling connection lost');
        }
      };

      this.ws.onerror = () => {
        // Error triggers onclose
      };
    }

    sendSignalling(payload) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(payload));
      }
    }

    async handleSignallingMessage(msg) {
      switch (msg.type) {
        case 'room-joined': {
          this.emit('onRoomJoined', msg);
          const others = (msg.room?.participants || []).filter((p) => p.userId !== msg.self?.userId);
          if (others.length > 0) {
            this.emit('onParticipantJoined', others[0]);
            // Sync initial local media state
            this.sendSignalling({
              type: 'media-state',
              micMuted: this.isMicMuted,
              camOff: this.isCamOff,
              screenSharing: this.isScreenSharing
            });
            if (this.role === 'mentor') {
              await this.ensurePeerConnection();
              await this.initiateOffer();
            }
          } else {
            this.setStatus('waiting', 'Waiting for participant...');
          }
          break;
        }

        case 'participant-joined': {
          this.emit('onParticipantJoined', msg.participant);
          this.setStatus('connecting', 'Connecting...');
          this.sendSignalling({
            type: 'media-state',
            micMuted: this.isMicMuted,
            camOff: this.isCamOff,
            screenSharing: this.isScreenSharing
          });
          if (this.role === 'mentor') {
            await this.ensurePeerConnection();
            await this.initiateOffer();
          }
          break;
        }

        case 'participant-left': {
          this.emit('onParticipantLeft', msg);
          this.closePeerConnection();
          this.setStatus('waiting', `${msg.name || 'Participant'} left · Waiting...`);
          break;
        }

        case 'webrtc-offer': {
          await this.ensurePeerConnection();
          const offerCollision = this.makingOffer || this.pc.signalingState !== 'stable';
          this.ignoreOffer = !this.isPolite && offerCollision;
          if (this.ignoreOffer) return;

          await this.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          await this.flushPendingIce();
          const answer = await this.pc.createAnswer();
          await this.pc.setLocalDescription(answer);
          this.sendSignalling({ type: 'webrtc-answer', sdp: this.pc.localDescription });
          break;
        }

        case 'webrtc-answer': {
          if (!this.pc) return;
          if (this.pc.signalingState === 'have-local-offer') {
            await this.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            await this.flushPendingIce();
          }
          break;
        }

        case 'ice-candidate': {
          if (!msg.candidate) return;
          if (!this.pc || !this.pc.remoteDescription) {
            this.pendingIceCandidates.push(msg.candidate);
          } else {
            try {
              await this.pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
            } catch (e) {
              if (!this.ignoreOffer) console.warn('[MentyRTC] ICE candidate error:', e);
            }
          }
          break;
        }

        case 'media-state':
          if (typeof msg.screenSharing === 'boolean') {
            this.remoteScreenSharing = msg.screenSharing;
            if (!msg.screenSharing) {
              if (this.remoteScreenStream) {
                this.remoteScreenStream.getTracks().forEach((t) => this.remoteScreenStream.removeTrack(t));
              }
              this.emit('onRemoteScreenStream', { active: false, stream: null });
            } else if (this.remoteScreenStream && this.remoteScreenStream.getVideoTracks().length > 0) {
              this.emit('onRemoteScreenStream', { active: true, stream: this.remoteScreenStream });
            }
          }
          this.emit('onRemoteMediaState', msg);
          break;

        case 'raise-hand':
          this.emit('onRemoteRaiseHand', msg);
          break;

        case 'reaction':
          this.emit('onRemoteReaction', msg);
          break;

        case 'meeting-ended':
          this.emit('onMeetingEnded', msg);
          this.cleanup();
          break;

        case 'error':
          this.emit('onSignallingError', msg);
          break;

        default:
          break;
      }
    }

    async ensurePeerConnection() {
      if (this.pc && this.pc.connectionState !== 'closed') {
        return this.pc;
      }

      this.pc = new RTCPeerConnection({ iceServers: this.iceServers });
      this.remoteStream = new MediaStream();
      this.remoteScreenStream = new MediaStream();

      if (this.localStream) {
        this.localStream.getTracks().forEach((track) => {
          this.pc.addTrack(track, this.localStream);
        });
      }

      this.pc.onicecandidate = (event) => {
        if (event.candidate) {
          this.sendSignalling({ type: 'ice-candidate', candidate: event.candidate });
        }
      };

      this.pc.ontrack = (event) => {
        const track = event.track;
        if (!track) return;

        if (track.kind === 'audio') {
          if (!this.remoteStream.getAudioTracks().some((t) => t.id === track.id)) {
            this.remoteStream.addTrack(track);
          }
          this.emit('onRemoteStream', { stream: this.remoteStream, track });
          this.startActiveSpeakerMonitor();
        } else if (track.kind === 'video') {
          const hasCameraVideo = this.remoteStream.getVideoTracks().some((t) => t.readyState === 'live');
          if (!hasCameraVideo && !this.remoteScreenSharing) {
            this.remoteStream.addTrack(track);
            this.emit('onRemoteStream', { stream: this.remoteStream, track });
          } else {
            // Secondary video track is screen share
            this.remoteScreenStream.getTracks().forEach((t) => this.remoteScreenStream.removeTrack(t));
            this.remoteScreenStream.addTrack(track);
            this.emit('onRemoteScreenStream', { active: true, stream: this.remoteScreenStream });
            track.onended = () => {
              this.remoteScreenStream.removeTrack(track);
              this.emit('onRemoteScreenStream', { active: false, stream: null });
            };
          }
        }
      };

      this.pc.onnegotiationneeded = async () => {
        if (!this.pc || this.pc.signalingState !== 'stable') return;
        // Avoid glare: only initiate if we have an active peer
        await this.initiateOffer();
      };

      this.pc.oniceconnectionstatechange = () => {
        if (!this.pc) return;
        const iceState = this.pc.iceConnectionState;
        if (iceState === 'checking') {
          this.setStatus('connecting', 'Establishing media...');
        } else if (iceState === 'connected' || iceState === 'completed') {
          this.setStatus('connected', 'Connected');
          this.startStatsMonitor();
        } else if (iceState === 'disconnected') {
          this.setStatus('reconnecting', 'Reconnecting media...');
          try {
            if (typeof this.pc.restartIce === 'function') this.pc.restartIce();
          } catch (e) {}
        } else if (iceState === 'failed') {
          const msg = this.turnConfigured
            ? 'Media connection failed (relay unreachable)'
            : 'Direct P2P failed (TURN relay not configured)';
          this.setStatus('failed', msg);
        } else if (iceState === 'closed') {
          this.setStatus('disconnected', 'Disconnected');
        }
      };

      this.pc.onconnectionstatechange = () => {
        if (!this.pc) return;
        const cState = this.pc.connectionState;
        if (cState === 'connected') {
          this.setStatus('connected', 'Connected');
        } else if (cState === 'failed') {
          this.setStatus('failed', 'Peer connection failed');
        }
      };

      return this.pc;
    }

    async initiateOffer() {
      if (!this.pc || this.makingOffer) return;
      try {
        this.makingOffer = true;
        const offer = await this.pc.createOffer();
        if (this.pc.signalingState !== 'stable') return;
        await this.pc.setLocalDescription(offer);
        this.sendSignalling({ type: 'webrtc-offer', sdp: this.pc.localDescription });
      } catch (err) {
        console.warn('[MentyRTC] Offer error:', err);
      } finally {
        this.makingOffer = false;
      }
    }

    async flushPendingIce() {
      if (!this.pc || !this.pc.remoteDescription) return;
      while (this.pendingIceCandidates.length > 0) {
        const cand = this.pendingIceCandidates.shift();
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch (e) {
          // Ignore stale candidates
        }
      }
    }

    toggleMic(muted) {
      this.isMicMuted = typeof muted === 'boolean' ? muted : !this.isMicMuted;
      if (this.localStream) {
        this.localStream.getAudioTracks().forEach((t) => {
          t.enabled = !this.isMicMuted;
        });
      }
      this.sendSignalling({
        type: 'media-state',
        micMuted: this.isMicMuted,
        camOff: this.isCamOff,
        screenSharing: this.isScreenSharing
      });
      return this.isMicMuted;
    }

    toggleCamera(off) {
      this.isCamOff = typeof off === 'boolean' ? off : !this.isCamOff;
      if (this.localStream) {
        this.localStream.getVideoTracks().forEach((t) => {
          t.enabled = !this.isCamOff;
        });
      }
      this.sendSignalling({
        type: 'media-state',
        micMuted: this.isMicMuted,
        camOff: this.isCamOff,
        screenSharing: this.isScreenSharing
      });
      return this.isCamOff;
    }

    async startScreenShare() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        this.emit('onMediaError', {
          code: 'SCREEN_SHARE_UNSUPPORTED',
          message: 'Screen sharing is not supported in this browser.'
        });
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        const screenTrack = stream.getVideoTracks()[0];
        if (!screenTrack) return false;

        this.screenStream = stream;
        this.isScreenSharing = true;

        if (this.pc) {
          if (this.screenSender) {
            await this.screenSender.replaceTrack(screenTrack);
          } else {
            this.screenSender = this.pc.addTrack(screenTrack, stream);
          }
        }

        // Listen for browser's native "Stop sharing" control
        screenTrack.onended = () => {
          this.stopScreenShare();
        };

        this.sendSignalling({
          type: 'media-state',
          micMuted: this.isMicMuted,
          camOff: this.isCamOff,
          screenSharing: true
        });
        this.emit('onScreenShareState', { active: true, stream });
        return true;
      } catch (err) {
        this.emit('onMediaError', {
          code: err.name === 'NotAllowedError' ? 'SCREEN_SHARE_DENIED' : 'SCREEN_SHARE_ERROR',
          message: err.name === 'NotAllowedError' ? 'Screen sharing permission was cancelled.' : 'Unable to start screen sharing.'
        });
        return false;
      }
    }

    async stopScreenShare() {
      if (!this.isScreenSharing && !this.screenStream) return;
      this.isScreenSharing = false;

      if (this.screenStream) {
        this.screenStream.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
        this.screenStream = null;
      }

      if (this.pc && this.screenSender) {
        try {
          this.pc.removeTrack(this.screenSender);
        } catch (e) {}
        this.screenSender = null;
      }

      this.sendSignalling({
        type: 'media-state',
        micMuted: this.isMicMuted,
        camOff: this.isCamOff,
        screenSharing: false
      });
      this.emit('onScreenShareState', { active: false, stream: null });
    }

    sendRaiseHand(raised) {
      this.sendSignalling({ type: 'raise-hand', raised: Boolean(raised) });
    }

    sendReaction(emoji) {
      this.sendSignalling({ type: 'reaction', emoji });
    }

    endMeetingForAll() {
      this.sendSignalling({ type: 'end-meeting' });
      this.cleanup();
    }

    startStatsMonitor() {
      if (this.statsInterval) clearInterval(this.statsInterval);
      this.statsInterval = setInterval(async () => {
        if (!this.pc || this.pc.iceConnectionState !== 'connected') return;
        try {
          const stats = await this.pc.getStats();
          let rttMs = null;
          stats.forEach((report) => {
            if (report.type === 'candidate-pair' && report.state === 'succeeded' && report.currentRoundTripTime) {
              rttMs = Math.round(report.currentRoundTripTime * 1000);
            }
          });
          if (rttMs !== null && rttMs > 350) {
            this.setStatus('poor', `Poor connection (${rttMs}ms)`);
          } else if (rttMs !== null) {
            this.setStatus('connected', 'Connected');
          }
        } catch (e) {}
      }, 5000);
    }

    startActiveSpeakerMonitor() {
      if (this.speakingInterval) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioCtx) this.audioCtx = new AudioCtx();

        const getAnalyser = (stream) => {
          if (!stream || stream.getAudioTracks().length === 0) return null;
          const src = this.audioCtx.createMediaStreamSource(stream);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          return analyser;
        };

        const localAnalyser = getAnalyser(this.localStream);
        const remoteAnalyser = getAnalyser(this.remoteStream);
        const buf = new Uint8Array(128);

        const levelOf = (analyser) => {
          if (!analyser) return 0;
          analyser.getByteFrequencyData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i];
          return sum / buf.length;
        };

        this.speakingInterval = setInterval(() => {
          const localSpeaking = !this.isMicMuted && levelOf(localAnalyser) > 18;
          const remoteSpeaking = levelOf(remoteAnalyser) > 18;
          this.emit('onActiveSpeaker', { localSpeaking, remoteSpeaking });
        }, 250);
      } catch (e) {
        // Non-blocking fallback
      }
    }

    closePeerConnection() {
      if (this.statsInterval) {
        clearInterval(this.statsInterval);
        this.statsInterval = null;
      }
      if (this.speakingInterval) {
        clearInterval(this.speakingInterval);
        this.speakingInterval = null;
      }
      if (this.pc) {
        try {
          this.pc.close();
        } catch (e) {}
        this.pc = null;
      }
      this.screenSender = null;
      this.remoteStream = null;
      this.pendingIceCandidates = [];
      this.emit('onRemoteStream', { stream: null, track: null });
    }

    cleanup() {
      this.isClosed = true;
      if (this.wsReconnectTimer) {
        clearTimeout(this.wsReconnectTimer);
        this.wsReconnectTimer = null;
      }
      if (this.screenStream) {
        this.screenStream.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
        this.screenStream = null;
      }
      if (this.localStream) {
        this.localStream.getTracks().forEach((t) => t.stop());
        this.localStream = null;
      }
      this.closePeerConnection();
      if (this.audioCtx) {
        try {
          this.audioCtx.close();
        } catch (e) {}
        this.audioCtx = null;
      }
      if (this.ws) {
        try {
          this.ws.close(1000, 'Left meeting');
        } catch (e) {}
        this.ws = null;
      }
    }
  }

  global.MentyMeetingClient = MentyMeetingClient;
})(window);
