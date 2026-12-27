/**
 * Global elastic (rubber-band) overscroll controller.
 * Applies damped translate3d resistance at top/bottom scroll boundaries
 * and springs back smoothly on release without affecting normal scrolling.
 */

const MAX_PULL_PX = 20;
const RESISTANCE_K = 110;
const RELEASE_DELAY_MS = 40;
const SPRING_DURATION_MS = 160;
const MAX_HOLD_MS = 90;
const WHEEL_IDLE_MS = 140;

export function initElasticOverscroll() {
  if (typeof window === 'undefined' || window.__mentyElasticOverscrollInit) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.__mentyElasticOverscrollInit = true;

  const stateMap = new WeakMap();
  let touchStartY = 0;
  let activeTouchTarget = null;

  function isScrollableY(el) {
    if (!el || el === document.documentElement || el === document.body) return false;
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (overflowY !== 'auto' && overflowY !== 'scroll' && overflowY !== 'overlay') return false;
    return el.scrollHeight > el.clientHeight + 2;
  }

  function findScrollContainer(startEl) {
    let node = startEl;
    while (node && node !== document.body && node !== document.documentElement) {
      if (isScrollableY(node)) return node;
      node = node.parentElement;
    }
    const root = document.scrollingElement || document.documentElement;
    if (root && root.scrollHeight > root.clientHeight + 2) {
      return document.querySelector('.app-shell > main') || document.querySelector('.content') || null;
    }
    return null;
  }

  function getScrollMetrics(el) {
    if (el.matches && el.matches('.app-shell > main, .content')) {
      const root = document.scrollingElement || document.documentElement;
      if (root && root.scrollHeight > root.clientHeight + 2) {
        return {
          scrollTop: root.scrollTop,
          clientHeight: root.clientHeight,
          scrollHeight: root.scrollHeight
        };
      }
    }
    return {
      scrollTop: el.scrollTop,
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight
    };
  }

  function getState(el) {
    let s = stateMap.get(el);
    if (!s) {
      s = { pull: 0, releaseTimer: null, cleanupTimer: null, startedAt: 0, locked: false, idleTimer: null };
      stateMap.set(el, s);
    }
    return s;
  }

  function snapBack(el) {
    const s = getState(el);
    clearTimeout(s.releaseTimer);
    clearTimeout(s.cleanupTimer);
    if (s.pull === 0) return;
    s.pull = 0;
    el.style.transition = `transform ${SPRING_DURATION_MS}ms cubic-bezier(0.23, 1, 0.32, 1)`;
    el.style.transform = 'translate3d(0, 0, 0)';
    s.cleanupTimer = setTimeout(() => {
      if (s.pull === 0) {
        el.style.transition = '';
        el.style.transform = '';
      }
    }, SPRING_DURATION_MS + 20);
  }

  function applyPull(el, deltaY) {
    const s = getState(el);
    clearTimeout(s.releaseTimer);
    clearTimeout(s.cleanupTimer);

    // Invert wheel/drag delta so pulling down at top produces positive Y offset
    s.pull += -deltaY * 0.45;
    const sign = s.pull >= 0 ? 1 : -1;
    const damped = sign * MAX_PULL_PX * (1 - Math.exp(-Math.abs(s.pull) / RESISTANCE_K));

    el.style.transition = 'none';
    el.style.transform = `translate3d(0, ${damped.toFixed(2)}px, 0)`;

    s.releaseTimer = setTimeout(() => snapBack(el), RELEASE_DELAY_MS);
  }

  function applyWheelPull(el, deltaY) {
    const s = getState(el);
    clearTimeout(s.idleTimer);
    s.idleTimer = setTimeout(() => {
      s.locked = false;
      s.startedAt = 0;
    }, WHEEL_IDLE_MS);

    if (s.locked) return;

    const now = performance.now();
    if (!s.startedAt) s.startedAt = now;
    if (now - s.startedAt > MAX_HOLD_MS) {
      s.locked = true;
      snapBack(el);
      return;
    }

    applyPull(el, deltaY);
  }

  function shouldIgnoreTarget(target) {
    if (!target || typeof target.closest !== 'function') return true;
    return Boolean(target.closest('input[type="range"], canvas, [data-dragging="true"]'));
  }

  window.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;
      if (shouldIgnoreTarget(e.target)) return;

      const el = findScrollContainer(e.target);
      if (!el) return;

      const { scrollTop, clientHeight, scrollHeight } = getScrollMetrics(el);
      const atTop = scrollTop <= 0 && e.deltaY < 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight - 1.5 && e.deltaY > 0;

      if (atTop || atBottom) {
        applyWheelPull(el, e.deltaY);
      } else {
        const s = stateMap.get(el);
        if (s && s.pull !== 0) snapBack(el);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1 || shouldIgnoreTarget(e.target)) return;
      touchStartY = e.touches[0].clientY;
      activeTouchTarget = findScrollContainer(e.target);
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    (e) => {
      if (!activeTouchTarget || e.touches.length !== 1) return;
      const currentY = e.touches[0].clientY;
      const deltaY = touchStartY - currentY;
      touchStartY = currentY;
      if (deltaY === 0) return;

      const { scrollTop, clientHeight, scrollHeight } = getScrollMetrics(activeTouchTarget);
      const atTop = scrollTop <= 0 && deltaY < 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight - 1.5 && deltaY > 0;

      if (atTop || atBottom) {
        applyPull(activeTouchTarget, deltaY);
      }
    },
    { passive: true }
  );

  const releaseTouch = () => {
    if (activeTouchTarget) {
      snapBack(activeTouchTarget);
      activeTouchTarget = null;
    }
  };
  window.addEventListener('touchend', releaseTouch, { passive: true });
  window.addEventListener('touchcancel', releaseTouch, { passive: true });
}
