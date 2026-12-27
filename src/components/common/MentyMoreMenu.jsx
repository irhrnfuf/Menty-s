'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreMenu } from '@astryxdesign/core/MoreMenu';

export default function MentyMoreMenu() {
  const [hostEl, setHostEl] = useState(null);
  const hostRef = useRef(null);

  useEffect(() => {
    const syncHost = () => {
      const el = document.getElementById('mentyMoreMenuMount');
      if (el && el !== hostRef.current) {
        hostRef.current = el;
        setHostEl(el);
      } else if (hostRef.current && !hostRef.current.isConnected) {
        hostRef.current = el || null;
        setHostEl(el || null);
      }
    };
    syncHost();
    const id = setInterval(syncHost, 500);
    return () => clearInterval(id);
  }, []);

  if (!hostEl) return null;

  return createPortal(
    <MoreMenu
      label="More options"
      alignment="end"
      size="sm"
      className="menty-more-menu"
      style={{
        '--color-background-popover': 'var(--modal-background)',
        '--color-border': 'var(--border-primary)',
        '--color-overlay-hover': 'var(--background-selected)',
        '--color-overlay-pressed': 'var(--background-selected)',
        '--color-text-primary': 'var(--text-primary)',
        '--color-text-secondary': 'var(--text-secondary)',
        '--font-family-body': 'var(--font-sans)',
        '--radius-element': 'var(--radius-control)',
        '--radius-container': 'var(--radius-panel)'
      }}
      items={[
        {
          label: 'AI Tools & Quick Actions',
          onClick: () => {
            const toolsModal = document.getElementById('mentyToolsModal');
            if (toolsModal) toolsModal.hidden = false;
          }
        },
        {
          label: 'Clear Conversation',
          onClick: () => {
            document.getElementById('clearMentyChatBtn')?.click();
          }
        },
        {
          label: 'Close Menty AI',
          onClick: () => {
            document.getElementById('closeAssistant')?.click();
          }
        }
      ]}
    />,
    hostEl
  );
}
