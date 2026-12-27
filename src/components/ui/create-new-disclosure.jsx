'use client';

import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Folder,
  NotebookPen,
  Plus,
  SquareCheck,
  X
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const DEFAULT_ITEMS = [
  { id: 'project', icon: <Folder size={22} strokeWidth={1.6} />, label: 'Project' },
  { id: 'task', icon: <SquareCheck size={22} strokeWidth={1.6} />, label: 'Task' },
  { id: 'note', icon: <NotebookPen size={22} strokeWidth={1.6} />, label: 'Note' },
  { id: 'calendar', icon: <Calendar size={22} strokeWidth={1.6} />, label: 'Calendar' }
];

export function CreateNewDisclosure({ items, initialOpen = false, onSelect, onDropWidget }) {
  const [open, setOpen] = useState(initialOpen);
  const [dragState, setDragState] = useState(null);
  const cardRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const disclosureItems = items || DEFAULT_ITEMS;

  const isOverCanvas = useCallback((clientX, clientY) => {
    const cardRect = cardRef.current?.getBoundingClientRect();
    if (
      cardRect &&
      clientX >= cardRect.left &&
      clientX <= cardRect.right &&
      clientY >= cardRect.top &&
      clientY <= cardRect.bottom
    ) {
      return false;
    }
    const stage =
      document.querySelector('#hubPanelProductivity .wm-widget-zone') ||
      document.getElementById('hubPanelProductivity') ||
      document.querySelector('.wm-canvas-stage');
    if (!stage) return true;
    const rect = stage.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  }, []);

  const handleItemPointerDown = useCallback(
    (item, e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      dragRef.current = {
        item,
        startX,
        startY,
        dragging: false
      };

      const onMove = (ev) => {
        const st = dragRef.current;
        if (!st) return;
        const dist = Math.hypot(ev.clientX - st.startX, ev.clientY - st.startY);
        if (!st.dragging && dist > 6) {
          st.dragging = true;
          suppressClickRef.current = true;
        }
        if (st.dragging) {
          setDragState({
            item: st.item,
            x: ev.clientX,
            y: ev.clientY,
            overCanvas: isOverCanvas(ev.clientX, ev.clientY)
          });
        }
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
      };

      const onUp = (ev) => {
        cleanup();
        const st = dragRef.current;
        dragRef.current = null;
        if (!st) return;

        if (st.dragging) {
          const over = isOverCanvas(ev.clientX, ev.clientY);
          setDragState(null);

          if (over && onDropWidget) {
            onDropWidget(st.item, { clientX: ev.clientX, clientY: ev.clientY });
            setOpen(false);
          }

          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 120);
        } else if (onSelect) {
          onSelect(st.item);
        }
      };

      const onCancel = () => {
        cleanup();
        dragRef.current = null;
        setDragState(null);
        suppressClickRef.current = false;
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    },
    [isOverCanvas, onDropWidget, onSelect]
  );

  return (
    <>
      <AnimatePresence mode="popLayout" initial={false}>
        {!open ? (
          <motion.button
            key="collapsed"
            type="button"
            layoutId="shared-container"
            onClick={() => setOpen(true)}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            style={{ borderRadius: 32 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="wm-cnd-trigger"
          >
            <motion.div layoutId="label" className="wm-cnd-trigger-label">
              <Plus size={20} strokeWidth={1.8} />
              <span>Create New</span>
            </motion.div>
          </motion.button>
        ) : (
          <motion.div
            ref={cardRef}
            key="expanded"
            layoutId="shared-container"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            style={{ borderRadius: 22 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="wm-cnd-card"
          >
            <div className="wm-cnd-header">
              <motion.p layoutId="label" className="wm-cnd-title">
                Create New
              </motion.p>
              <motion.button
                type="button"
                onClick={() => setOpen(false)}
                whileTap={{ scale: 0.96 }}
                className="wm-cnd-close"
                aria-label="Close Create New"
              >
                <X size={14} strokeWidth={2.5} />
              </motion.button>
            </div>

            <div className="wm-cnd-grid wm-cnd-grid--4">
              {disclosureItems.map((item, index) => (
                <button
                  key={item.id || index}
                  type="button"
                  onPointerDown={(e) => handleItemPointerDown(item, e)}
                  onClick={(e) => {
                    e.preventDefault();
                  }}
                  title={`Drag ${item.label} onto canvas or click to open`}
                  className="wm-cnd-grid-item cursor-grab active:cursor-grabbing"
                  style={{ touchAction: 'none', userSelect: 'none' }}
                >
                  <div className="wm-cnd-grid-icon">{item.icon}</div>
                  <span className="wm-cnd-grid-label">{item.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {dragState &&
        createPortal(
          <div
            className={`dan-drag-ghost ${dragState.overCanvas ? 'is-ready' : ''}`}
            style={{
              transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0)`
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center' }}>{dragState.item.icon}</span>
            <span>{dragState.item.label}</span>
            <small>{dragState.overCanvas ? 'Release to place' : 'Drag onto canvas'}</small>
          </div>,
          document.body
        )}
    </>
  );
}

export default CreateNewDisclosure;
