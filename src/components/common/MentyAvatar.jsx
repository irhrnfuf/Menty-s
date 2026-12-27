'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil } from 'lucide-react';
import { useStudentAvatar } from '../../hooks/useStudentAvatar.js';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import CharacterAvatarSvg from './CharacterAvatarSvg.jsx';
import AvatarStudioModal from './AvatarStudioModal.jsx';
import EditProfileModal from './EditProfileModal.jsx';
import { MOOD_BADGES, pickOption } from './avatarTraits.js';

function detectActivePersona() {
  if (typeof document === 'undefined') return 'student';
  const deanNav = document.querySelector('.dean-main-nav');
  const studentNav = document.querySelector('.student-main-nav');
  const mentorNav = document.querySelector('.mentor-main-nav');
  if (deanNav && deanNav.style.display !== 'none') return 'dean';
  if (studentNav && studentNav.style.display !== 'none') return 'student';
  if (mentorNav && mentorNav.style.display !== 'none') return 'mentor';
  const path = window.location.pathname;
  if (path.startsWith('/dean')) return 'dean';
  if (path.startsWith('/mentor')) return 'mentor';
  return 'student';
}

const PERSONA_DEFAULTS = {
  dean: {
    fullName: 'Dr. Sarah Jenkins',
    email: 'sarah.jenkins@university.edu',
    title: 'Dean of Academic Affairs',
    studyHours: '9:30 AM – 5:30 PM',
    hoursLabel: 'Office hours',
    lastUpdated: 'Dec 27, 2026'
  },
  mentor: {
    fullName: 'Prof. Arjun Kumar',
    email: 'arjun.kumar@university.edu',
    title: 'Faculty Mentor · Computer Applications',
    studyHours: '10:00 AM – 5:00 PM',
    hoursLabel: 'Office hours',
    lastUpdated: 'Dec 27, 2026'
  }
};

function loadPersonaProfile(persona) {
  const fallback = PERSONA_DEFAULTS[persona];
  if (!fallback) return null;
  try {
    const raw = localStorage.getItem(`menty_persona_profile_${persona}_v1`);
    if (raw) return { ...fallback, ...JSON.parse(raw) };
  } catch {
    // ignore storage errors
  }
  return fallback;
}

export default function MentyAvatar() {
  const [mountEl, setMountEl] = useState(null);
  const [sidebarAvatarEl, setSidebarAvatarEl] = useState(null);
  const [activePersona, setActivePersona] = useState(detectActivePersona);
  const [personaProfile, setPersonaProfile] = useState(() => loadPersonaProfile(detectActivePersona()));
  const [studentName, setStudentName] = useState('Meera Nair');
  const [studentId, setStudentId] = useState(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const triggerRef = useRef(null);

  const avatarKey =
    activePersona === 'dean'
      ? 'dean-jenkins'
      : activePersona === 'mentor'
        ? 'mentor-arjun'
        : studentId;

  const { avatar, updateAvatar, resetAvatar, flushSave, saveStatus } = useStudentAvatar(avatarKey);
  const { profile, updateProfile } = useStudentProductivity();

  useEffect(() => {
    const syncMounts = () => {
      const el = document.getElementById('studentAvatarMount');
      setMountEl((prev) => (prev === el ? prev : el));
      if (el?.dataset?.studentName) setStudentName(el.dataset.studentName);
      if (el?.dataset?.studentId) setStudentId(el.dataset.studentId);

      const nextPersona = detectActivePersona();
      setActivePersona((prev) => {
        if (prev !== nextPersona) {
          setPersonaProfile(loadPersonaProfile(nextPersona));
        }
        return nextPersona;
      });

      const sbMount = document.getElementById('sidebarUserAvatarMount');
      const sbFallback = document.getElementById('sidebarUserAvatar');
      const isStudent = nextPersona === 'student';
      if (sbMount && sbFallback) {
        sbMount.style.display = isStudent ? 'inline-flex' : 'none';
        sbFallback.style.display = isStudent ? 'none' : '';
      }
      setSidebarAvatarEl((prev) => {
        const next = isStudent && sbMount ? sbMount : null;
        return prev === next ? prev : next;
      });
    };
    syncMounts();
    const id = setInterval(syncMounts, 350);
    return () => clearInterval(id);
  }, []);

  // Listen for Dock profile avatar click across all personas
  useEffect(() => {
    const onOpenProfile = () => {
      const nextPersona = detectActivePersona();
      setActivePersona(nextPersona);
      if (nextPersona !== 'student') {
        setPersonaProfile(loadPersonaProfile(nextPersona));
      }
      setEditProfileOpen(true);
    };
    window.addEventListener('menty:open-profile-modal', onOpenProfile);
    return () => window.removeEventListener('menty:open-profile-modal', onOpenProfile);
  }, []);

  // Attach click handler to bottom-left sidebar profile when in Student mode
  useEffect(() => {
    const sbProfile = document.getElementById('sidebarUserProfile');
    if (!sbProfile || !sidebarAvatarEl) return undefined;
    const onOpenEdit = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setEditProfileOpen(true);
    };
    sbProfile.style.cursor = 'pointer';
    sbProfile.addEventListener('click', onOpenEdit);
    return () => {
      sbProfile.removeEventListener('click', onOpenEdit);
    };
  }, [sidebarAvatarEl]);

  const badge = pickOption(MOOD_BADGES, avatar.badge);

  const handleCloseStudio = () => {
    flushSave();
    setStudioOpen(false);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  return (
    <>
      {mountEl &&
        createPortal(
          <button
            ref={triggerRef}
            type="button"
            className={`wm-avatar-trigger avatar-ring--${avatar.ring || 'none'}`}
            onClick={() => setStudioOpen(true)}
            title={`Customize ${studentName}'s avatar`}
            aria-label={`Customize ${studentName}'s avatar`}
            aria-haspopup="dialog"
            aria-expanded={studioOpen}
          >
            <span className="wm-avatar">
              <CharacterAvatarSvg config={avatar} className="wm-avatar-svg" />
            </span>
            {badge.symbol && (
              <span className="wm-avatar-mini-badge" aria-hidden="true">
                {badge.symbol}
              </span>
            )}
            <span className="wm-avatar-edit-pill" aria-hidden="true">
              <Pencil size={9} strokeWidth={2.5} />
            </span>
          </button>,
          mountEl
        )}

      {/* Replace plain MN circle in sidebar bottom-left with student's live avatar */}
      {sidebarAvatarEl &&
        createPortal(
          <span className="wm-sidebar-avatar-inner" title="Edit profile & avatar">
            <CharacterAvatarSvg config={avatar} className="wm-avatar-svg" />
          </span>,
          sidebarAvatarEl
        )}

      <AvatarStudioModal
        open={studioOpen}
        onClose={handleCloseStudio}
        studentName={
          activePersona === 'student'
            ? profile?.fullName || studentName
            : personaProfile?.fullName || PERSONA_DEFAULTS[activePersona]?.fullName || 'Profile'
        }
        avatar={avatar}
        onUpdate={updateAvatar}
        onReset={resetAvatar}
        saveStatus={saveStatus}
      />

      <EditProfileModal
        isOpen={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        initialData={activePersona === 'student' ? profile : personaProfile || PERSONA_DEFAULTS[activePersona]}
        hoursLabel={activePersona === 'student' ? 'Study hours' : 'Office hours'}
        avatarConfig={avatar}
        onSave={(nextProfile) => {
          if (activePersona === 'student') {
            updateProfile(nextProfile);
          } else {
            const stamped = {
              ...nextProfile,
              lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            };
            setPersonaProfile(stamped);
            try {
              localStorage.setItem(`menty_persona_profile_${activePersona}_v1`, JSON.stringify(stamped));
            } catch {
              // ignore storage errors
            }
          }
          const nameEl = document.getElementById('sidebarUserName');
          const roleEl = document.getElementById('sidebarUserRole');
          if (nameEl && nextProfile.fullName) nameEl.textContent = nextProfile.fullName;
          if (roleEl && nextProfile.title) roleEl.textContent = nextProfile.title;
        }}
        onEditAvatar={() => {
          setEditProfileOpen(false);
          setStudioOpen(true);
        }}
        onSignOut={() => {
          const logoutBtn = document.getElementById('logoutBtn');
          if (logoutBtn) logoutBtn.click();
        }}
      />
    </>
  );
}
