'use client';

import { useRef } from 'react';
import { useTheme } from '../../hooks/useTheme.js';

export default function ThemeToggleButton() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const labelRef = useRef(null);
  const pointerRef = useRef(null);

  const handlePointerDown = (e) => {
    if (typeof e.clientX === 'number' && typeof e.clientY === 'number' && (e.clientX || e.clientY)) {
      pointerRef.current = { x: e.clientX, y: e.clientY };
    } else {
      pointerRef.current = null;
    }
  };

  const handleChange = () => {
    const coords = pointerRef.current;
    pointerRef.current = null;
    toggleTheme({
      clientX: coords?.x ?? 0,
      clientY: coords?.y ?? 0,
      currentTarget: labelRef.current
    });
  };

  return (
    <label
      ref={labelRef}
      className="uiverse-theme-switch"
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onPointerDown={handlePointerDown}
    >
      <input
        type="checkbox"
        checked={!isDark}
        onChange={handleChange}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      />
      <span className="uiverse-theme-slider" />
    </label>
  );
}
