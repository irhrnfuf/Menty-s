import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import CharacterAvatarSvg from '../common/CharacterAvatarSvg.jsx';
import { useStudentAvatar } from '../../hooks/useStudentAvatar.js';
import { DEFAULT_AVATAR_CONFIG } from '../common/avatarTraits.js';
import './roster-panel.css';

// Distinct, gender-matched character presets using real avatarTraits.js IDs (zero purple)
const FEMALE_STUDENT_AVATARS = [
  {
    ...DEFAULT_AVATAR_CONFIG,
    gender: 'feminine',
    skin: 'warm',
    hair: 'waves',
    hairColor: 'auburn',
    headwear: 'headband',
    expression: 'smile',
    accessory: 'round-glasses',
    outfit: 'hoodie',
    outfitColor: 'sage',
    backdrop: 'emerald',
    ring: 'none'
  },
  {
    ...DEFAULT_AVATAR_CONFIG,
    gender: 'feminine',
    skin: 'caramel',
    hair: 'bun',
    hairColor: 'espresso',
    expression: 'wink',
    accessory: 'studs',
    outfit: 'collared',
    outfitColor: 'coral',
    backdrop: 'sunset',
    ring: 'none'
  },
  {
    ...DEFAULT_AVATAR_CONFIG,
    gender: 'feminine',
    skin: 'porcelain',
    hair: 'curly',
    hairColor: 'chestnut',
    expression: 'calm',
    accessory: 'bold-frames',
    outfit: 'hoodie',
    outfitColor: 'stone',
    backdrop: 'emerald',
    ring: 'none'
  }
];

const MALE_STUDENT_AVATARS = [
  {
    ...DEFAULT_AVATAR_CONFIG,
    gender: 'masculine',
    skin: 'peach',
    hair: 'quiff',
    hairColor: 'obsidian',
    facialHair: 'stubble',
    expression: 'grin',
    accessory: 'headphones',
    outfit: 'varsity',
    outfitColor: 'amber',
    backdrop: 'gold',
    ring: 'none'
  },
  {
    ...DEFAULT_AVATAR_CONFIG,
    gender: 'masculine',
    skin: 'chestnut',
    hair: 'fade',
    hairColor: 'obsidian',
    facialHair: 'mustache',
    headwear: 'beanie',
    expression: 'focused',
    accessory: 'browline',
    outfit: 'crewneck',
    outfitColor: 'charcoal',
    backdrop: 'obsidian',
    ring: 'none'
  },
  {
    ...DEFAULT_AVATAR_CONFIG,
    gender: 'masculine',
    skin: 'espresso',
    hair: 'parted',
    hairColor: 'obsidian',
    facialHair: 'beard',
    expression: 'smile',
    accessory: 'aviators',
    outfit: 'varsity',
    outfitColor: 'coral',
    backdrop: 'sunset',
    ring: 'none'
  }
];

const CUSTOM_STUDENT_AVATARS = [...FEMALE_STUDENT_AVATARS, ...MALE_STUDENT_AVATARS];

const FEMALE_FIRST_NAMES = new Set([
  'meera', 'priya', 'ananya', 'sara', 'sarah', 'divya', 'kavya', 'neha', 'isha',
  'pooja', 'riya', 'aditi', 'sneha', 'tanvi', 'nisha', 'shreya', 'aisha', 'maya',
  'diya', 'lakshmi', 'naina', 'shruti', 'kriti', 'tanya', 'simran', 'deepika', 'deepa',
  'bhavna', 'harini', 'swati', 'keerti', 'nandini', 'zara', 'ira', 'myra',
  'navya', 'saanvi', 'kiara', 'avani', 'nidhi', 'anjali', 'pallavi', 'radha',
  'meghna', 'ishaani', 'ishani', 'aanya', 'anushka', 'vidya', 'preeti', 'sonali'
]);

const MALE_FIRST_NAMES = new Set([
  'arjun', 'rohan', 'kabir', 'aarav', 'aakash', 'akash', 'vikram', 'karan',
  'rahul', 'sid', 'siddharth', 'aditya', 'varun', 'nikhil', 'dev', 'harsh',
  'ravi', 'amit', 'deepak', 'kunal', 'mohit', 'prakash', 'raj', 'sameer',
  'tarun', 'yash', 'vivek', 'sanjay', 'manish', 'aniket', 'dhruv', 'pranav',
  'vihan', 'vihaan', 'reyansh', 'krish', 'ishaan', 'ayaan', 'shaan', 'aryan',
  'abhishek', 'gaurav', 'suresh', 'ramesh', 'johan', 'david', 'daniel', 'mark', 'omkar'
]);

function inferAvatarGender(studentName = '') {
  const first = String(studentName || '')
    .replace(/^(prof\.?|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim()
    .toLowerCase()
    .split(/\s+/)[0] || '';
  if (FEMALE_FIRST_NAMES.has(first)) return 'feminine';
  if (MALE_FIRST_NAMES.has(first)) return 'masculine';
  if (/(a|i|ya|ika|ini|ita|ee)$/i.test(first) && first.length > 2) return 'feminine';
  return 'masculine';
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function readSavedAvatar(studentId) {
  if (!studentId) return null;
  try {
    const raw =
      localStorage.getItem(`menty_student_avatar:${studentId}`) ||
      localStorage.getItem(`menty_student_avatar_v1:${studentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_AVATAR_CONFIG, ...parsed } : null;
  } catch {
    return null;
  }
}

function readMeeraSavedAvatar(rowStudentId) {
  const portalStudentId =
    typeof document !== 'undefined'
      ? document.getElementById('studentAvatarMount')?.dataset?.studentId || ''
      : '';
  const candidates = [rowStudentId, portalStudentId, 'meera-nair'].filter(Boolean);
  for (const id of candidates) {
    const saved = readSavedAvatar(id);
    if (saved) return saved;
  }
  // Fallback: scan any cached student avatar key whose value looks customized
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('menty_student_avatar:')) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { ...DEFAULT_AVATAR_CONFIG, ...parsed };
          }
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function getStudentAvatarConfig(studentId, studentName = '', meeraSynced = null, meeraFallback = null) {
  const lower = String(studentName || '').toLowerCase();
  const isMeera = lower.includes('meera');
  const saved = readSavedAvatar(studentId);
  if (isMeera) {
    return meeraSynced || readMeeraSavedAvatar(studentId) || meeraFallback || FEMALE_STUDENT_AVATARS[0];
  }
  if (saved) return saved;
  const pool = inferAvatarGender(studentName) === 'feminine' ? FEMALE_STUDENT_AVATARS : MALE_STUDENT_AVATARS;
  return pool[hashString(studentId || lower) % pool.length];
}

export default function RosterStudentAvatars() {
  const [mounts, setMounts] = useState([]);
  const [meeraSynced, setMeeraSynced] = useState(null);
  const { avatar: meeraFallback } = useStudentAvatar(null);

  useEffect(() => {
    const syncMounts = () => {
      const nodes = Array.from(
        document.querySelectorAll(
          '#insightsPredictiveTableBody .rp-avatar-mount, #activeMenteesRosterList .cd-avatar-mount, #cohortDetailPane .cd-avatar-mount'
        )
      );
      setMounts((prev) => {
        if (prev.length === nodes.length && prev.every((el, idx) => el === nodes[idx])) {
          return prev;
        }
        return nodes;
      });
    };

    syncMounts();
    const observer = new MutationObserver(syncMounts);
    const targets = [
      document.getElementById('insightsPredictiveTableBody'),
      document.getElementById('activeMenteesRosterList'),
      document.getElementById('cohortDetailPane')
    ].filter(Boolean);
    targets.forEach((node) => observer.observe(node, { childList: true, subtree: true }));
    const timer = setInterval(syncMounts, 400);

    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  // Fetch Meera Nair's backend-saved avatar when her row mounts
  useEffect(() => {
    const meeraNode = mounts.find((el) =>
      (el.dataset.studentName || '').toLowerCase().includes('meera')
    );
    const id = meeraNode?.dataset?.studentId;
    if (!id) return undefined;
    let active = true;
    fetch(`/api/students/${encodeURIComponent(id)}/avatar`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.success || !data.avatar) return;
        const merged = { ...DEFAULT_AVATAR_CONFIG, ...data.avatar };
        setMeeraSynced(merged);
        try {
          localStorage.setItem(`menty_student_avatar:${id}`, JSON.stringify(merged));
        } catch {
          // Ignore quota errors
        }
      })
      .catch(() => {
        // Keep cached avatar offline
      });
    return () => {
      active = false;
    };
  }, [mounts]);

  if (mounts.length === 0) return null;

  return mounts.map((el) => {
    const studentId = el.dataset.studentId || '';
    const studentName = (el.dataset.studentName || '').toLowerCase();
    const isMeera = studentName.includes('meera');
    const saved = readSavedAvatar(studentId);
    const config = getStudentAvatarConfig(studentId, el.dataset.studentName || '', meeraSynced, meeraFallback);

    // Clear fallback initials once the custom SVG mounts
    if (el.dataset.avatarReady !== 'true') {
      el.dataset.avatarReady = 'true';
      el.textContent = '';
    }

    const containerScope = el.closest('#cohortDetailPane')
      ? 'detail'
      : el.closest('#activeMenteesRosterList')
        ? 'roster'
        : 'insights';

    return createPortal(
      <span className="rp-avatar-svg-wrap">
        <CharacterAvatarSvg
          config={config}
          className="rp-avatar-svg"
          shape={el.classList.contains('cd-avatar-mount') ? 'square' : 'circle'}
        />
      </span>,
      el,
      `${containerScope}:${studentId || studentName}`
    );
  });
}
