/* ==========================================================================
   Apple Music Focus Service — Curated Editorial Embeds + Custom URL Pinning
   Zero API key required for embeds; optional VITE_APPLE_MUSIC_DEV_TOKEN hook
   for full MusicKit JS streaming if an Apple Developer token is configured.
   ========================================================================== */

const EMBED_STORAGE_KEY = 'menty_apple_music_embed_v1';

export const APPLE_MUSIC_PRESETS = [
  {
    id: 'focus',
    label: 'Focus',
    title: 'Pure Focus',
    path: '/in/playlist/pure-focus/pl.ecf3f033c23f49a68b2369c210f39e8d'
  },
  {
    id: 'beats',
    label: 'Beats',
    title: 'BEATstrumentals',
    path: '/in/playlist/beatstrumentals/pl.f54198ad42404535be13e09142be8468'
  },
  {
    id: 'piano',
    label: 'Piano',
    title: 'Pure Piano',
    path: '/in/playlist/pure-piano/pl.97c6f95b0b884bedbcce117f9ea5d54b'
  }
];

export function getAppleMusicDevToken() {
  return (import.meta.env.VITE_APPLE_MUSIC_DEV_TOKEN || '').trim();
}

export function buildAppleMusicEmbedUrl(path, isDark = true) {
  const cleanPath = String(path || APPLE_MUSIC_PRESETS[0].path).trim();
  const sep = cleanPath.includes('?') ? '&' : '?';
  const theme = isDark ? 'dark' : 'light';
  return `https://embed.music.apple.com${cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`}${sep}theme=${theme}`;
}

export function parseAppleMusicUrl(raw = '') {
  const value = String(raw).trim();
  if (!value) return null;

  try {
    const withProto = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const url = new URL(withProto);
    if (!/(^|\.)music\.apple\.com$/i.test(url.hostname)) return null;

    // Must contain a valid Apple Music resource path (playlist, album, song, station)
    if (!/\/(playlist|album|song|station)\//i.test(url.pathname)) return null;

    const search = url.searchParams.get('i') ? `?i=${encodeURIComponent(url.searchParams.get('i'))}` : '';
    return {
      path: `${url.pathname}${search}`
    };
  } catch {
    return null;
  }
}

export function loadSavedAppleMusic() {
  try {
    const raw = localStorage.getItem(EMBED_STORAGE_KEY);
    if (!raw) return APPLE_MUSIC_PRESETS[0];
    const parsed = JSON.parse(raw);
    if (parsed?.path) return parsed;
    return APPLE_MUSIC_PRESETS[0];
  } catch {
    return APPLE_MUSIC_PRESETS[0];
  }
}

export function saveAppleMusicSelection(item) {
  try {
    localStorage.setItem(EMBED_STORAGE_KEY, JSON.stringify(item));
  } catch {
    // Ignore storage quota errors
  }
}
