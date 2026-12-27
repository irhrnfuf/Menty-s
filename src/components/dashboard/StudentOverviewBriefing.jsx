import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import './student-overview-briefing.css';

const TELEMETRY = [
  { idx: '01', label: 'OVERALL', value: '62%', note: 'Min 75% required', danger: true, action: 'academics', hint: 'Open Academics & Attendance' },
  { idx: '02', label: 'SHORTFALL', value: '-13%', note: 'Below threshold', danger: true, action: 'services', hint: 'Open Form 4B & Condonation' },
  { idx: '03', label: 'OPEN TASKS', value: '03', note: '6 of 9 done', danger: false, action: 'tasks', hint: 'Open Tasks' },
  { idx: '04', label: 'NEXT CLASS', value: '11:15', note: 'Computing Ctr 2', danger: false, action: 'calendar', hint: 'Open Calendar' }
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning, Meera.';
  if (hour < 17) return 'Good afternoon, Meera.';
  return 'Good evening, Meera.';
}

export default function StudentOverviewBriefing() {
  const navigate = useNavigate();
  const [briefHost, setBriefHost] = useState(null);

  const handleCellClick = (action) => {
    if (action === 'academics') {
      document.getElementById('btnForecastAttendanceAction')?.click();
      return;
    }
    if (action === 'services') {
      document.getElementById('btnQuickCondonationAction')?.click();
      return;
    }
    if (action === 'tasks') {
      navigate('/student/tasks');
      return;
    }
    if (action === 'calendar') {
      navigate('/student/calendar');
    }
  };

  useEffect(() => {
    const syncHost = () => {
      const panel = document.getElementById('hubPanelHome');
      if (!panel) {
        setBriefHost(null);
        return;
      }
      let slot = panel.querySelector('.so-brief-slot');
      if (!slot) {
        slot = document.createElement('div');
        slot.className = 'so-brief-slot';
        panel.prepend(slot);
      }
      setBriefHost((prev) => (prev === slot ? prev : slot));
    };
    syncHost();
    const id = setInterval(syncHost, 400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const portal = document.getElementById('student-portal');
    const searchInput = document.getElementById('topbarSearchInput');
    const prevPlaceholder = searchInput?.getAttribute('placeholder') || '';
    const prevLabel = searchInput?.getAttribute('aria-label') || '';

    if (portal) portal.classList.add('has-student-brief');
    const isStudentPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/student');
    if (searchInput && isStudentPath) {
      searchInput.setAttribute('placeholder', 'Search courses, tasks...');
      searchInput.setAttribute('aria-label', 'Search courses and tasks');
    }
    const taskStack = document.querySelector('#student-portal .mw-check-stack');
    if (taskStack) taskStack.scrollTop = 0;

    return () => {
      if (portal) portal.classList.remove('has-student-brief');
      if (searchInput && prevPlaceholder) {
        searchInput.setAttribute('placeholder', prevPlaceholder);
        searchInput.setAttribute('aria-label', prevLabel);
      }
    };
  }, [briefHost]);

  if (typeof document === 'undefined' || !briefHost) return null;

  return createPortal(
    <section className="so-brief menty-reg-frame" aria-label="Student briefing">
      <div className="so-brief-head-row">
        <h1 className="so-brief-headline">
          <span className="menty-two-tone-muted">{getGreeting()} </span>
          <span>Attendance is 62% — 13 points below exam eligibility.</span>
        </h1>
        <div className="so-brief-actions">
          <button
            type="button"
            className="so-brief-btn is-primary"
            onClick={() => document.getElementById('btnQuickCondonationAction')?.click()}
          >
            Submit Form 4B
          </button>
          <button
            type="button"
            className="so-brief-btn is-ghost"
            onClick={() => document.getElementById('btnForecastAttendanceAction')?.click()}
          >
            Recovery Plan
          </button>
        </div>
      </div>

      <div className="so-brief-telemetry">
        {TELEMETRY.map((item) => (
          <button
            key={item.idx}
            type="button"
            className="so-brief-cell"
            onClick={() => handleCellClick(item.action)}
            aria-label={`${item.label}: ${item.value} (${item.note}). ${item.hint}`}
            title={item.hint}
          >
            <div className="so-brief-cell-head">
              <span className="so-brief-label">{item.label}</span>
              <span className="so-brief-idx-wrap" aria-hidden="true">
                <span className="so-brief-idx">{item.idx}</span>
                <span className="so-brief-arrow">↗</span>
              </span>
            </div>
            <div className="so-brief-val-row">
              <span className={`so-brief-val ${item.danger ? 'is-danger' : ''}`}>
                {item.value}
              </span>
              <span className={`so-brief-note ${item.danger ? 'is-danger' : ''}`}>
                {item.note}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>,
    briefHost
  );
}
