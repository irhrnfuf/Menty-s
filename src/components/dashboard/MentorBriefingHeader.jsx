import { useEffect, useState } from 'react';
import './mentor-briefing.css';

function getGreetingPrefix(firstName = 'Arjun') {
  const hour = new Date().getHours();
  if (hour < 12) return `Good morning, ${firstName}.`;
  if (hour < 17) return `Good afternoon, ${firstName}.`;
  return `Good evening, ${firstName}.`;
}

function pad2(n) {
  return String(Math.max(0, Number(n) || 0)).padStart(2, '0');
}

function readInitialMetrics() {
  if (typeof window !== 'undefined' && window.__mentyMentorMetrics) {
    return window.__mentyMentorMetrics;
  }
  return {
    mentorFirstName: 'Arjun',
    cohortCount: 0,
    onTrackCount: 0,
    avgAttendance: 0,
    delta: 0,
    attentionCount: 0,
    attentionNames: '',
    scheduledMeetings: 0,
    completedMeetings: 0,
    overdueMeetings: 0
  };
}

export default function MentorBriefingHeader() {
  const [metrics, setMetrics] = useState(readInitialMetrics);

  useEffect(() => {
    const sync = (event) => {
      const next = event?.detail || window.__mentyMentorMetrics;
      if (next) setMetrics({ ...next });
    };
    sync();
    window.addEventListener('menty:mentor-metrics', sync);
    return () => window.removeEventListener('menty:mentor-metrics', sync);
  }, []);

  const greeting = getGreetingPrefix(metrics.mentorFirstName || 'Arjun');
  const hasData = metrics.cohortCount > 0;
  const attentionCount = metrics.attentionCount || 0;

  const summaryLine = !hasData
    ? 'Loading cohort status...'
    : attentionCount === 0
      ? 'All mentees are on track today.'
      : attentionCount === 1
        ? '1 mentee needs a check-in today.'
        : `${attentionCount} mentees need a check-in today.`;

  const avgNote =
    metrics.delta === 0
      ? 'Min 65% floor'
      : `${metrics.delta > 0 ? '+' : ''}${metrics.delta}% vs prev wk`;

  const navigateTo = (route, scrollSelector) => {
    const link = document.querySelector(`a.nav-item[data-route="${route}"]`);
    if (link) {
      link.click();
    } else if (typeof window !== 'undefined') {
      window.location.hash = route.split('/').pop() || '';
    }
    if (scrollSelector) {
      window.setTimeout(() => {
        const target = document.querySelector(scrollSelector);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  };

  const items = [
    {
      idx: '01',
      label: 'COHORT',
      value: hasData ? pad2(metrics.cohortCount) : '--',
      note: hasData ? `${metrics.onTrackCount} on track` : 'Syncing',
      tone: '',
      actionLabel: 'View all mentees',
      onClick: () => navigateTo('/mentor/students')
    },
    {
      idx: '02',
      label: 'AVG ATTN',
      value: hasData ? `${metrics.avgAttendance}%` : '--',
      note: avgNote,
      tone: hasData && metrics.avgAttendance >= 75 ? 'is-ok' : '',
      actionLabel: 'Open attendance insights',
      onClick: () => navigateTo('/mentor/insights')
    },
    {
      idx: '03',
      label: 'CHECK-INS',
      value: hasData ? pad2(attentionCount) : '--',
      note: attentionCount > 0 ? metrics.attentionNames || 'Needs review' : 'All clear',
      tone: attentionCount > 0 ? 'is-warn' : 'is-ok',
      actionLabel: 'Jump to students to check in with',
      onClick: () => navigateTo('/mentor/insights', '.predictive-roster-panel')
    },
    {
      idx: '04',
      label: 'SESSIONS',
      value: hasData ? pad2(metrics.scheduledMeetings) : '--',
      note: hasData ? `${metrics.completedMeetings} done` : 'Scheduled',
      tone: '',
      actionLabel: 'Open calendar and sessions',
      onClick: () => navigateTo('/mentor/calendar')
    }
  ];

  return (
    <section
      className="mo-brief menty-reg-frame"
      aria-label="Cohort briefing summary"
    >
      <h1 className="mo-brief-headline">
        <span className="menty-two-tone-muted">{greeting} </span>
        <span>{summaryLine}</span>
      </h1>

      <div className="mo-brief-telemetry">
        {items.map((item) => (
          <button
            key={item.idx}
            type="button"
            className="mo-brief-cell"
            onClick={item.onClick}
            aria-label={`${item.label}: ${item.value}, ${item.note}. ${item.actionLabel}`}
          >
            <div className="mo-brief-cell-head">
              <span className="mo-brief-label">{item.label}</span>
              <span className="mo-brief-meta-right">
                <span className="mo-brief-idx">{item.idx}</span>
                <span className="mo-brief-arrow" aria-hidden="true">↗</span>
              </span>
            </div>
            <div className="mo-brief-val-row">
              <span className="mo-brief-val menty-tabular">{item.value}</span>
              <span className={`mo-brief-note ${item.tone}`}>{item.note}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
