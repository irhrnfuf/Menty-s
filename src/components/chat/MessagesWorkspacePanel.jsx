'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  ArrowUp,
  Calendar,
  Paperclip,
  Search,
  SquarePen,
  User
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import CharacterAvatarSvg from '../common/CharacterAvatarSvg.jsx';
import { DEFAULT_AVATAR_CONFIG } from '../common/avatarTraits.js';
import { useStudentAvatar } from '../../hooks/useStudentAvatar.js';
import { getStudentAvatarConfig } from '../insights/RosterStudentAvatars.jsx';
import './messages-workspace.css';

function getCleanInitials(name = '') {
  const parts = String(name)
    .replace(/^(prof\.?|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function groupMessages(messages, isStudentView) {
  const groups = [];
  for (const msg of messages) {
    const senderType = String(msg.senderType || msg.sender || msg.role || '').toLowerCase();
    const isMe = isStudentView
      ? senderType === 'student' || senderType === 'me'
      : senderType !== 'student';
    const last = groups[groups.length - 1];
    if (last && last.isMe === isMe) {
      last.items.push(msg);
    } else {
      groups.push({
        key: msg.id || `${isMe ? 'me' : 'them'}-${groups.length}`,
        isMe,
        items: [msg]
      });
    }
  }
  return groups;
}

function formatMsgTime(msg) {
  if (msg.time) return msg.time;
  if (msg.timestamp) {
    const d = new Date(msg.timestamp);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    return String(msg.timestamp);
  }
  return '';
}

function isFacultyOrOffice(conv, name = '') {
  const lower = String(name || '').toLowerCase();
  const role = String(conv?.sender?.role || conv?.role || conv?.category || '').toLowerCase();
  return (
    role.includes('faculty') ||
    role.includes('dean') ||
    role.includes('office') ||
    role.includes('mentor') ||
    role.includes('admin') ||
    lower.includes('dr.') ||
    lower.includes('prof.') ||
    lower.includes('office') ||
    lower.includes('dean') ||
    lower.includes('committee') ||
    lower.includes('department')
  );
}

function resolveTargetStudentId(activeConv, peerTitle) {
  if (!activeConv) return null;
  if (activeConv.studentId) return activeConv.studentId;
  if (activeConv.sender?.studentId) return activeConv.sender.studentId;
  if (typeof window !== 'undefined' && typeof window.findStudentIdByName === 'function') {
    const matched = window.findStudentIdByName(peerTitle);
    if (matched) return matched;
  }
  return null;
}

export default function MessagesWorkspacePanel() {
  const { user } = useAuth();
  const [hostEl, setHostEl] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [meeraSynced, setMeeraSynced] = useState(null);
  const { avatar: meeraFallback } = useStudentAvatar(null);
  const feedRef = useRef(null);
  const typingTimerRef = useRef(null);

  const isStudent = useMemo(() => {
    const role = String(user?.role || '').toLowerCase();
    if (role.includes('student')) return true;
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/student')) return true;
    return false;
  }, [user]);

  const studentId = user?.studentId || 'student-1';

  useEffect(() => {
    const mount = document.getElementById('messagesView');
    if (mount) {
      mount.innerHTML = '<div id="reactMessagesMount" style="width:100%;height:100%;min-height:0;flex:1;display:flex;"></div>';
      setHostEl(document.getElementById('reactMessagesMount'));
    }
  }, []);

  async function loadConversations(preferredId = null) {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const url = isStudent
        ? `/api/student/messages?studentId=${encodeURIComponent(studentId)}`
        : '/api/messages';
      const res = await fetch(url);
      const data = await res.json();
      const list = Array.isArray(data?.conversations) ? data.conversations : [];
      setConversations(list);
      setActiveId((prev) => {
        if (preferredId && list.some((c) => c.id === preferredId)) return preferredId;
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } catch {
      setErrorMsg('Unable to load conversations.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (!hostEl) return;
    loadConversations();
  }, [hostEl, isStudent, studentId]);

  useEffect(() => {
    const onRealtimeMessage = (e) => {
      const payload = e?.detail;
      if (!payload) return;
      if (payload.conversation) {
        const updated = payload.conversation;
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === updated.id);
          if (!exists) return [updated, ...prev];
          return prev.map((c) => (c.id === updated.id ? updated : c));
        });
      } else {
        loadConversations(activeId);
      }
    };

    const onRealtimeTyping = (e) => {
      const payload = e?.detail;
      if (!payload || !activeId) return;
      if (payload.conversationId === activeId && payload.senderType !== (isStudent ? 'student' : 'mentor')) {
        setPeerTyping(Boolean(payload.isTyping));
      }
    };

    const onSelectConvEvent = (e) => {
      const convId = e?.detail?.conversationId;
      if (convId) {
        loadConversations(convId);
      } else {
        loadConversations(activeId);
      }
    };

    window.addEventListener('menty:new-message', onRealtimeMessage);
    window.addEventListener('menty:typing', onRealtimeTyping);
    window.addEventListener('menty:select-conversation', onSelectConvEvent);

    return () => {
      window.removeEventListener('menty:new-message', onRealtimeMessage);
      window.removeEventListener('menty:typing', onRealtimeTyping);
      window.removeEventListener('menty:select-conversation', onSelectConvEvent);
    };
  }, [activeId, isStudent, studentId]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) || conversations[0] || null,
    [conversations, activeId]
  );

  const messages = Array.isArray(activeConv?.messages) ? activeConv.messages : [];
  const peerTitle = isStudent
    ? 'Prof. Arjun Kumar'
    : (activeConv?.sender?.name || activeConv?.subject || 'Select a conversation');
  const peerInitials = getCleanInitials(peerTitle);
  const targetStudentId = useMemo(
    () => (isStudent ? studentId : resolveTargetStudentId(activeConv, peerTitle)),
    [isStudent, studentId, activeConv, peerTitle]
  );

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages.length, activeConv?.id, peerTyping]);

  useEffect(() => {
    let active = true;
    const meeraId =
      (typeof window !== 'undefined' && typeof window.findStudentIdByName === 'function'
        ? window.findStudentIdByName('Meera Nair')
        : null) || 'student-1';
    fetch(`/api/students/${encodeURIComponent(meeraId)}/avatar`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data.avatar) return;
        const merged = { ...DEFAULT_AVATAR_CONFIG, ...data.avatar };
        setMeeraSynced(merged);
        try {
          localStorage.setItem(`menty_student_avatar:${meeraId}`, JSON.stringify(merged));
        } catch {
          // Ignore quota errors
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const visibleConvs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((c) => {
      const name = String(c.sender?.name || c.peerName || c.name || c.studentName || c.subject || '').toLowerCase();
      const isUnread = Boolean(c.unread || (c.unreadCount || 0) > 0);
      const isFaculty = isFacultyOrOffice(c, name);
      if (tab === 'unread' && !isUnread) return false;
      if (tab === 'students' && isFaculty) return false;
      if (tab === 'faculty' && !isFaculty) return false;
      if (!q) return true;
      return name.includes(q) || String(c.lastMessage || c.preview || c.subject || '').toLowerCase().includes(q);
    });
  }, [conversations, searchQuery, tab]);

  const renderPeerAvatar = (conv, name, size = 'md') => {
    const isFaculty = isFacultyOrOffice(conv, name);
    if (isFaculty) {
      return (
        <span className={`mp-avatar ${size === 'sm' ? 'sm' : ''}`} aria-hidden="true">
          {getCleanInitials(name)}
        </span>
      );
    }
    const sid = resolveTargetStudentId(conv, name) || '';
    const cfg = getStudentAvatarConfig(sid, name, meeraSynced, meeraFallback);
    return (
      <span className={`mp-avatar mp-avatar-custom ${size === 'sm' ? 'sm' : ''}`} aria-hidden="true">
        <CharacterAvatarSvg config={cfg} className="mp-avatar-svg" />
      </span>
    );
  };

  const groups = useMemo(() => groupMessages(messages, isStudent), [messages, isStudent]);

  async function handleSend() {
    const clean = draft.trim();
    if (!clean || isSending || (!activeConv && !isStudent)) return;
    setIsSending(true);
    setErrorMsg('');
    try {
      const endpoint = isStudent
        ? '/api/student/messages/send'
        : `/api/messages/${encodeURIComponent(activeConv.id)}/reply`;
      const payload = isStudent
        ? { studentId, conversationId: activeConv?.id || null, body: clean }
        : { body: clean, senderName: user?.name || 'Prof. Arjun Kumar' };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || data?.error) {
        throw new Error(data?.error || 'Failed to send message.');
      }
      setDraft('');
      if (data?.conversation) {
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === data.conversation.id);
          if (!exists) return [data.conversation, ...prev];
          return prev.map((c) => (c.id === data.conversation.id ? data.conversation : c));
        });
        setActiveId(data.conversation.id);
      } else {
        await loadConversations(activeConv?.id || null);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  }

  function handleDraftChange(val) {
    setDraft(val);
    if (!activeConv?.id) return;
    clearTimeout(typingTimerRef.current);
    fetch('/api/messages/typing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: activeConv.id,
        senderType: isStudent ? 'student' : 'mentor',
        isTyping: Boolean(val.trim())
      })
    }).catch(() => {});
    typingTimerRef.current = setTimeout(() => {
      fetch('/api/messages/typing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConv.id,
          senderType: isStudent ? 'student' : 'mentor',
          isTyping: false
        })
      }).catch(() => {});
    }, 1800);
  }

  function handleOpenProfile() {
    if (isStudent) {
      const mentorNav = document.querySelector('a.nav-item[data-route="/student/mentor"]');
      if (mentorNav) mentorNav.click();
      return;
    }
    if (targetStudentId && typeof window.openStudentDrawer === 'function') {
      window.openStudentDrawer(targetStudentId);
    }
  }

  function handleOpenSchedule() {
    if (isStudent) {
      const mentorNav = document.querySelector('a.nav-item[data-route="/student/mentor"]');
      if (mentorNav) mentorNav.click();
      return;
    }
    if (targetStudentId && typeof window.openScheduler === 'function') {
      window.openScheduler(targetStudentId);
      return;
    }
    const calNav = document.querySelector('a.nav-item[data-route="/mentor/calendar"]');
    if (calNav) calNav.click();
  }

  function handleCompose() {
    const composeBtn = document.getElementById('openComposeModalBtn');
    if (composeBtn) {
      composeBtn.click();
    } else {
      const input = document.querySelector('.mp-search input');
      if (input) input.focus();
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim() || isSending) return;
    handleSend();
  };

  if (!hostEl) return null;

  const canOpenProfile = isStudent || Boolean(targetStudentId);
  const canSchedule = isStudent || Boolean(targetStudentId) || Boolean(document.querySelector('a.nav-item[data-route="/mentor/calendar"]'));

  return createPortal(
    <div className="mp-shell">
      {/* Left Pane: Editorial Inbox */}
      <aside className="mp-inbox" aria-label="Conversations">
        <div className="mp-inbox-head">
          <div className="mp-inbox-top">
            <div className="mp-title-group">
              <h2 className="mp-title">Messages</h2>
            </div>
            <button
              type="button"
              className="mp-icon-btn"
              onClick={handleCompose}
              aria-label="New message"
              title="New message"
            >
              <SquarePen size={14} />
            </button>
          </div>

          <div className="mp-search">
            <Search size={13} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search threads..."
              aria-label="Search conversations"
            />
          </div>

          <div className="mp-tabs" role="group" aria-label="Filter threads">
            {['all', 'unread', 'students', 'faculty'].map((k) => (
              <button
                key={k}
                type="button"
                className="mp-tab"
                aria-pressed={tab === k}
                onClick={() => setTab(k)}
              >
                {tab === k && (
                  <motion.span
                    layoutId="mp-tab-active-bg"
                    className="mp-tab-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="mp-tab-label">{k.charAt(0).toUpperCase() + k.slice(1)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mp-list mp-scroll">
          {isLoading ? (
            <div className="mp-empty-state">Loading conversations...</div>
          ) : visibleConvs.length === 0 ? (
            <div className="mp-empty-state">No conversations match your filter.</div>
          ) : (
            visibleConvs.map((conv) => {
              const name = conv.sender?.name || conv.peerName || conv.name || conv.studentName || conv.subject || 'Unknown';
              const active = activeConv?.id === conv.id;
              const isUnread = Boolean(conv.unread || (conv.unreadCount || 0) > 0);
              const preview = conv.lastMessage || conv.preview || conv.snippet || conv.subject || 'No messages yet';
              return (
                <button
                  key={conv.id}
                  type="button"
                  className={`mp-row ${active ? 'is-active' : ''}`}
                  onClick={() => setActiveId(conv.id)}
                >
                  {renderPeerAvatar(conv, name, 'md')}
                  <span className="mp-row-body">
                    <span className="mp-row-top">
                      <span className="mp-row-name">{name}</span>
                      <span className="mp-row-time">{conv.lastTime || conv.time || ''}</span>
                    </span>
                    <span className="mp-row-preview-wrap">
                      <span className="mp-row-preview">{preview}</span>
                      {isUnread && <span className="mp-row-dot" aria-label="Unread" />}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Center Pane: Calm Conversation Canvas */}
      <section className="mp-thread" aria-label={`Conversation with ${peerTitle}`}>
        <header className="mp-thread-head">
          <div className="mp-peer">
            {renderPeerAvatar(activeConv, peerTitle, 'md')}
            <div>
              <div className="mp-peer-name">{peerTitle}</div>
              {(peerTyping || activeConv?.rollNo) && (
                <div className="mp-peer-meta">
                  {peerTyping ? 'Typing...' : activeConv.rollNo}
                </div>
              )}
            </div>
          </div>

          <div className="mp-head-actions">
            {canOpenProfile && (
              <button
                type="button"
                className="mp-ghost-btn"
                onClick={handleOpenProfile}
                title={isStudent ? 'Open my mentor' : `Open ${peerTitle}'s profile`}
              >
                <User size={13} />
                <span>Profile</span>
              </button>
            )}
            {canSchedule && (
              <button
                type="button"
                className="mp-ghost-btn"
                onClick={handleOpenSchedule}
                title={isStudent ? 'View mentor schedule' : `Schedule check-in with ${peerTitle}`}
              >
                <Calendar size={13} />
                <span>Schedule</span>
              </button>
            )}
          </div>
        </header>

        <div ref={feedRef} className="mp-feed-wrap mp-scroll">
          <div className="mp-feed-inner">
            <div className="mp-date-divider">Today</div>

            {!activeConv && !isStudent ? (
              <div className="mp-empty-state">Select a conversation from the left to start messaging.</div>
            ) : groups.length === 0 ? (
              <div className="mp-empty-state">No messages yet. Say hello below.</div>
            ) : (
              groups.map((group) => (
                <div key={group.key} className={`mp-msg-group ${group.isMe ? 'is-me' : 'is-them'}`}>
                  {!group.isMe && (
                    <span className="mp-msg-group-avatar" aria-hidden="true">
                      {renderPeerAvatar(activeConv, peerTitle, 'sm')}
                    </span>
                  )}
                  {group.items.map((msg, idx) => {
                    const cls = [
                      'mp-bubble',
                      idx > 0 ? 'is-grouped-top' : '',
                      idx < group.items.length - 1 ? 'is-grouped-bot' : ''
                    ].join(' ');
                    return (
                      <motion.div
                        key={msg.id || idx}
                        className={cls}
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                      >
                        {msg.body || msg.text || msg.content}
                      </motion.div>
                    );
                  })}
                  <span className="mp-msg-meta">
                    {group.isMe ? 'Seen · ' : ''}
                    {formatMsgTime(group.items[group.items.length - 1])}
                  </span>
                </div>
              ))
            )}
            {errorMsg && (
              <div style={{ color: 'var(--status-danger)', fontSize: '12px', textAlign: 'center' }}>{errorMsg}</div>
            )}
          </div>
        </div>

        {(activeConv || isStudent) && (
          <div className="mp-composer-wrap">
            <form className="mp-composer-form" onSubmit={handleSubmit}>
              <button type="button" className="mp-composer-attach" aria-label="Attach file" title="Attach">
                <Paperclip size={15} />
              </button>
              <input
                type="text"
                className="mp-composer-input"
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder={`Message ${peerTitle}...`}
                disabled={isSending}
              />
              <button
                type="submit"
                className="mp-send-btn"
                disabled={!draft.trim() || isSending}
                aria-label="Send message"
              >
                <ArrowUp size={16} strokeWidth={2.2} />
              </button>
            </form>
          </div>
        )}
      </section>
    </div>,
    hostEl
  );
}
