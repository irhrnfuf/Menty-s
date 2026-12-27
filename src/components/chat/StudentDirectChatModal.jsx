'use client';

import { useEffect, useRef, useState } from 'react';
import { ChatComposer } from '@astryxdesign/core/Chat';
import { Stack } from '@astryxdesign/core/Layout';
import { MessageSquare, X } from 'lucide-react';
import DirectMessageFeed from './DirectMessageFeed.jsx';

export default function StudentDirectChatModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [studentId, setStudentId] = useState('student-1');
  const [mentorName, setMentorName] = useState('Prof. Arjun Kumar');
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [mentorTyping, setMentorTyping] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const feedRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  async function loadThread(targetStudentId) {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/student/messages?studentId=${encodeURIComponent(targetStudentId)}`);
      const data = await res.json();
      if (data && data.success && Array.isArray(data.conversations) && data.conversations.length > 0) {
        const conv = data.conversations[0];
        setConversation(conv);
        setMessages(Array.isArray(conv.messages) ? conv.messages : []);
      } else {
        setConversation(null);
        setMessages([]);
      }
    } catch {
      setErrorMsg('Unable to load mentor messages right now.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    const onOpen = (e) => {
      const detail = e?.detail || {};
      const nextStudentId = detail.studentId || 'student-1';
      setStudentId(nextStudentId);
      if (detail.mentorName) setMentorName(detail.mentorName);
      setIsOpen(true);
      loadThread(nextStudentId);
    };

    const onRealtimeMessage = (e) => {
      const payload = e?.detail;
      if (!payload) return;
      const matchesConv = conversation && (payload.conversationId === conversation.id || payload.conversation?.id === conversation.id);
      const matchesStudent = payload.studentId === studentId || payload.conversation?.studentId === studentId;
      if (!matchesConv && !matchesStudent) return;

      if (payload.conversation && Array.isArray(payload.conversation.messages)) {
        setConversation(payload.conversation);
        setMessages(payload.conversation.messages);
      } else if (payload.message) {
        setMessages((prev) => (prev.some((m) => m.id === payload.message.id) ? prev : [...prev, payload.message]));
      }
      setMentorTyping(false);
    };

    const onRealtimeTyping = (e) => {
      const payload = e?.detail;
      if (!payload || payload.senderType === 'student') return;
      if (conversation && payload.conversationId && payload.conversationId !== conversation.id) return;
      setMentorTyping(Boolean(payload.isTyping));
      clearTimeout(typingTimeoutRef.current);
      if (payload.isTyping) {
        typingTimeoutRef.current = setTimeout(() => setMentorTyping(false), 3000);
      }
    };

    window.addEventListener('menty:open-student-chat', onOpen);
    window.addEventListener('menty:realtime-message', onRealtimeMessage);
    window.addEventListener('menty:realtime-typing', onRealtimeTyping);
    return () => {
      window.removeEventListener('menty:open-student-chat', onOpen);
      window.removeEventListener('menty:realtime-message', onRealtimeMessage);
      window.removeEventListener('menty:realtime-typing', onRealtimeTyping);
      clearTimeout(typingTimeoutRef.current);
    };
  }, [conversation, studentId]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isOpen, mentorTyping]);

  async function handleSend(value) {
    const clean = String(value || '').trim();
    if (!clean || isSending) return;
    setIsSending(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/student/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          conversationId: conversation?.id || null,
          body: clean
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.message || 'Failed to send message');
      }
      if (data.conversation) {
        setConversation(data.conversation);
        setMessages(Array.isArray(data.conversation.messages) ? data.conversation.messages : []);
      } else if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      setDraft('');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  }

  function notifyTyping(text) {
    setDraft(text);
    if (!conversation?.id) return;
    fetch('/api/realtime/typing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: conversation.id,
        senderType: 'student',
        isTyping: text.trim().length > 0
      })
    }).catch(() => {});
  }

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Direct Chat with ${mentorName}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'var(--background-overlay)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsOpen(false);
      }}
    >
      <div
        style={{
          width: 'min(520px, 96vw)',
          maxHeight: '84dvh',
          background: 'var(--modal-background)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-primary)',
          borderRadius: 'var(--radius-card, 12px)',
          boxShadow: 'var(--shadow-modal)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-primary)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: '34px',
                height: '34px',
                borderRadius: 'var(--radius-control, 8px)',
                background: 'var(--accent-subtle)',
                border: '1px solid var(--border-primary)',
                color: 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <MessageSquare size={17} />
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: '14.5px', letterSpacing: '-0.01em' }}>{mentorName}</div>
              {mentorTyping && (
                <div style={{ fontSize: '11.5px', color: 'var(--status-success)', fontWeight: 600 }}>Typing...</div>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close direct chat"
            onClick={() => setIsOpen(false)}
            style={{
              border: '1px solid var(--border-primary)',
              background: 'var(--background-secondary)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: 'var(--radius-control, 8px)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          ref={feedRef}
          style={{
            flex: 1,
            minHeight: '240px',
            maxHeight: '420px',
            overflowY: 'auto',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          {isLoading ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', padding: '24px 0' }}>
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', padding: '24px 0' }}>
              No messages yet. Start a direct conversation with {mentorName}.
            </div>
          ) : (
            <DirectMessageFeed
              messages={messages}
              isStudentView
              peerName={mentorName}
            />
          )}
          {errorMsg && (
            <div style={{ color: 'var(--status-danger)', fontSize: '12px', textAlign: 'center' }}>{errorMsg}</div>
          )}
        </div>

        <div
          style={{
            padding: '12px 16px 16px',
            borderTop: '1px solid var(--border-primary)',
            display: 'flex',
            justifyContent: 'center'
          }}
        >
          <Stack direction="vertical" width={488} maxWidth="100%">
            <ChatComposer
              value={draft}
              onChange={notifyTyping}
              placeholder={`Message ${mentorName}...`}
              isDisabled={isSending}
              onSubmit={handleSend}
            />
          </Stack>
        </div>
      </div>
    </div>
  );
}
