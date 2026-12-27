const SIZE_MAP = {
  sm: { box: 26, icon: 18, wordmark: '20px', subtitle: '10px', gap: 8, radius: 7 },
  md: { box: 32, icon: 22, wordmark: '24px', subtitle: '10.5px', gap: 10, radius: 8 },
  lg: { box: 38, icon: 26, wordmark: '30px', subtitle: '11px', gap: 12, radius: 9 }
};

/* Tall condensed editorial Roman serif M (#5) — crafted on a 32×32 grid
   with Didone/Instrument-Serif thick-and-thin contrast and bracketed serifs. */
export const MENTY_SERIF_M_PATH =
  'M6.2 5H12.2L16 19.6L19.8 5H25.8V6.8C24.3 6.95 23.7 7.5 23.7 9.1V22.9C23.7 24.5 24.3 25.05 25.8 25.2V27H18.2V25.2C19.65 25.05 20.15 24.5 20.15 22.9V11.2L15.95 27H14.85L10.6 11.2V22.9C10.6 24.5 11.1 25.05 12.55 25.2V27H6.2V25.2C7.7 25.05 8.3 24.5 8.3 22.9V9.1C8.3 7.5 7.7 6.95 6.2 6.8V5Z';

export function MentyMark({ size = 'md', className = '' }) {
  const metrics = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <span
      className={`menty-logo-mark ${className}`.trim()}
      aria-hidden="true"
      style={{
        width: `${metrics.box}px`,
        height: `${metrics.box}px`,
        borderRadius: `${metrics.radius}px`
      }}
    >
      <svg
        width={metrics.icon}
        height={metrics.icon}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d={MENTY_SERIF_M_PATH} fill="currentColor" />
      </svg>
    </span>
  );
}

export function MentyLogo({
  size = 'md',
  showWordmark = true,
  subtitle,
  className = ''
}) {
  const metrics = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <span
      className={`menty-logo menty-logo--${size} ${className}`.trim()}
      style={{ gap: `${metrics.gap}px` }}
    >
      <MentyMark size={size} />
      {showWordmark && (
        <span className="menty-logo-text">
          <span
            className="menty-logo-wordmark"
            style={{ fontSize: metrics.wordmark }}
          >
            Menty
          </span>
          {subtitle && (
            <span
              className="menty-logo-subtitle"
              style={{ fontSize: metrics.subtitle }}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export default MentyLogo;
