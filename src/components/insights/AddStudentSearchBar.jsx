import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import CharacterAvatarSvg from '../common/CharacterAvatarSvg.jsx';
import { getStudentAvatarConfig } from './RosterStudentAvatars.jsx';
import './add-student-search.css';

function getLatestPct(student) {
  const hist = student?.attendanceHistory || [];
  if (hist.length > 0 && typeof hist[hist.length - 1]?.pct === 'number') {
    return Math.round(hist[hist.length - 1].pct);
  }
  if (typeof student?.attendance === 'number') return Math.round(student.attendance);
  return 0;
}

function getPctTone(pct) {
  if (pct < 65) return 'is-danger';
  if (pct < 75) return 'is-warn';
  return '';
}

export default function AddStudentSearchBar({
  availableStudents = [],
  disabled = false,
  onSelectStudent
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableStudents;
    return availableStudents.filter(
      (s) =>
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.roll || s.rollNo || '').toLowerCase().includes(q)
    );
  }, [availableStudents, query]);

  const handleOpen = () => {
    setOpen(true);
  };

  const handlePick = (id) => {
    onSelectStudent(id);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="asp-root" ref={rootRef}>
      <div className="asp-input-box">
        <Search size={13} className="asp-search-ic" />
        <input
          type="text"
          className="asp-input"
          disabled={disabled}
          value={query}
          onFocus={handleOpen}
          onClick={handleOpen}
          onChange={(e) => {
            setQuery(e.target.value);
            handleOpen();
          }}
          placeholder={disabled ? 'Max 4 selected' : 'Add student by name...'}
          aria-label="Add student by name"
          aria-expanded={open && !disabled}
        />
        {query && (
          <button
            type="button"
            className="asp-clear-btn"
            aria-label="Clear search"
            onClick={() => setQuery('')}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {open && !disabled && (
        <div
          className="asp-menu"
          role="listbox"
          aria-label="Available students"
        >
          <div className="asp-list">
            {filtered.length === 0 ? (
              <div className="asp-empty">No matching students</div>
            ) : (
              filtered.map((s) => {
                const pct = getLatestPct(s);
                const cfg = getStudentAvatarConfig(s.id, s.name);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="asp-item"
                    role="option"
                    aria-selected="false"
                    onClick={() => handlePick(s.id)}
                  >
                    <span className="asp-avatar" aria-hidden="true">
                      <CharacterAvatarSvg config={cfg} />
                    </span>
                    <span className="asp-item-main">
                      <span className="asp-item-name">{s.name}</span>
                      <span className="asp-item-roll">{s.roll || s.rollNo || s.program || 'BCA'}</span>
                    </span>
                    <span className={`asp-item-pct ${getPctTone(pct)}`}>{pct}%</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
