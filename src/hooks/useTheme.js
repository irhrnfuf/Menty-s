import { useCallback, useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'menty_theme';
let activeViewTransition = null;

export function applyThemeToDom(theme) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  const resolved = isDark ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.classList.toggle('light-mode', !isDark);
  document.documentElement.style.colorScheme = resolved;
  if (document.body) {
    document.body.classList.toggle('dark', isDark);
    document.body.classList.toggle('light-mode', !isDark);
  }
  document.querySelectorAll('#themeToggleCheckbox, .uiverse-theme-checkbox').forEach((cb) => {
    cb.checked = !isDark;
    cb.setAttribute('aria-checked', String(!isDark));
  });
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, resolved);
  } catch {
    // Ignore storage write errors
  }
}

export function runRadialThemeTransition(nextTheme, sourceEl = null, onApplied = null) {
  const resolved = nextTheme === 'light' ? 'light' : 'dark';
  const applyNext = () => {
    applyThemeToDom(resolved);
    if (typeof onApplied === 'function') onApplied(resolved);
    try {
      window.dispatchEvent(new CustomEvent('menty:theme-changed', { detail: resolved }));
      window.dispatchEvent(new CustomEvent('menty:theme-change', { detail: { theme: resolved } }));
    } catch {
      // ignore event dispatch errors
    }
  };

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (typeof document === 'undefined' || !document.startViewTransition || prefersReduced) {
    applyNext();
    return;
  }

  // Cancel any in-flight transition cleanly so rapid toggles never leave a stuck circle
  if (activeViewTransition) {
    try {
      activeViewTransition.skipTransition?.();
    } catch {
      // ignore skip errors
    }
    activeViewTransition = null;
    document.documentElement.classList.remove('theme-transitioning');
  }

  // Always originate the radial reveal from the Sun/Moon slider itself
  const sliderEl =
    sourceEl?.closest?.('.uiverse-theme-switch') ||
    sourceEl ||
    document.querySelector('.uiverse-theme-switch');
  const rect = sliderEl?.getBoundingClientRect?.();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 52;
  const y = rect ? rect.top + rect.height / 2 : 34;

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  document.documentElement.classList.add('theme-transitioning');

  const transition = document.startViewTransition(() => {
    applyNext();
  });
  activeViewTransition = transition;

  transition.ready
    .then(() => {
      if (activeViewTransition !== transition) return;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 420,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    })
    .catch(() => {});

  transition.finished
    .finally(() => {
      if (activeViewTransition === transition) {
        activeViewTransition = null;
      }
      document.documentElement.classList.remove('theme-transitioning');
    })
    .catch(() => {});
}

if (typeof window !== 'undefined') {
  window.__mentyRunThemeTransition = runRadialThemeTransition;
}

function resolveInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read errors
  }
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  if (document.documentElement.classList.contains('dark')) return 'dark';
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

export function useTheme() {
  const [theme, setThemeState] = useState(resolveInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        applyThemeToDom(e.newValue);
        setThemeState(e.newValue);
      }
    };
    const onThemeEvent = (e) => {
      const next = typeof e?.detail === 'string' ? e.detail : e?.detail?.theme;
      if (next === 'dark' || next === 'light') {
        setThemeState(next);
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('menty:theme-changed', onThemeEvent);
    window.addEventListener('menty:theme-change', onThemeEvent);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('menty:theme-changed', onThemeEvent);
      window.removeEventListener('menty:theme-change', onThemeEvent);
    };
  }, []);

  const toggleTheme = useCallback(
    (event) => {
      const domTheme = document.documentElement.getAttribute('data-theme');
      const current = domTheme === 'dark' || domTheme === 'light' ? domTheme : theme;
      const next = current === 'dark' ? 'light' : 'dark';
      runRadialThemeTransition(next, event?.currentTarget || null, (applied) => {
        setThemeState(applied);
      });
    },
    [theme]
  );

  return { theme, setTheme: setThemeState, toggleTheme };
}

export default useTheme;
