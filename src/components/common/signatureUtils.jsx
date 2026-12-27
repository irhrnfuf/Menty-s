/* Shared SVG curve rendering helper for Bencho SignaturePad (MIT — bencho.dev/licence) */
export const SIGNATURE_W = 300;
export const SIGNATURE_H = 180;

/* one stroke as short quadratic pieces through the midpoints,
   each as wide as the pen was there */
export function renderSignaturePieces(s, upto, key) {
  const out = [];
  const n = Math.min(s.length, upto);
  if (n <= 0) return out;
  if (n === 1 || s.length === 1) {
    out.push(<circle key={key} cx={s[0].x} cy={s[0].y} r={s[0].w / 2} fill="currentColor" />);
    return out;
  }
  for (let i = 1; i < n; i++) {
    const a = s[i - 1];
    const b = s[i];
    const start = i === 1 ? a : { x: (s[i - 2].x + a.x) / 2, y: (s[i - 2].y + a.y) / 2 };
    const end = i === s.length - 1 ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    out.push(
      <path
        key={`${key}-${i}`}
        d={`M${start.x.toFixed(1)} ${start.y.toFixed(1)}Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`}
        strokeWidth={((a.w + b.w) / 2).toFixed(2)}
      />
    );
  }
  return out;
}
