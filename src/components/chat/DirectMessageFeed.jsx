'use client';

import { useMemo } from 'react';
import {
  ChatMessageList,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageMetadata
} from '@astryxdesign/core/Chat';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Timestamp } from '@astryxdesign/core/Timestamp';
import { Text } from '@astryxdesign/core/Text';

function toIsoTimestamp(raw) {
  if (!raw || raw === 'Just now') return new Date().toISOString();
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  const timeMatch = String(raw).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (timeMatch) {
    let h = parseInt(timeMatch[1], 10);
    const m = parseInt(timeMatch[2], 10);
    const meridiem = (timeMatch[3] || '').toUpperCase();
    if (meridiem === 'PM' && h < 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  }
  return new Date().toISOString();
}

const SENDER_BUBBLE_STYLE = {
  background: 'var(--accent-primary)',
  color: 'var(--accent-foreground)',
  border: '1px solid var(--border-primary)',
  boxShadow: 'var(--shadow-sm)'
};

const RECEIVER_BUBBLE_STYLE = {
  background: 'var(--background-secondary)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-primary)',
  boxShadow: 'var(--shadow-sm)'
};

export default function DirectMessageFeed({ messages = [], isStudentView = false, peerName = 'Prof. Arjun Kumar' }) {
  const groups = useMemo(() => {
    const grouped = [];
    for (const msg of messages) {
      const isSelf = isStudentView ? msg.senderType === 'student' : msg.senderType !== 'student';
      const senderLabel = isSelf ? 'You' : (msg.senderName || peerName);
      const prev = grouped[grouped.length - 1];
      if (prev && prev.isSelf === isSelf && prev.senderLabel === senderLabel) {
        prev.items.push(msg);
      } else {
        grouped.push({
          id: msg.id,
          isSelf,
          senderLabel,
          items: [msg]
        });
      }
    }
    return grouped;
  }, [messages, isStudentView, peerName]);

  return (
    <ChatMessageList style={{ width: '100%', maxWidth: '100%', height: 'auto', overflow: 'visible' }}>
      {groups.map((grp) => {
        const lastMsg = grp.items[grp.items.length - 1];
        const isoTime = toIsoTimestamp(lastMsg?.timestamp);
        const bubbleStyle = grp.isSelf ? SENDER_BUBBLE_STYLE : RECEIVER_BUBBLE_STYLE;

        return (
          <ChatMessage
            key={grp.id}
            sender={grp.isSelf ? 'user' : 'assistant'}
            avatar={!grp.isSelf ? <Avatar name={grp.senderLabel} size="md" /> : undefined}
          >
            {grp.items.map((item, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === grp.items.length - 1;
              const groupPos =
                grp.items.length === 1
                  ? undefined
                  : isFirst
                    ? 'first'
                    : isLast
                      ? 'last'
                      : 'middle';

              return (
                <ChatMessageBubble
                  key={item.id}
                  group={groupPos}
                  style={bubbleStyle}
                  name={
                    !grp.isSelf && isFirst ? (
                      <Text type="supporting" weight="semibold" color="secondary">
                        {grp.senderLabel}
                      </Text>
                    ) : undefined
                  }
                  metadata={
                    isLast ? (
                      <ChatMessageMetadata
                        timestamp={<Timestamp value={isoTime} format="time" />}
                        status={grp.isSelf ? 'delivered' : undefined}
                      />
                    ) : undefined
                  }
                >
                  <span style={{ whiteSpace: 'pre-wrap' }}>{item.body}</span>
                </ChatMessageBubble>
              );
            })}
          </ChatMessage>
        );
      })}
    </ChatMessageList>
  );
}
