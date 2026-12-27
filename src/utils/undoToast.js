/**
 * Lightweight accessible Undo Toast for destructive actions.
 * Renders a single polite status region at bottom-left with an Undo action.
 */

let activeToastEl = null;
let activeTimer = null;
let activeKeyHandler = null;

function dismissActiveToast() {
  if (activeTimer) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (activeKeyHandler) {
    document.removeEventListener('keydown', activeKeyHandler);
    activeKeyHandler = null;
  }
  if (activeToastEl) {
    const el = activeToastEl;
    activeToastEl = null;
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 180);
  }
}

export function showUndoToast(message, onUndo, durationMs = 5500) {
  if (typeof document === 'undefined') return;
  dismissActiveToast();

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const toast = document.createElement('div');
  toast.className = 'menty-undo-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  Object.assign(toast.style, {
    position: 'fixed',
    left: '24px',
    bottom: '22px',
    zIndex: '9999',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '12px',
    maxWidth: 'min(420px, calc(100vw - 32px))',
    padding: '10px 14px',
    borderRadius: '12px',
    border: '1px solid var(--border-primary, rgba(255,255,255,0.14))',
    background: 'var(--card-background, #242321)',
    color: 'var(--text-primary, #f1f0ed)',
    fontFamily: 'var(--font-sans, system-ui, sans-serif)',
    fontSize: '13px',
    fontWeight: '500',
    boxShadow: '0 14px 36px rgba(0, 0, 0, 0.34)',
    opacity: prefersReduced ? '1' : '0',
    transform: prefersReduced ? 'none' : 'translateY(8px)',
    transition: prefersReduced
      ? 'none'
      : 'opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms cubic-bezier(0.22, 1, 0.36, 1)'
  });

  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(text);

  if (typeof onUndo === 'function') {
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.textContent = 'Undo';
    Object.assign(undoBtn.style, {
      border: '1px solid var(--border-secondary, rgba(255,255,255,0.22))',
      background: 'var(--text-primary, #f1f0ed)',
      color: 'var(--background-primary, #171717)',
      borderRadius: '7px',
      padding: '4px 10px',
      fontSize: '12px',
      fontWeight: '600',
      cursor: 'pointer',
      flexShrink: '0'
    });
    undoBtn.addEventListener('click', () => {
      onUndo();
      dismissActiveToast();
    });
    toast.appendChild(undoBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.textContent = '×';
  Object.assign(closeBtn.style, {
    border: '0',
    background: 'transparent',
    color: 'var(--text-secondary, #a3a3a3)',
    fontSize: '16px',
    lineHeight: '1',
    padding: '2px 4px',
    cursor: 'pointer',
    flexShrink: '0'
  });
  closeBtn.addEventListener('click', dismissActiveToast);
  toast.appendChild(closeBtn);

  document.body.appendChild(toast);
  activeToastEl = toast;

  if (!prefersReduced) {
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });
  }

  activeKeyHandler = (e) => {
    if (e.key === 'Escape') dismissActiveToast();
  };
  document.addEventListener('keydown', activeKeyHandler);
  activeTimer = setTimeout(dismissActiveToast, durationMs);
}
