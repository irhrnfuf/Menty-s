'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, LogOut, Pencil, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import CharacterAvatarSvg from './CharacterAvatarSvg.jsx';

export default function EditProfileModal({
  isOpen,
  onClose,
  initialData,
  hoursLabel = 'Study hours',
  avatarConfig,
  onSave,
  onEditAvatar,
  onSignOut
}) {
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <EditProfileDialogContent
          onClose={onClose}
          initialData={initialData}
          hoursLabel={hoursLabel}
          avatarConfig={avatarConfig}
          onSave={onSave}
          onEditAvatar={onEditAvatar}
          onSignOut={onSignOut}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}

function EditProfileDialogContent({
  onClose,
  initialData,
  hoursLabel = 'Study hours',
  avatarConfig,
  onSave,
  onEditAvatar,
  onSignOut
}) {
  const [formData, setFormData] = useState(initialData || {});

  useEffect(() => {
    setFormData(initialData || {});
  }, [initialData]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
        <div className="ep-backdrop-wrap">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="ep-backdrop"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320, mass: 0.8 }}
            className="ep-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Edit your profile"
          >
            {/* Header */}
            <div className="ep-header">
              <h2>Edit your profile</h2>
              <button type="button" onClick={onClose} className="ep-close" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="ep-card">
              <div className="ep-form">
                <div className="ep-field">
                  <label htmlFor="epFullName">Full name</label>
                  <input
                    id="epFullName"
                    name="fullName"
                    value={formData.fullName || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="ep-field">
                  <label htmlFor="epEmail">Email</label>
                  <input
                    id="epEmail"
                    name="email"
                    type="email"
                    value={formData.email || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="ep-field">
                  <label htmlFor="epTitle">Title</label>
                  <input
                    id="epTitle"
                    name="title"
                    value={formData.title || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="ep-field">
                  <label htmlFor="epStudyHours">{hoursLabel}</label>
                  <input
                    id="epStudyHours"
                    name="studyHours"
                    value={formData.studyHours || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="ep-divider" />

              {/* Preview Section */}
              <div className="ep-preview">
                <span className="ep-preview-label">Preview</span>
                <div className="ep-avatar-wrap">
                  <div className="ep-avatar-circle">
                    <CharacterAvatarSvg config={avatarConfig} className="wm-avatar-svg" />
                  </div>
                  <button
                    type="button"
                    className="ep-avatar-edit-btn"
                    onClick={onEditAvatar}
                    title="Customize avatar"
                    aria-label="Customize avatar"
                  >
                    <Pencil size={15} />
                  </button>
                </div>
                <h3>{formData.fullName || 'Meera Nair'}</h3>
                <p>{formData.title || 'Enrolled Student · BCA Sem 4'}</p>
                <div className="ep-hours-pill">
                  <Clock size={12} />
                  <span>{formData.studyHours || '9:00 AM – 6:00 PM'}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="ep-footer">
              <div className="ep-footer-left" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {onSignOut && (
                  <button
                    type="button"
                    className="ep-btn-signout"
                    onClick={() => {
                      onClose();
                      onSignOut();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 11px',
                      borderRadius: 8,
                      border: '1px solid rgba(217, 121, 98, 0.32)',
                      background: 'rgba(217, 121, 98, 0.1)',
                      color: '#d97962',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <LogOut size={13} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                )}
                <span className="ep-updated">
                  Last updated: <strong>{formData.lastUpdated || 'Dec 19, 2026'}</strong>
                </span>
              </div>
              <div className="ep-footer-actions">
                <button type="button" className="ep-btn-cancel" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="ep-btn-save"
                  onClick={() => {
                    onSave(formData);
                    onClose();
                  }}
                >
                  Save changes
                </button>
              </div>
            </div>
          </motion.div>
        </div>
  );
}
