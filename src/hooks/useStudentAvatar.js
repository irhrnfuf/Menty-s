import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_AVATAR_CONFIG } from '../components/common/avatarTraits.js';

function readCachedAvatar(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_AVATAR_CONFIG, ...parsed } : null;
  } catch {
    return null;
  }
}

function writeCachedAvatar(storageKey, config) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

function isLocalOnlyPersonaId(id) {
  return typeof id === 'string' && (id.startsWith('mentor-') || id.startsWith('dean-'));
}

export function useStudentAvatar(studentId) {
  const effectiveId = studentId || 'meera-nair';
  const storageKey = `menty_student_avatar:${effectiveId}`;

  const [avatar, setAvatar] = useState(() => readCachedAvatar(storageKey) || DEFAULT_AVATAR_CONFIG);
  const [saveStatus, setSaveStatus] = useState('idle');
  const debounceRef = useRef(null);
  const latestRef = useRef(avatar);

  useEffect(() => {
    latestRef.current = avatar;
  }, [avatar]);

  useEffect(() => {
    if (!studentId || isLocalOnlyPersonaId(studentId)) return undefined;
    let active = true;

    fetch(`/api/students/${encodeURIComponent(studentId)}/avatar`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data.avatar) return;
        const merged = { ...DEFAULT_AVATAR_CONFIG, ...data.avatar };
        setAvatar(merged);
        writeCachedAvatar(storageKey, merged);
      })
      .catch(() => {
        // Keep cached/default avatar when offline
      });

    return () => {
      active = false;
    };
  }, [studentId, storageKey]);

  const persistToBackend = useCallback(
    async (nextConfig) => {
      if (!studentId || isLocalOnlyPersonaId(studentId)) {
        setSaveStatus('saved');
        return;
      }
      setSaveStatus('saving');
      try {
        const res = await fetch(`/api/students/${encodeURIComponent(studentId)}/avatar`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ avatar: nextConfig })
        });
        if (!res.ok) throw new Error('Save failed');
        const data = await res.json();
        if (data?.success && data.avatar) {
          const synced = { ...DEFAULT_AVATAR_CONFIG, ...data.avatar };
          writeCachedAvatar(storageKey, synced);
        }
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    },
    [studentId, storageKey]
  );

  const updateAvatar = useCallback(
    (patchOrFn) => {
      setAvatar((prev) => {
        const next =
          typeof patchOrFn === 'function'
            ? { ...DEFAULT_AVATAR_CONFIG, ...patchOrFn(prev) }
            : { ...prev, ...patchOrFn };
        latestRef.current = next;
        writeCachedAvatar(storageKey, next);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          persistToBackend(latestRef.current);
        }, 220);
        return next;
      });
    },
    [persistToBackend, storageKey]
  );

  const resetAvatar = useCallback(() => {
    updateAvatar(DEFAULT_AVATAR_CONFIG);
  }, [updateAvatar]);

  const flushSave = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
      persistToBackend(latestRef.current);
    }
  }, [persistToBackend]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return { avatar, updateAvatar, resetAvatar, flushSave, saveStatus };
}
