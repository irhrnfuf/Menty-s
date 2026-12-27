'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import {
  Calendar,
  FolderKanban,
  GripHorizontal,
  LayoutGrid,
  ListChecks,
  Music2,
  NotebookPen,
  Plus,
  SquareCheck,
  X
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import { useWidgetEditMode } from '../../hooks/useWidgetEditMode.js';

function StaticEyeTrackerIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="6.5" y="7.5" width="4" height="9" rx="2" fill="currentColor" />
      <rect x="13.5" y="7.5" width="4" height="9" rx="2" fill="currentColor" />
    </svg>
  );
}

const GALLERY_ITEMS = [
  {
    type: 'copilot',
    title: 'Menty Co-Pilot',
    subtitle: 'AI study & attendance assistant',
    size: 'md',
    accent: '#f1f0ed',
    icon: StaticEyeTrackerIcon
  },
  {
    type: 'priorities',
    title: 'Upcoming Priorities',
    subtitle: 'Open tasks, progress ring & quick add',
    size: 'md',
    accent: '#d8ad60',
    icon: ListChecks
  },
  {
    type: 'project',
    title: 'Projects',
    subtitle: '2×1 progress & milestone dots',
    size: 'md',
    accent: '#d97962',
    icon: FolderKanban
  },
  {
    type: 'task',
    title: 'Subject Tasks',
    subtitle: '2×1 remaining count & checks',
    size: 'md',
    accent: '#c8b078',
    icon: SquareCheck
  },
  {
    type: 'note',
    title: 'Notes',
    subtitle: '2×1 latest note preview',
    size: 'md',
    accent: '#d8ad60',
    icon: NotebookPen
  },
  {
    type: 'calendar',
    title: 'Calendar',
    subtitle: '2×1 date & upcoming events',
    size: 'md',
    accent: '#f1f0ed',
    icon: Calendar
  },
  {
    type: 'music',
    title: 'Apple Music',
    subtitle: 'Focus playlist iframe player',
    size: 'md',
    accent: '#d97962',
    icon: Music2
  }
];

export function WidgetGalleryDrawer({ open, onClose }) {
  const location = useLocation();
  const target = location.pathname.includes('/productivity') ? 'productivity' : 'workspace';
  const { addWidget, workspaceWidgets, productivityWidgets } = useStudentProductivity();
  const activeList = target === 'workspace' ? workspaceWidgets : productivityWidgets;
  const [isDraggingItem, setIsDraggingItem] = useState(false);

  useEffect(() => {
    if (!open) {
      setIsDraggingItem(false);
      return undefined;
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const onDropped = () => {
      setIsDraggingItem(false);
      onClose?.();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('menty:widget-dropped', onDropped);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('menty:widget-dropped', onDropped);
    };
  }, [open, onClose]);

  const handleDragStart = (e, item) => {
    e.dataTransfer.setData('application/menty-widget', item.type);
    e.dataTransfer.setData('text/plain', item.type);
    e.dataTransfer.effectAllowed = 'copy';
    window.dispatchEvent(new CustomEvent('menty:widget-drag-start', { detail: { type: item.type } }));
    // Defer disabling scrim pointer-events by one frame so the browser captures the drag ghost first
    requestAnimationFrame(() => setIsDraggingItem(true));
  };

  const handleDragEnd = () => {
    setIsDraggingItem(false);
    window.dispatchEvent(new CustomEvent('menty:widget-drag-end'));
  };

  const handleAdd = (item) => {
    addWidget(target, item.type, item.size);
    onClose?.();
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={`wg-layer ${isDraggingItem ? 'is-dragging-out' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Widgets gallery"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="wg-scrim"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%', opacity: 0.85 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0.85 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="wg-drawer"
          >
            <div className="wg-head">
              <div>
                <h2>Widgets</h2>
                <p>Drag onto Student or click + Add</p>
              </div>
              <button
                type="button"
                className="wg-close"
                onClick={onClose}
                aria-label="Close Widgets gallery"
              >
                <X size={16} />
              </button>
            </div>

            <div className="wg-list">
              {GALLERY_ITEMS.map((item) => {
                const Icon = item.icon;
                const alreadyAdded = activeList.some((w) => w.type === item.type);
                return (
                  <div
                    key={item.type}
                    draggable={!alreadyAdded}
                    onDragStart={(e) => handleDragStart(e, item)}
                    onDragEnd={handleDragEnd}
                    className={`wg-card ${alreadyAdded ? 'is-added' : ''}`}
                  >
                    <div className="wg-card-top">
                      <div className="wg-card-meta">
                        <span
                          className={`wg-card-icon ${item.type === 'copilot' ? 'wg-card-icon--copilot' : ''}`}
                          style={item.type === 'copilot' ? undefined : { background: item.accent }}
                        >
                          <Icon size={item.type === 'copilot' ? 18 : 15} strokeWidth={2.2} />
                        </span>
                        <div>
                          <strong>{item.title}</strong>
                          <span>{item.subtitle}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="wg-add-btn"
                        disabled={alreadyAdded}
                        onClick={() => handleAdd(item)}
                      >
                        {alreadyAdded ? (
                          'Added'
                        ) : (
                          <>
                            <Plus size={12} /> Add
                          </>
                        )}
                      </button>
                    </div>

                    {!alreadyAdded && (
                      <div className="wg-drag-hint">
                        <GripHorizontal size={12} />
                        <span>Drag into Student workspace</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/**
 * Floating iOS-style "Widgets" trigger pill on /student
 */
export function StudentWidgetsLauncher() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const { isEditing, setEditing } = useWidgetEditMode();

  const isStudentOverview =
    location.pathname === '/student' || location.pathname === '/student/';

  if (!isStudentOverview) return null;

  return (
    <>
      {createPortal(
        <div className="wg-launcher-dock">
          <AnimatePresence>
            {isEditing && (
              <motion.button
                key="reset-pill"
                type="button"
                className="wg-launcher-pill"
                onClick={() => window.dispatchEvent(new CustomEvent('menty:reset-overview-layout'))}
                initial={{ opacity: 0, scale: 0.9, x: 8 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: 8 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                title="Reset widget positions"
              >
                <span>Reset</span>
              </motion.button>
            )}
            {isEditing && (
              <motion.button
                key="done-pill"
                type="button"
                className="wg-launcher-pill is-editing-active"
                onClick={() => setEditing(false)}
                initial={{ opacity: 0, scale: 0.9, x: 8 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9, x: 8 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <span>Done</span>
              </motion.button>
            )}
          </AnimatePresence>
          <button
            type="button"
            className="wg-launcher-pill"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
          >
            <LayoutGrid size={15} strokeWidth={2} />
            <span>Widgets</span>
          </button>
        </div>,
        document.body
      )}
      <WidgetGalleryDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export default WidgetGalleryDrawer;
