'use client';

import { useEffect, useRef, useState } from 'react';
import { Link2, Music2, X } from 'lucide-react';
import {
  APPLE_MUSIC_PRESETS,
  buildAppleMusicEmbedUrl,
  loadSavedAppleMusic,
  parseAppleMusicUrl,
  saveAppleMusicSelection
} from '../../services/appleMusicService.js';
import './apple-music-focus-widget.css';

const POS_STORAGE_KEY = 'menty_apple_music_pos_v3';

function loadSavedOffset() {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw);
    return {
      x: Number.isFinite(parsed?.x) ? parsed.x : 0,
      y: Number.isFinite(parsed?.y) ? parsed.y : 0
    };
  } catch {
    return { x: 0, y: 0 };
  }
}

function readIsDark() {
  if (typeof document === 'undefined') return true;
  const root = document.documentElement;
  return root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark';
}

export default function AppleMusicFocusWidget({ embedded = false } = {}) {
  const [embedItem, setEmbedItem] = useState(loadSavedAppleMusic);
  const [isDark, setIsDark] = useState(readIsDark);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // 1:1 Pointer-capture drag (matches Day Card & IST Clock)
  const [offset, setOffset] = useState(loadSavedOffset);
  const [isDragging, setIsDragging] = useState(false);
  const cardRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    const obs = new MutationObserver(() => setIsDark(readIsDark()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => obs.disconnect();
  }, []);

  // Re-clamp horizontal drag offset whenever sidebar expands/collapses or window resizes
  // and ensure it never overlaps the Clock widget beside it
  useEffect(() => {
    const el = cardRef.current;
    const row = el?.parentElement;
    if (!el || !row || typeof ResizeObserver === 'undefined') return undefined;
    const clampToRow = () => {
      if (dragRef.current) return;
      setOffset((prev) => {
        if (!prev.x && !prev.y) return prev;
        const rowRect = row.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const baseLeft = elRect.left - prev.x;
        const clockEl = row.querySelector('.wc-card');
        const clockRect = clockEl ? clockEl.getBoundingClientRect() : null;
        const sameRowAsClock =
          clockRect && Math.abs(clockRect.top - elRect.top) < 60;
        const safeLeft = sameRowAsClock ? clockRect.right + 16 : rowRect.left;
        const minX = safeLeft - baseLeft;
        const maxX = Math.max(minX, rowRect.right - elRect.width - baseLeft);
        const clampedX = Math.round(Math.min(maxX, Math.max(minX, prev.x)));
        if (clampedX === prev.x && prev.y === 0) return prev;
        return { x: clampedX, y: 0 };
      });
    };
    const ro = new ResizeObserver(clampToRow);
    ro.observe(row);
    window.addEventListener('resize', clampToRow);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', clampToRow);
    };
  }, []);

  useEffect(() => {
    if (!linkOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLinkOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [linkOpen]);

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button, input, a, iframe')) return;
    const el = cardRef.current;
    const row = el?.parentElement;
    if (!el || !row) return;

    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);

    const rowRect = row.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const baseLeft = elRect.left - offset.x;
    const minX = rowRect.left - baseLeft;
    const maxX = Math.max(minX, rowRect.right - elRect.width - baseLeft);

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
      minX,
      maxX
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const nextX = Math.min(d.maxX, Math.max(d.minX, d.originX + (e.clientX - d.startX)));
    const nextY = Math.min(18, Math.max(-18, d.originY + (e.clientY - d.startY)));
    setOffset({ x: Math.round(nextX), y: Math.round(nextY) });
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    try {
      cardRef.current?.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore release errors
    }
    setOffset((prev) => {
      const settled = { x: prev.x, y: 0 };
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(settled));
      } catch {
        // Ignore storage errors
      }
      return settled;
    });
  };

  const handleDoubleClick = (e) => {
    if (e.target.closest('button, input, a, iframe')) return;
    setOffset({ x: 0, y: 0 });
    try {
      localStorage.removeItem(POS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectPreset = (preset) => {
    setEmbedItem(preset);
    saveAppleMusicSelection(preset);
    setLinkOpen(false);
    setStatusMsg(`Loaded ${preset.title}`);
  };

  const handlePinLink = (e) => {
    e.preventDefault();
    const parsed = parseAppleMusicUrl(linkInput);
    if (!parsed) {
      setLinkError('Paste a valid music.apple.com playlist, album, or song link.');
      return;
    }
    const custom = {
      id: 'custom',
      label: 'Custom',
      title: 'Custom playlist',
      path: parsed.path
    };
    setEmbedItem(custom);
    saveAppleMusicSelection(custom);
    setLinkInput('');
    setLinkError('');
    setLinkOpen(false);
    setStatusMsg('Pinned custom Apple Music link.');
  };

  const handleCardKeyDown = (e) => {
    if (e.target !== cardRef.current) return;
    if (e.key === '0' || e.key === 'Backspace' || e.key === 'Escape') {
      e.preventDefault();
      handleDoubleClick();
      setStatusMsg('Apple Music widget position reset.');
      return;
    }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.shiftKey ? 40 : 16;
    const delta = e.key === 'ArrowRight' ? step : -step;
    const el = cardRef.current;
    const row = el?.parentElement;
    setOffset((prev) => {
      let nextX = prev.x + delta;
      if (el && row) {
        const rowRect = row.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const baseLeft = elRect.left - prev.x;
        const minX = rowRect.left - baseLeft;
        const maxX = Math.max(minX, rowRect.right - elRect.width - baseLeft);
        nextX = Math.round(Math.min(maxX, Math.max(minX, nextX)));
      }
      const settled = { x: nextX, y: 0 };
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(settled));
      } catch {
        // Ignore storage errors
      }
      return settled;
    });
  };

  const embedUrl = buildAppleMusicEmbedUrl(embedItem.path, isDark);

  return (
    <section
      ref={cardRef}
      tabIndex={embedded ? undefined : 0}
      className={`am-card ${embedded ? 'is-embedded' : ''} ${isDragging ? 'is-dragging' : ''}`}
      style={
        !embedded && (offset.x || offset.y || isDragging)
          ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }
          : undefined
      }
      onPointerDown={embedded ? undefined : handlePointerDown}
      onPointerMove={embedded ? undefined : handlePointerMove}
      onPointerUp={embedded ? undefined : finishDrag}
      onPointerCancel={embedded ? undefined : finishDrag}
      onDoubleClick={embedded ? undefined : handleDoubleClick}
      onKeyDown={embedded ? undefined : handleCardKeyDown}
      aria-label="Apple Music Player"
    >
      <span className="am-sr-only" role="status" aria-live="polite">
        {statusMsg}
      </span>

      <header className="am-top">
        <div className="am-brand">
          <Music2 className="am-mark" strokeWidth={1.8} aria-hidden="true" />
          <span className="am-brand-label">Apple Music</span>
          {!linkOpen && embedItem?.title && (
            <span className="am-brand-sub" title={embedItem.title}>
              · {embedItem.title}
            </span>
          )}
        </div>

        <button
          type="button"
          className="am-action-btn"
          aria-label={linkOpen ? 'Close link drawer' : 'Change Apple Music link'}
          aria-expanded={linkOpen}
          onClick={() => {
            setLinkError('');
            setLinkOpen((prev) => !prev);
          }}
        >
          {linkOpen ? <X size={13} aria-hidden="true" /> : <Link2 size={13} aria-hidden="true" />}
          <span>{linkOpen ? 'Close' : 'Change link'}</span>
        </button>
      </header>

      {linkOpen ? (
        <div className="am-panel">
          <label htmlFor="amCustomUrl" className="am-panel-label">
            Paste an Apple Music playlist, album, or song URL
          </label>
          <form className="am-url-form" onSubmit={handlePinLink} noValidate>
            <input
              id="amCustomUrl"
              type="url"
              className="am-url-input"
              placeholder="https://music.apple.com/in/playlist/..."
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (linkError) setLinkError('');
              }}
              aria-invalid={Boolean(linkError)}
              aria-describedby={linkError ? 'amCustomUrlErr' : undefined}
            />
            <button type="submit" className="am-submit-btn">
              Pin
            </button>
          </form>
          {linkError ? (
            <p id="amCustomUrlErr" className="am-error" role="alert">
              {linkError}
            </p>
          ) : (
            <div className="am-quick-picks" aria-label="Quick presets">
              <span className="am-quick-label">Quick pick:</span>
              {APPLE_MUSIC_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`am-quick-link ${embedItem.id === p.id ? 'is-active' : ''}`}
                  onClick={() => handleSelectPreset(p)}
                >
                  {p.title}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="am-embed-wrap">
          <iframe
            key={embedUrl}
            src={embedUrl}
            title={`Apple Music player: ${embedItem.title}`}
            className="am-embed-iframe"
            allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
            sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
            loading="lazy"
          />
        </div>
      )}
    </section>
  );
}
