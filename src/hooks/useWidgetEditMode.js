import { useCallback, useEffect, useState } from 'react';

const EDIT_EVENT = 'menty:widget-edit-mode';

export const HOLD_TO_EDIT_MS = 420;
export const HOLD_PRIME_MS = 120;
export const HOLD_MOVE_TOLERANCE_PX = 6;
export const DOUBLE_TAP_MS = 320;

const INTERACTIVE_SELECTOR = [
  'button',
  'input',
  'textarea',
  'select',
  'a',
  'label',
  '[contenteditable="true"]',
  '[role="button"]',
  '.aw-resize-arc',
  '.hw-resize-arc',
  '.aw-remove-badge'
].join(', ');

export function isInteractiveWidgetTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest(INTERACTIVE_SELECTOR));
}

const OUTSIDE_EXEMPT_SELECTOR = [
  '.aw-tile',
  '.hw-card',
  '.mmw-card',
  '.aw-resize-arc',
  '.hw-resize-arc',
  '.aw-remove-badge',
  '.wg-launcher-dock',
  '.aw-canvas-top-tools',
  '[role="dialog"]'
].join(', ');

export function setGlobalWidgetEditMode(nextVal) {
  const resolved = Boolean(nextVal);
  if (typeof window !== 'undefined') {
    window.__mentyWidgetEditMode = resolved;
    window.dispatchEvent(new CustomEvent(EDIT_EVENT, { detail: resolved }));
  }
  return resolved;
}

export function toggleGlobalWidgetEditMode() {
  const cur = typeof window === 'undefined' ? false : Boolean(window.__mentyWidgetEditMode);
  return setGlobalWidgetEditMode(!cur);
}

/**
 * Attaches double-tap and long-press hold (~420ms) gestures to a widget DOM element.
 * Ignores interactions starting inside child controls (buttons, inputs, links, resize arcs).
 * Returns a cleanup function.
 */
export function attachWidgetEditGestures(
  el,
  { onToggle, onHoldTriggered, shouldIgnore } = {}
) {
  if (!el) return () => {};

  let holdTimer = null;
  let primeTimer = null;
  let startX = 0;
  let startY = 0;
  let pointerId = null;
  let lastTouchTapAt = 0;
  let lastTouchTapX = 0;
  let lastTouchTapY = 0;

  const clearTimers = () => {
    if (primeTimer) {
      clearTimeout(primeTimer);
      primeTimer = null;
    }
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    el.classList.remove('is-hold-priming');
    pointerId = null;
  };

  const fireToggle = (reason) => {
    try {
      navigator.vibrate?.(12);
    } catch {
      // Ignore haptics unsupported
    }
    if (reason === 'hold') {
      onHoldTriggered?.();
    }
    if (typeof onToggle === 'function') {
      onToggle(reason);
    } else {
      toggleGlobalWidgetEditMode();
    }
  };

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (isInteractiveWidgetTarget(e.target)) return;
    if (shouldIgnore?.(e)) return;

    clearTimers();
    startX = e.clientX;
    startY = e.clientY;
    pointerId = e.pointerId;

    primeTimer = setTimeout(() => {
      el.classList.add('is-hold-priming');
    }, HOLD_PRIME_MS);

    holdTimer = setTimeout(() => {
      const heldId = pointerId;
      clearTimers();
      el.dataset.hwJustToggled = String(Date.now());
      fireToggle('hold', heldId);
    }, HOLD_TO_EDIT_MS);
  };

  const onPointerMove = (e) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
    if (dist > HOLD_MOVE_TOLERANCE_PX) {
      clearTimers();
    }
  };

  const onPointerUp = (e) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    const wasTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const moved = Math.hypot(e.clientX - startX, e.clientY - startY);
    clearTimers();

    if (wasTouch && moved <= HOLD_MOVE_TOLERANCE_PX && !isInteractiveWidgetTarget(e.target)) {
      const now = Date.now();
      const dt = now - lastTouchTapAt;
      const tapDist = Math.hypot(e.clientX - lastTouchTapX, e.clientY - lastTouchTapY);
      if (dt > 0 && dt < DOUBLE_TAP_MS && tapDist < 28) {
        lastTouchTapAt = 0;
        el.dataset.hwJustToggled = String(now);
        fireToggle('double-tap');
      } else {
        lastTouchTapAt = now;
        lastTouchTapX = e.clientX;
        lastTouchTapY = e.clientY;
      }
    }
  };

  const onPointerCancel = () => {
    clearTimers();
  };

  const onDblClick = (e) => {
    if (isInteractiveWidgetTarget(e.target)) return;
    if (shouldIgnore?.(e)) return;
    const lastAt = Number(el.dataset.hwJustToggled || 0);
    if (Date.now() - lastAt < 380) return;
    e.preventDefault();
    window.getSelection?.()?.removeAllRanges?.();
    el.dataset.hwJustToggled = String(Date.now());
    fireToggle('double-tap');
  };

  const onDragStart = () => {
    clearTimers();
  };

  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('pointermove', onPointerMove);
  el.addEventListener('pointerup', onPointerUp);
  el.addEventListener('pointercancel', onPointerCancel);
  el.addEventListener('pointerleave', onPointerCancel);
  el.addEventListener('dblclick', onDblClick);
  el.addEventListener('dragstart', onDragStart);

  return () => {
    clearTimers();
    el.removeEventListener('pointerdown', onPointerDown);
    el.removeEventListener('pointermove', onPointerMove);
    el.removeEventListener('pointerup', onPointerUp);
    el.removeEventListener('pointercancel', onPointerCancel);
    el.removeEventListener('pointerleave', onPointerCancel);
    el.removeEventListener('dblclick', onDblClick);
    el.removeEventListener('dragstart', onDragStart);
  };
}

export function useWidgetEditMode() {
  const [isEditing, setIsEditingState] = useState(() =>
    typeof window === 'undefined' ? false : Boolean(window.__mentyWidgetEditMode)
  );

  useEffect(() => {
    const onChange = (e) => {
      setIsEditingState(Boolean(e?.detail));
    };
    window.addEventListener(EDIT_EVENT, onChange);
    return () => window.removeEventListener(EDIT_EVENT, onChange);
  }, []);

  // Effortless exit: Escape key or clicking/tapping empty canvas outside widgets
  useEffect(() => {
    if (!isEditing) return;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setGlobalWidgetEditMode(false);
      }
    };

    const onOutsidePointerDown = (e) => {
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest(OUTSIDE_EXEMPT_SELECTOR)) return;
      setGlobalWidgetEditMode(false);
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onOutsidePointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onOutsidePointerDown);
    };
  }, [isEditing]);

  const setEditing = useCallback((nextVal) => {
    const resolved = setGlobalWidgetEditMode(nextVal);
    setIsEditingState(resolved);
  }, []);

  const toggleEditing = useCallback(() => {
    const resolved = toggleGlobalWidgetEditMode();
    setIsEditingState(resolved);
  }, []);

  return { isEditing, setEditing, toggleEditing };
}

export default useWidgetEditMode;
