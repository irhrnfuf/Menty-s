'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, RotateCcw, X } from 'lucide-react';
import CharacterAvatarSvg from './CharacterAvatarSvg.jsx';
import {
  ACCESSORIES,
  BACKDROPS,
  EXPRESSIONS,
  FACIAL_HAIR_STYLES,
  GENDERS,
  HAIR_COLORS,
  HAIR_STYLES,
  HEADWEAR_STYLES,
  MOOD_BADGES,
  OUTFITS,
  OUTFIT_COLORS,
  RING_STYLES,
  SKIN_TONES,
  pickOption
} from './avatarTraits.js';

const STUDIO_TABS = [
  { id: 'face', label: 'Skin & Face' },
  { id: 'hair', label: 'Hair' },
  { id: 'gear', label: 'Gear' },
  { id: 'outfit', label: 'Outfit' },
  { id: 'backdrop', label: 'Backdrop' },
  { id: 'ring', label: 'Ring & Mood' }
];

export default function AvatarStudioModal({
  open,
  onClose,
  studentName,
  avatar,
  onUpdate,
  onReset
}) {
  const [activeTab, setActiveTab] = useState('face');
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeBackdrop = pickOption(BACKDROPS, avatar.backdrop);
  const activeBadge = pickOption(MOOD_BADGES, avatar.badge);

  return createPortal(
    <div
      className="avatar-studio-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="avatar-studio-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Student Avatar Studio"
      >
        {/* Top Studio Bar */}
        <div className="avatar-studio-header">
          <div>
            <h2 className="avatar-studio-title">Avatar Studio</h2>
            <p className="avatar-studio-sub">{studentName}</p>
          </div>
          <div className="avatar-studio-actions">
            <button
              type="button"
              className="avatar-studio-icon-btn"
              onClick={onReset}
              title="Reset to default"
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              className="avatar-studio-close-btn"
              onClick={onClose}
              aria-label="Close Avatar Studio"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Live 120x120 Stage with Ambient Glow */}
        <div className="avatar-studio-stage">
          <div
            className="avatar-studio-glow"
            style={{ background: activeBackdrop.glow }}
            aria-hidden="true"
          />
          <div className={`avatar-stage-ring avatar-ring--${avatar.ring || 'none'}`}>
            <div className="avatar-stage-circle">
              <CharacterAvatarSvg config={avatar} className="avatar-stage-svg" />
            </div>
            {activeBadge.symbol && (
              <span className="avatar-stage-badge" title={activeBadge.label}>
                {activeBadge.symbol}
              </span>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="avatar-studio-tabs" role="tablist" aria-label="Avatar trait categories">
          {STUDIO_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`avatar-studio-tab ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Trait Controls */}
        <div className="avatar-studio-body">
          {activeTab === 'face' && (
            <>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Style / Gender</span>
                <div className="avatar-pill-grid">
                  {GENDERS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className={`avatar-option-pill ${(avatar.gender || 'feminine') === g.id ? 'is-selected' : ''}`}
                      onClick={() =>
                        onUpdate({
                          gender: g.id,
                          ...(g.id === 'feminine' ? { facialHair: 'none' } : {})
                        })
                      }
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Skin Tone</span>
                <div className="avatar-swatch-row">
                  {SKIN_TONES.map((tone) => (
                    <button
                      key={tone.id}
                      type="button"
                      className={`avatar-color-swatch ${avatar.skin === tone.id ? 'is-selected' : ''}`}
                      style={{ background: tone.fill }}
                      onClick={() => onUpdate({ skin: tone.id })}
                      title={tone.label}
                      aria-label={`Skin tone ${tone.label}`}
                    >
                      {avatar.skin === tone.id && <Check size={13} strokeWidth={2.5} />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Expression</span>
                <div className="avatar-pill-grid">
                  {EXPRESSIONS.map((exp) => (
                    <button
                      key={exp.id}
                      type="button"
                      className={`avatar-option-pill ${avatar.expression === exp.id ? 'is-selected' : ''}`}
                      onClick={() => onUpdate({ expression: exp.id })}
                    >
                      {exp.label}
                    </button>
                  ))}
                </div>
              </div>
              {(avatar.gender === 'masculine' || avatar.gender === 'neutral') && (
                <div className="avatar-trait-group">
                  <span className="avatar-trait-label">Facial Hair</span>
                  <div className="avatar-pill-grid">
                    {FACIAL_HAIR_STYLES.map((fh) => (
                      <button
                        key={fh.id}
                        type="button"
                        className={`avatar-option-pill ${(avatar.facialHair || 'none') === fh.id ? 'is-selected' : ''}`}
                        onClick={() => onUpdate({ facialHair: fh.id })}
                      >
                        {fh.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'hair' && (
            <>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Hairstyle</span>
                <div className="avatar-pill-grid">
                  {HAIR_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      className={`avatar-option-pill ${avatar.hair === style.id ? 'is-selected' : ''}`}
                      onClick={() =>
                        onUpdate({ hair: avatar.hair === style.id ? 'none' : style.id })
                      }
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Hair Color</span>
                <div className="avatar-swatch-row">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc.id}
                      type="button"
                      className={`avatar-color-swatch ${avatar.hairColor === hc.id ? 'is-selected' : ''}`}
                      style={{ background: hc.fill }}
                      onClick={() => onUpdate({ hairColor: hc.id })}
                      title={hc.label}
                      aria-label={`Hair color ${hc.label}`}
                    >
                      {avatar.hairColor === hc.id && <Check size={13} strokeWidth={2.5} />}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'gear' && (
            <div className="avatar-trait-group">
              <span className="avatar-trait-label">Eyewear &amp; Study Gear</span>
              <div className="avatar-pill-grid">
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    className={`avatar-option-pill ${avatar.accessory === acc.id ? 'is-selected' : ''}`}
                    onClick={() => onUpdate({ accessory: acc.id })}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'outfit' && (
            <>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Style</span>
                <div className="avatar-pill-grid">
                  {OUTFITS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`avatar-option-pill ${avatar.outfit === item.id ? 'is-selected' : ''}`}
                      onClick={() => onUpdate({ outfit: item.id })}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Headwear</span>
                <div className="avatar-pill-grid">
                  {HEADWEAR_STYLES.map((hw) => (
                    <button
                      key={hw.id}
                      type="button"
                      className={`avatar-option-pill ${(avatar.headwear || 'none') === hw.id ? 'is-selected' : ''}`}
                      onClick={() => onUpdate({ headwear: hw.id })}
                    >
                      {hw.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Outfit Color</span>
                <div className="avatar-swatch-row">
                  {OUTFIT_COLORS.map((oc) => (
                    <button
                      key={oc.id}
                      type="button"
                      className={`avatar-color-swatch ${avatar.outfitColor === oc.id ? 'is-selected' : ''}`}
                      style={{ background: oc.fill }}
                      onClick={() => onUpdate({ outfitColor: oc.id })}
                      title={oc.label}
                      aria-label={`Outfit color ${oc.label}`}
                    >
                      {avatar.outfitColor === oc.id && <Check size={13} strokeWidth={2.5} />}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'backdrop' && (
            <div className="avatar-trait-group">
              <span className="avatar-trait-label">Ambient Backdrop</span>
              <div className="avatar-backdrop-grid">
                {BACKDROPS.map((bd) => (
                  <button
                    key={bd.id}
                    type="button"
                    className={`avatar-backdrop-card ${avatar.backdrop === bd.id ? 'is-selected' : ''}`}
                    onClick={() => onUpdate({ backdrop: bd.id })}
                  >
                    <span
                      className="avatar-backdrop-dot"
                      style={{ background: `linear-gradient(135deg, ${bd.from}, ${bd.to})` }}
                    />
                    <span>{bd.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'ring' && (
            <>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Avatar Ring</span>
                <div className="avatar-pill-grid">
                  {RING_STYLES.map((ring) => (
                    <button
                      key={ring.id}
                      type="button"
                      className={`avatar-option-pill ${avatar.ring === ring.id ? 'is-selected' : ''}`}
                      onClick={() => onUpdate({ ring: ring.id })}
                    >
                      <span
                        className="avatar-ring-dot"
                        style={{ background: ring.preview }}
                      />
                      <span>{ring.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="avatar-trait-group">
                <span className="avatar-trait-label">Mood Pin</span>
                <div className="avatar-pill-grid">
                  {MOOD_BADGES.map((badge) => (
                    <button
                      key={badge.id}
                      type="button"
                      className={`avatar-option-pill ${avatar.badge === badge.id ? 'is-selected' : ''}`}
                      onClick={() => onUpdate({ badge: badge.id })}
                    >
                      {badge.symbol && <span>{badge.symbol}</span>}
                      <span>{badge.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="avatar-studio-footer">
          <button type="button" className="avatar-studio-done-btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
