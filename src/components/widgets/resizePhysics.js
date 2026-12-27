/**
 * Shared widget drag & resize physics helpers (rubber-banding, tier snapping, FLIP).
 */

export function rubberBand(value, min, max, coeff = 0.24) {
  if (value < min) {
    const over = min - value;
    return min - (over * coeff) / (1 + over * 0.004);
  }
  if (value > max) {
    const over = value - max;
    return max + (over * coeff) / (1 + over * 0.004);
  }
  return value;
}

export function pickSnappedSize(width, height, isFreeform) {
  if (isFreeform) {
    if (height >= 265 || (width >= 380 && height >= 245)) return 'lg';
    if (width >= 305) return 'md';
    return 'sm';
  }
  if (width >= 520 || height >= 270) return 'lg';
  if (width >= 300) return 'md';
  return 'sm';
}

export function flipAnimateFromRect(article, fromRect) {
  if (!article || !fromRect || typeof article.animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  requestAnimationFrame(() => {
    const toRect = article.getBoundingClientRect();
    if (!toRect.width || !toRect.height) return;
    const dx = fromRect.left - toRect.left;
    const dy = fromRect.top - toRect.top;
    const sx = Math.max(0.5, Math.min(1.8, fromRect.width / toRect.width));
    const sy = Math.max(0.5, Math.min(1.8, fromRect.height / toRect.height));
    if (
      Math.abs(dx) < 1 &&
      Math.abs(dy) < 1 &&
      Math.abs(sx - 1) < 0.01 &&
      Math.abs(sy - 1) < 0.01
    ) {
      return;
    }
    article.style.transformOrigin = 'top left';
    const anim = article.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})` },
        { transform: 'translate3d(0, 0, 0) scale(1, 1)' }
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    );
    anim.onfinish = () => {
      article.style.transformOrigin = '';
    };
  });
}
