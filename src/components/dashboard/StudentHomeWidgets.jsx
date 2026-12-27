'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AttendanceRingsWidget,
  StudentWidgetsLauncher,
  TodayClassesWidget,
  UpcomingPrioritiesWidget
} from '../widgets/index.js';
import { flipAnimateFromRect, rubberBand } from '../widgets/resizePhysics.js';
import {
  attachWidgetEditGestures,
  useWidgetEditMode
} from '../../hooks/useWidgetEditMode.js';
import '../widgets/widgets.css';
import StudentOverviewBriefing from './StudentOverviewBriefing.jsx';
import StudentMentorView from './StudentMentorView.jsx';

const STORAGE_KEY = 'menty_home_widgets_v1';
const DEFAULT_ORDER = ['alert', 'priorities', 'courses', 'focus', 'schedule'];
const DEFAULT_SIZES = {
  alert: 'lg',
  priorities: 'md',
  courses: 'md',
  focus: 'md',
  schedule: 'md'
};

function loadLayout() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { order: [...DEFAULT_ORDER], sizes: { ...DEFAULT_SIZES }, offsets: {}, dims: {}, zMap: {} };
    const parsed = JSON.parse(raw);
    const savedOrder = Array.isArray(parsed.order)
      ? parsed.order.filter((id) => typeof id === 'string' && id.length > 0)
      : [];
    const order = [...new Set([...savedOrder, ...DEFAULT_ORDER])];
    const sizes = { ...DEFAULT_SIZES, ...(parsed.sizes || {}) };
    const offsets = parsed.offsets && typeof parsed.offsets === 'object' ? { ...parsed.offsets } : {};
    const dims = parsed.dims && typeof parsed.dims === 'object' ? { ...parsed.dims } : {};
    const zMap = parsed.zMap && typeof parsed.zMap === 'object' ? { ...parsed.zMap } : {};
    return { order, sizes, offsets, dims, zMap };
  } catch {
    return { order: [...DEFAULT_ORDER], sizes: { ...DEFAULT_SIZES }, offsets: {}, dims: {}, zMap: {} };
  }
}

function saveLayout(layout) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // Ignore storage quota errors
  }
}

function extractAttendancePct(panel) {
  const descEl = panel.querySelector('#studentAlertDesc');
  const txt = descEl?.textContent || '';
  const match = txt.match(/(\d{1,3})\s*%/);
  return match ? Math.max(0, Math.min(100, Number(match[1]))) : 62;
}

function ensureHostMount(cardEl, mountClass) {
  if (!cardEl) return null;
  let host = cardEl.querySelector(`.${mountClass}`);
  if (!host) {
    host = document.createElement('div');
    host.className = `mw-host-mount ${mountClass}`;
    cardEl.prepend(host);
  }
  return host;
}

export default function StudentHomeWidgets() {
  const navigate = useNavigate();
  const { isEditing } = useWidgetEditMode();
  const layoutRef = useRef(null);
  const dragIdRef = useRef(null);
  const [mounts, setMounts] = useState({
    priorities: null,
    courses: null,
    schedule: null
  });

  useEffect(() => {
    const attachedPanels = new WeakSet();
    const attachedCards = new WeakSet();
    let observer = null;
    const cleanupFns = [];

    const syncCards = () => {
      const panel = document.getElementById('hubPanelHome');
      if (!panel) return;

      const map = {
        alert: panel.querySelector('#studentAlertBanner'),
        priorities: panel.querySelector('#studentHomePriorityList')?.closest('.hub-section-card'),
        courses: panel.querySelector('#studentHomeCourseMiniList')?.closest('.hub-section-card'),
        focus: panel.querySelector('#forestFocusMount')?.closest('.hub-widget-card'),
        schedule: panel.querySelector('#studentScheduleList')?.closest('.hub-widget-card')
      };

      // Include attached dynamic widgets directly in the unified Student Overview grid
      const dynamicIds = new Set();
      panel.querySelectorAll('[data-hw-dynamic-id]').forEach((node) => {
        const dynId = node.dataset.hwDynamicId;
        if (dynId) {
          map[dynId] = node;
          dynamicIds.add(dynId);
        }
      });

      // Ensure dedicated empty leaf portal mounts for the 3 replaced interactive widget cards
      const pHost = ensureHostMount(map.priorities, 'mw-mount-priorities');
      const cHost = ensureHostMount(map.courses, 'mw-mount-courses');
      const sHost = ensureHostMount(map.schedule, 'mw-mount-schedule');

      setMounts((prev) => {
        if (
          prev.priorities === pHost &&
          prev.courses === cHost &&
          prev.schedule === sHost
        ) {
          return prev;
        }
        return { priorities: pHost, courses: cHost, schedule: sHost };
      });

      if (!attachedPanels.has(panel)) {
        attachedPanels.add(panel);
        layoutRef.current = loadLayout();
        panel.classList.add('hw-panel-active');
      }

      // Mark old static interiors so CSS cleanly hides them while preserving IDs for app.js
      if (map.priorities) map.priorities.dataset.mwReplaced = 'true';
      if (map.courses) map.courses.dataset.mwReplaced = 'true';
      if (map.schedule) map.schedule.dataset.mwReplaced = 'true';

      const applyLayout = () => {
        const current = layoutRef.current;
        if (!current) return;
        // Append any newly attached dynamic widgets not yet tracked in order
        let orderChanged = false;
        dynamicIds.forEach((dynId) => {
          if (!current.order.includes(dynId)) {
            current.order.push(dynId);
            orderChanged = true;
          }
        });
        if (orderChanged) saveLayout(current);

        current.order.forEach((id, idx) => {
          const el = map[id];
          if (!el) return;
          el.style.order = String(idx + 1);

          // Apply persisted free-position offset (Clock-style translate3d)
          const off = current.offsets?.[id];
          if (off && (off.x || off.y)) {
            el.style.transform = `translate3d(${Math.round(off.x)}px, ${Math.round(off.y)}px, 0)`;
          } else if (!el.classList.contains('is-hw-pointer-dragging') && !el.classList.contains('is-arc-resizing')) {
            el.style.transform = '';
          }
          const z = current.zMap?.[id];
          if (typeof z === 'number' && z > 0) {
            el.style.zIndex = String(z);
          } else {
            el.style.zIndex = '';
          }

          if (dynamicIds.has(id)) return;
          const sz = current.sizes[id] || 'md';
          el.dataset.hwSize = sz;
          el.classList.remove('hw-size-sm', 'hw-size-md', 'hw-size-lg');
          el.classList.add(`hw-size-${sz}`);

          // Apply persisted free-form pixel dimensions (stays at exact user-chosen size)
          const dim = current.dims?.[id];
          if (dim && Number.isFinite(dim.w) && Number.isFinite(dim.h)) {
            const panelW = panel.getBoundingClientRect().width || 1000;
            el.style.width = `${Math.round(dim.w)}px`;
            el.style.height = `${Math.round(dim.h)}px`;
            el.style.maxWidth = 'none';
            el.style.justifySelf = 'start';
            el.style.alignSelf = 'start';
            el.style.gridColumn = dim.w > panelW * 0.56 ? '1 / -1' : '';
            el.classList.add('is-free-sized');
          } else if (!el.classList.contains('is-arc-resizing')) {
            el.style.width = '';
            el.style.height = '';
            el.style.maxWidth = '';
            el.style.justifySelf = '';
            el.style.alignSelf = '';
            el.style.gridColumn = '';
            el.classList.remove('is-free-sized');
          }
          const sizeTag = el.querySelector('.hw-size-tag');
          if (sizeTag) sizeTag.textContent = sz.toUpperCase();
          const minBtn = el.querySelector('[data-hw-action="shrink"]');
          const maxBtn = el.querySelector('[data-hw-action="grow"]');
          if (minBtn) minBtn.disabled = sz === 'sm';
          if (maxBtn) maxBtn.disabled = sz === 'lg';
        });
      };

      // Add live hero metric to #studentAlertBanner
      const alertEl = map.alert;
      if (alertEl && !alertEl.querySelector('.hw-alert-hero')) {
        const hero = document.createElement('div');
        hero.className = 'hw-alert-hero';
        const syncHero = () => {
          const pct = extractAttendancePct(panel);
          hero.innerHTML = `
            <span class="hw-alert-hero-label">OVERALL STANDING</span>
            <strong class="hw-alert-hero-pct">${pct}%</strong>
            <div class="hw-alert-bar-track" aria-hidden="true">
              <div class="hw-alert-bar-fill" style="width:${pct}%"></div>
              <span class="hw-alert-threshold" style="left:65%" title="65% statutory threshold"></span>
            </div>
            <span class="hw-alert-hero-sub">Min 65% for exams</span>
          `;
        };
        syncHero();
        alertEl.prepend(hero);
        const descEl = panel.querySelector('#studentAlertDesc');
        if (descEl) {
          observer = new MutationObserver(syncHero);
          observer.observe(descEl, { childList: true, characterData: true, subtree: true });
        }
      }

      // Attach draggable + corner resize arc to each card (per-card guard so late mounts get wired)
      Object.entries(map).forEach(([id, el]) => {
        if (!el) return;
        const isDynamic = dynamicIds.has(id);
        el.classList.add('hw-card');
        el.dataset.hwId = id;
        el.removeAttribute('draggable');

        let arc = null;
        if (!isDynamic) {
          arc = el.querySelector('.aw-resize-arc');
          if (!arc) {
            arc = document.createElement('button');
            arc.type = 'button';
            arc.className = 'aw-resize-arc hw-resize-arc';
            arc.setAttribute('aria-label', 'Drag corner to resize card');
            arc.title = 'Drag to resize';
            arc.innerHTML = `<svg viewBox="0 0 46 46" width="42" height="42" aria-hidden="true"><path d="M 38 14 A 24 24 0 0 1 14 38" fill="none" stroke="currentColor" stroke-width="10.5" stroke-linecap="round"/><path d="M 36.5 16 A 22 22 0 0 1 16 36.5" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2" stroke-linecap="round"/></svg>`;
            el.appendChild(arc);
          }

          // Remove legacy .hw-chrome bar if present
          const oldChrome = el.querySelector('.hw-chrome');
          if (oldChrome) oldChrome.remove();
        }

        if (attachedCards.has(el)) return;
        attachedCards.add(el);

        if (arc) {
        let arcDrag = null;
        const setArcStroke = (dragging) => {
          const basePath = arc.querySelector('path');
          if (basePath) basePath.setAttribute('stroke-width', dragging ? '12.5' : '10.5');
        };
        const onArcDown = (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.stopPropagation();
          const rect = el.getBoundingClientRect();
          const panelRect = panel.getBoundingClientRect();
          const maxW = Math.max(420, Math.round(panelRect.width - 16));
          arcDrag = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startW: rect.width,
            startH: rect.height,
            nextW: rect.width,
            nextH: rect.height,
            maxW
          };
          arc.setPointerCapture?.(e.pointerId);
          arc.classList.add('is-active-drag');
          setArcStroke(true);
          el.classList.add('is-arc-resizing', 'is-free-sized');
          el.style.width = `${Math.round(rect.width)}px`;
          el.style.height = `${Math.round(rect.height)}px`;
          el.style.maxWidth = 'none';
          el.style.justifySelf = 'start';
          el.style.alignSelf = 'start';
        };
        const onArcMove = (e) => {
          if (!arcDrag) return;
          e.stopPropagation();
          const dx = e.clientX - arcDrag.startX;
          const dy = e.clientY - arcDrag.startY;
          const maxFreeW = Math.max(arcDrag.maxW, window.innerWidth - 96);
          const nextW = Math.round(Math.max(200, Math.min(maxFreeW, arcDrag.startW + dx)));
          const nextH = Math.round(Math.max(140, Math.min(1080, arcDrag.startH + dy)));
          arcDrag.nextW = nextW;
          arcDrag.nextH = nextH;
          el.style.width = `${nextW}px`;
          el.style.height = `${nextH}px`;
          el.style.maxWidth = 'none';
          const pull = Math.max(-0.06, Math.min(0.14, (dx + dy) * 0.0005));
          arc.style.setProperty('--arc-pull', String(pull.toFixed(3)));
        };
        const onArcUp = (e) => {
          if (!arcDrag) return;
          e.stopPropagation();
          const finalW = arcDrag.nextW;
          const finalH = arcDrag.nextH;
          const maxW = arcDrag.maxW;
          arcDrag = null;
          arc.classList.remove('is-active-drag');
          arc.style.removeProperty('--arc-pull');
          setArcStroke(false);
          el.classList.remove('is-arc-resizing');
          el.style.gridColumn = finalW > maxW * 0.62 ? '1 / -1' : '';

          if (layoutRef.current) {
            if (!layoutRef.current.dims) layoutRef.current.dims = {};
            layoutRef.current.dims[id] = { w: finalW, h: finalH };
            saveLayout(layoutRef.current);
          }

          try {
            arc.releasePointerCapture?.(e.pointerId);
          } catch {
            // Ignore release errors
          }
        };
        const onArcClick = (e) => {
          e.preventDefault();
          e.stopPropagation();
        };
        const onArcKeyDown = (e) => {
          const step = e.shiftKey ? 48 : 24;
          const rect = el.getBoundingClientRect();
          const panelRect = panel.getBoundingClientRect();
          const maxW = Math.max(420, Math.round(panelRect.width - 16));
          let nextW = Math.round(rect.width);
          let nextH = Math.round(rect.height);

          if (e.key === '0' || e.key === 'Backspace') {
            e.preventDefault();
            e.stopPropagation();
            el.classList.remove('is-free-sized');
            el.style.width = '';
            el.style.height = '';
            el.style.maxWidth = '';
            el.style.gridColumn = '';
            if (layoutRef.current?.dims) {
              delete layoutRef.current.dims[id];
              saveLayout(layoutRef.current);
            }
            return;
          }

          if (e.key === 'ArrowRight') nextW = Math.min(maxW, nextW + step);
          else if (e.key === 'ArrowLeft') nextW = Math.max(240, nextW - step);
          else if (e.key === 'ArrowDown') nextH = Math.min(760, nextH + step);
          else if (e.key === 'ArrowUp') nextH = Math.max(180, nextH - step);
          else return;

          e.preventDefault();
          e.stopPropagation();
          el.classList.add('is-free-sized');
          el.style.width = `${nextW}px`;
          el.style.height = `${nextH}px`;
          el.style.maxWidth = '100%';
          el.style.justifySelf = 'start';
          el.style.alignSelf = 'start';
          el.style.gridColumn = nextW > maxW * 0.56 ? '1 / -1' : '';
          if (layoutRef.current) {
            if (!layoutRef.current.dims) layoutRef.current.dims = {};
            layoutRef.current.dims[id] = { w: nextW, h: nextH };
            saveLayout(layoutRef.current);
          }
        };
        arc.setAttribute('aria-label', 'Resize card. Drag corner or use arrow keys to resize, press 0 to reset.');
        arc.addEventListener('pointerdown', onArcDown);
        arc.addEventListener('pointermove', onArcMove);
        arc.addEventListener('pointerup', onArcUp);
        arc.addEventListener('pointercancel', onArcUp);
        arc.addEventListener('click', onArcClick);
        arc.addEventListener('keydown', onArcKeyDown);
        cleanupFns.push(() => {
          arc.removeEventListener('keydown', onArcKeyDown);
          arc.removeEventListener('pointerdown', onArcDown);
          arc.removeEventListener('pointermove', onArcMove);
          arc.removeEventListener('pointerup', onArcUp);
          arc.removeEventListener('pointercancel', onArcUp);
          arc.removeEventListener('click', onArcClick);
        });
        }

        // Free-positioning 1:1 pointer-capture drag (exact Clock-widget physics — stays wherever you drop it)
        let pDrag = null;
        let suppressNextClickUntil = 0;
        const DRAG_THRESHOLD_PX = 6;

        const onCardPointerDown = (e) => {
          if (e.button !== 0) return;
          if (e.target.closest('button, input, textarea, select, a, label, .aw-resize-arc, [contenteditable="true"]')) {
            return;
          }
          const savedOff = layoutRef.current?.offsets?.[id] || { x: 0, y: 0 };
          pDrag = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            originX: savedOff.x,
            originY: savedOff.y,
            liveX: savedOff.x,
            liveY: savedOff.y,
            active: false
          };
        };

        const onCardPointerMove = (e) => {
          if (!pDrag || pDrag.pointerId !== e.pointerId) return;
          const dx = e.clientX - pDrag.startX;
          const dy = e.clientY - pDrag.startY;

          if (!pDrag.active) {
            if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
            pDrag.active = true;
            dragIdRef.current = id;
            e.preventDefault();
            window.getSelection?.()?.removeAllRanges?.();
            el.classList.add('is-hw-pointer-dragging');
            // Bring dragged card to front
            const zMap = layoutRef.current.zMap || (layoutRef.current.zMap = {});
            const maxZ = Math.max(10, ...Object.values(zMap).filter((v) => typeof v === 'number'));
            zMap[id] = maxZ + 1;
            el.style.zIndex = String(maxZ + 1);
            try {
              el.setPointerCapture(e.pointerId);
            } catch {
              // Ignore capture errors
            }
          }

          const nextX = pDrag.originX + dx;
          const nextY = pDrag.originY + dy;
          pDrag.liveX = nextX;
          pDrag.liveY = nextY;
          el.style.transform = `translate3d(${Math.round(nextX)}px, ${Math.round(nextY)}px, 0)`;
        };

        const finishCardDrag = (e) => {
          if (!pDrag || pDrag.pointerId !== e.pointerId) return;
          const wasActive = pDrag.active;
          const finalX = Math.round(pDrag.liveX);
          const finalY = Math.round(pDrag.liveY);
          pDrag = null;

          if (!wasActive) return;

          el.classList.remove('is-hw-pointer-dragging');
          dragIdRef.current = null;
          suppressNextClickUntil = Date.now() + 260;

          if (!layoutRef.current.offsets) layoutRef.current.offsets = {};
          layoutRef.current.offsets[id] = { x: finalX, y: finalY };
          el.style.transform = `translate3d(${finalX}px, ${finalY}px, 0)`;
          saveLayout(layoutRef.current);

          try {
            el.releasePointerCapture?.(e.pointerId);
          } catch {
            // Ignore release errors
          }
        };

        const onCardClickCapture = (e) => {
          if (Date.now() < suppressNextClickUntil) {
            e.preventDefault();
            e.stopPropagation();
          }
        };

        el.addEventListener('pointerdown', onCardPointerDown);
        el.addEventListener('pointermove', onCardPointerMove);
        el.addEventListener('pointerup', finishCardDrag);
        el.addEventListener('pointercancel', finishCardDrag);
        el.addEventListener('click', onCardClickCapture, true);
        const detachGestures = isDynamic ? () => {} : attachWidgetEditGestures(el);
        cleanupFns.push(() => {
          el.removeEventListener('pointerdown', onCardPointerDown);
          el.removeEventListener('pointermove', onCardPointerMove);
          el.removeEventListener('pointerup', finishCardDrag);
          el.removeEventListener('pointercancel', finishCardDrag);
          el.removeEventListener('click', onCardClickCapture, true);
          detachGestures();
        });
      });

      applyLayout();
    };

    const handleResetOverview = () => {
      if (!layoutRef.current) return;
      layoutRef.current.offsets = {};
      layoutRef.current.dims = {};
      layoutRef.current.zMap = {};
      saveLayout(layoutRef.current);
      syncCards();
    };
    window.addEventListener('menty:reset-overview-layout', handleResetOverview);

    syncCards();
    const timer = setInterval(syncCards, 450);

    return () => {
      window.removeEventListener('menty:reset-overview-layout', handleResetOverview);
      clearInterval(timer);
      observer?.disconnect();
      cleanupFns.forEach((fn) => fn());
    };
  }, []);

  useEffect(() => {
    const panel = document.getElementById('hubPanelHome');
    if (panel) panel.classList.toggle('is-widget-editing', isEditing);
  }, [isEditing]);

  return (
    <>
      {mounts.priorities &&
        createPortal(
          <UpcomingPrioritiesWidget onOpenPlanner={() => navigate('/student/productivity')} />,
          mounts.priorities
        )}

      {mounts.courses &&
        createPortal(
          <AttendanceRingsWidget />,
          mounts.courses
        )}

      {mounts.schedule &&
        createPortal(
          <TodayClassesWidget onOpenCalendar={() => navigate('/student/calendar')} />,
          mounts.schedule
        )}

      <StudentOverviewBriefing />
      <StudentMentorView />
      <StudentWidgetsLauncher />
    </>
  );
}
