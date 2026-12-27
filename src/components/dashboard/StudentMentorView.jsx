import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarPlus,
  Check,
  Clock,
  Copy,
  Mail,
  MapPin,
  MessageSquare,
  Video,
  X
} from 'lucide-react';
import './student-mentor-view.css';

const TIME_SLOTS = [
  { value: '10:00 AM', label: '10:00 AM · Special slot (10 min)' },
  { value: '02:30 PM', label: '02:30 PM (10 min)' },
  { value: '03:15 PM', label: '03:15 PM (10 min)' },
  { value: '04:00 PM', label: '04:00 PM (10 min)' }
];

function getDefaultIsoDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function formatShortDate(iso) {
  if (!iso) return 'Upcoming';
  const parsed = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function parseMentorFromDom() {
  const rawName = document.getElementById('studentMentorName')?.textContent?.trim() || 'Prof. Arjun Kumar';
  const rawInitials = document.getElementById('studentMentorAvatar')?.textContent?.trim() || 'AK';
  const rawDeptLine = document.getElementById('studentMentorDept')?.textContent?.trim() || '';
  const rawHoursLine = document.getElementById('studentMentorHours')?.textContent?.trim() || '';

  const deptParts = rawDeptLine.split('·').map((s) => s.trim());
  const department = deptParts[0] || 'Department of Computer Applications';
  const office = (deptParts[1] || 'Office: Cabin 204, Academic Block').replace(/^Office:\s*/i, '');

  const hoursParts = rawHoursLine.split('·').map((s) => s.trim());
  const hours = (hoursParts[0] || 'Consultation Hours: Mon – Thu, 2:00 PM – 4:00 PM').replace(
    /^Consultation Hours:\s*/i,
    ''
  );
  const email = hoursParts[1] || 'arjun.kumar@university.edu';

  return { name: rawName, initials: rawInitials, department, office, hours, email };
}

function parseTimeMinutes(timeStr = '') {
  const m = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!m) return Number.MAX_SAFE_INTEGER;
  let hours = Number(m[1]);
  const minutes = Number(m[2]);
  const period = m[3]?.toUpperCase();
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function getMeetingSortKey(meeting) {
  const mins = parseTimeMinutes(meeting?.time);
  const rawDate = String(meeting?.isoDate || meeting?.date || '').trim();
  if (!rawDate) {
    // No date metadata: sort purely by time-of-day, earliest first
    return { hasDate: 1, dateMs: 0, mins };
  }
  const parsed = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? `${rawDate}T00:00:00` : `${rawDate} ${new Date().getFullYear()}`
  );
  if (Number.isNaN(parsed.getTime())) {
    return { hasDate: 1, dateMs: 0, mins };
  }
  return { hasDate: 0, dateMs: parsed.getTime(), mins };
}

function sortMeetingsChronologically(list) {
  return [...list].sort((a, b) => {
    const ka = getMeetingSortKey(a);
    const kb = getMeetingSortKey(b);
    if (ka.hasDate !== kb.hasDate) return ka.hasDate - kb.hasDate;
    if (ka.dateMs !== kb.dateMs) return ka.dateMs - kb.dateMs;
    return ka.mins - kb.mins;
  });
}

function parseMeetingsFromDom() {
  const listEl = document.getElementById('studentMentorMeetingList');
  if (!listEl) return [];
  const items = Array.from(listEl.querySelectorAll('.hub-priority-item'));
  const parsed = items.map((el, idx) => {
    const timeEl = el.querySelector('.p-item-left > div:first-child');
    const titleEl = el.querySelector('.p-item-text strong');
    const subEl = el.querySelector('.p-item-text p');
    const statusEl = el.querySelector('.sched-status-text');
    const isoDate = el.getAttribute('data-meeting-date') || '';
    return {
      id: `dom-mtg-${idx}`,
      isoDate,
      date: isoDate ? formatShortDate(isoDate) : '',
      time: timeEl?.textContent?.trim() || '02:30 PM',
      title: titleEl?.textContent?.trim() || '1-on-1 Mentoring',
      subtitle: subEl?.textContent?.trim() || 'With Prof. Arjun Kumar · online',
      status: statusEl?.textContent?.trim() || 'Scheduled'
    };
  });
  return sortMeetingsChronologically(parsed);
}

function parseNotesFromDom() {
  const notesEl = document.getElementById('studentMentorNotesList');
  if (!notesEl) return [];
  const items = Array.from(notesEl.querySelectorAll('.hub-priority-item'));
  return items.map((el, idx) => {
    const head = el.querySelector('strong')?.textContent?.trim() || 'Faculty Mentor';
    const [author, date] = head.split('·').map((s) => s.trim());
    const text = el.querySelector('p')?.textContent?.trim() || '';
    return {
      id: `dom-note-${idx}`,
      author: author || 'Faculty Mentor',
      date: date || '',
      text
    };
  });
}

function parseLiveSyncFromDom() {
  const btn = document.getElementById('studentJoinLiveSyncBtn');
  if (!btn) return null;
  const banner = btn.closest('.student-live-sync-banner');
  return {
    roomId: btn.getAttribute('data-room-id') || '',
    subtitle: banner?.querySelector('small')?.textContent?.trim() || 'Your mentor is waiting in the meeting room'
  };
}

export default function StudentMentorView() {
  const [slotHost, setSlotHost] = useState(null);

  const [mentor, setMentor] = useState(() => parseMentorFromDom());
  const [meetings, setMeetings] = useState([]);
  const [notes, setNotes] = useState([]);
  const [liveSync, setLiveSync] = useState(null);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookDate, setBookDate] = useState(getDefaultIsoDate);
  const [bookTime, setBookTime] = useState('02:30 PM');
  const [bookMode, setBookMode] = useState('online');
  const [bookAgenda, setBookAgenda] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [confirmBanner, setConfirmBanner] = useState(null);

  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    const sync = () => {
      const panel = document.getElementById('hubPanelMentor');
      if (!panel) {
        setSlotHost(null);
        return;
      }

      panel.classList.add('has-mentor-editorial');

      let slot = panel.querySelector('.sm-view-slot');
      if (!slot) {
        slot = document.createElement('div');
        slot.className = 'sm-view-slot';
        panel.prepend(slot);
      }
      setSlotHost((prev) => (prev === slot ? prev : slot));

      if (!panel.hidden && panel.offsetParent !== null) {
        setMentor(parseMentorFromDom());
        setMeetings(parseMeetingsFromDom());
        setNotes(parseNotesFromDom());
        setLiveSync(parseLiveSyncFromDom());
      }
    };

    sync();
    const id = window.setInterval(sync, 450);
    return () => {
      window.clearInterval(id);
      document.getElementById('hubPanelMentor')?.classList.remove('has-mentor-editorial');
    };
  }, []);

  useEffect(() => () => window.clearTimeout(copyTimerRef.current), []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(mentor.email);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setCopiedEmail(true);
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const handleOpenChat = () => {
    window.dispatchEvent(
      new CustomEvent('menty:open-student-chat', {
        detail: { mentorName: mentor.name }
      })
    );
  };

  const handleJoinLive = () => {
    if (liveSync?.roomId && typeof window.joinVirtualRoomAsStudent === 'function') {
      window.joinVirtualRoomAsStudent(liveSync.roomId);
    }
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const agenda = bookAgenda.trim() || 'Attendance & Academic Check-in';

    try {
      const apiBase = window.__mentyApiBase || '';
      const res = await fetch(`${apiBase}/api/student/meetings/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          preferredDate: bookDate,
          preferredTime: bookTime,
          agenda,
          mode: bookMode
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setMeetings((prev) =>
          sortMeetingsChronologically([
            ...prev,
            {
              id: `new-${Date.now()}`,
              isoDate: bookDate,
              date: formatShortDate(bookDate),
              time: bookTime,
              title: agenda,
              subtitle: `With ${mentor.name} · ${bookMode === 'online' ? 'Online' : 'In-Person'}`,
              status: 'Scheduled'
            }
          ])
        );
        setConfirmBanner(`Check-in requested for ${formatShortDate(bookDate)} at ${bookTime}.`);
        setBookAgenda('');
        setBookingOpen(false);
        window.dispatchEvent(new CustomEvent('menty:calendar-updated'));
      } else {
        setFeedback({ type: 'error', text: data.message || 'Could not schedule this slot. Try another time.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while requesting check-in. Please retry.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined' || !slotHost) return null;

  const sessionCountLabel = `${String(meetings.length).padStart(2, '0')} session${meetings.length === 1 ? '' : 's'}`;

  return createPortal(
    <div className="sm-view" aria-label="My Mentor">
      <header className="sm-view-header">
        <h1 className="sm-view-headline">
          <span className="sm-view-headline-muted">My mentor, </span>
          <span>{mentor.name}.</span>
        </h1>
        <div className="sm-view-header-meta">
          <span>{mentor.hours}</span>
        </div>
      </header>

      <div className="sm-view-grid">
        {/* Left Sticky Rail */}
        <aside className="sm-view-rail" aria-label="Mentor contact details">
          <div className="sm-view-identity">
            <div className="sm-view-avatar" aria-hidden="true">
              {mentor.initials}
            </div>
            <div className="sm-view-identity-text">
              <h2 className="sm-view-name">{mentor.name}</h2>
              <p className="sm-view-dept">{mentor.department}</p>
            </div>
          </div>

          <div className="sm-view-meta-list">
            <div className="sm-view-meta-row">
              <div className="sm-view-meta-left">
                <MapPin size={14} className="sm-view-meta-icon" aria-hidden="true" />
                <div>
                  <span className="sm-view-meta-label">Office</span>
                  <span className="sm-view-meta-val">{mentor.office}</span>
                </div>
              </div>
            </div>

            <div className="sm-view-meta-row">
              <div className="sm-view-meta-left">
                <Clock size={14} className="sm-view-meta-icon" aria-hidden="true" />
                <div>
                  <span className="sm-view-meta-label">Consultation hours</span>
                  <span className="sm-view-meta-val">{mentor.hours}</span>
                </div>
              </div>
            </div>

            <div className="sm-view-meta-row">
              <div className="sm-view-meta-left">
                <Mail size={14} className="sm-view-meta-icon" aria-hidden="true" />
                <div>
                  <span className="sm-view-meta-label">Email</span>
                  <span className="sm-view-meta-val">{mentor.email}</span>
                </div>
              </div>
              <button
                type="button"
                className={`sm-view-copy-btn ${copiedEmail ? 'is-copied' : ''}`}
                onClick={handleCopyEmail}
                aria-label={copiedEmail ? 'Email copied' : 'Copy mentor email'}
                title={copiedEmail ? 'Copied' : 'Copy email'}
              >
                {copiedEmail ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div className="sm-view-actions">
            <button
              type="button"
              className="sm-view-btn is-primary"
              onClick={() => {
                setBookingOpen((prev) => !prev);
                setFeedback(null);
              }}
              aria-expanded={bookingOpen}
            >
              <CalendarPlus size={15} aria-hidden="true" />
              <span>{bookingOpen ? 'Hide Booking Form' : 'Book 1-on-1 Check-in'}</span>
            </button>
            <button type="button" className="sm-view-btn is-ghost" onClick={handleOpenChat}>
              <MessageSquare size={15} aria-hidden="true" />
              <span>Open Direct Chat</span>
            </button>
          </div>
        </aside>

        {/* Right Content Rail */}
        <div className="sm-view-main">
          {liveSync && (
            <div className="sm-view-live">
              <div>
                <strong>Live quick sync in progress</strong>
                <small>{liveSync.subtitle}</small>
              </div>
              <button type="button" className="sm-view-btn is-primary" onClick={handleJoinLive}>
                <Video size={14} aria-hidden="true" />
                <span>Join</span>
              </button>
            </div>
          )}

          {confirmBanner && (
            <div className="sm-view-toast" role="status">
              <span>{confirmBanner}</span>
              <button
                type="button"
                className="sm-view-icon-close"
                onClick={() => setConfirmBanner(null)}
                aria-label="Dismiss confirmation"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Animated Booking Sheet */}
          <div className={`sm-view-drawer-shell ${bookingOpen ? 'is-open' : ''}`} aria-hidden={!bookingOpen}>
            <div className="sm-view-drawer-inner">
              <form className="sm-view-booking" onSubmit={handleSubmitBooking}>
                <div className="sm-view-booking-head">
                  <div>
                    <h3 className="sm-view-booking-title">Request a 10-minute check-in</h3>
                    <p className="sm-view-booking-sub">
                      Standard consultation window: {mentor.hours}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="sm-view-icon-close"
                    onClick={() => setBookingOpen(false)}
                    aria-label="Close booking form"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="sm-view-form-grid">
                  <div className="sm-view-field">
                    <label htmlFor="smViewDate">Date</label>
                    <input
                      id="smViewDate"
                      type="date"
                      className="sm-view-input"
                      value={bookDate}
                      onChange={(e) => setBookDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="sm-view-field">
                    <label htmlFor="smViewTime">Time slot</label>
                    <select
                      id="smViewTime"
                      className="sm-view-input"
                      value={bookTime}
                      onChange={(e) => setBookTime(e.target.value)}
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm-view-field">
                    <label htmlFor="smViewMode">Mode</label>
                    <select
                      id="smViewMode"
                      className="sm-view-input"
                      value={bookMode}
                      onChange={(e) => setBookMode(e.target.value)}
                    >
                      <option value="online">Online (10-min sync)</option>
                      <option value="in-person">In-Person ({mentor.office.split(',')[0]})</option>
                    </select>
                  </div>

                  <div className="sm-view-field is-full">
                    <label htmlFor="smViewAgenda">Topic or agenda</label>
                    <input
                      id="smViewAgenda"
                      type="text"
                      className="sm-view-input"
                      placeholder="e.g. Lab attendance & 75% recovery plan"
                      value={bookAgenda}
                      onChange={(e) => setBookAgenda(e.target.value)}
                    />
                  </div>
                </div>

                <div className="sm-view-booking-foot">
                  <span
                    className={`sm-view-feedback ${
                      feedback?.type === 'error'
                        ? 'is-error'
                        : feedback?.type === 'success'
                          ? 'is-success'
                          : ''
                    }`}
                  >
                    {feedback?.text || 'Your mentor receives an instant notification.'}
                  </span>
                  <div className="sm-view-foot-btns">
                    <button
                      type="button"
                      className="sm-view-btn is-ghost"
                      onClick={() => setBookingOpen(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="sm-view-btn is-primary" disabled={submitting}>
                      {submitting ? 'Requesting…' : 'Request Check-in'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* Check-ins Timeline */}
          <section className="sm-view-section" aria-labelledby="smViewSessionsHeading">
            <div className="sm-view-section-head">
              <h2 className="sm-view-section-title" id="smViewSessionsHeading">
                My 1-on-1 check-ins
              </h2>
              <span className="sm-view-count">{sessionCountLabel}</span>
            </div>

            <div className="sm-view-list">
              {meetings.length === 0 ? (
                <div className="sm-view-empty">
                  <span>No 1-on-1 check-ins scheduled yet.</span>
                  <button
                    type="button"
                    className="sm-view-empty-link"
                    onClick={() => setBookingOpen(true)}
                  >
                    Request your first slot
                  </button>
                </div>
              ) : (
                meetings.map((m) => {
                  const isPast = /completed|done|cancelled/i.test(m.status);
                  return (
                    <div key={m.id} className="sm-view-row">
                      <div className="sm-view-when">
                        <span className="sm-view-date">{m.date || 'Scheduled'}</span>
                        <span className="sm-view-time">{m.time}</span>
                      </div>
                      <div className="sm-view-row-body">
                        <p className="sm-view-row-title">{m.title}</p>
                        <p className="sm-view-row-sub">{m.subtitle}</p>
                      </div>
                      <span className={`sm-view-status ${isPast ? 'is-past' : ''}`}>
                        {m.status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Shared Notes & Follow-ups */}
          <section className="sm-view-section" aria-labelledby="smViewNotesHeading">
            <div className="sm-view-section-head">
              <h2 className="sm-view-section-title" id="smViewNotesHeading">
                Shared notes &amp; follow-ups
              </h2>
              <span className="sm-view-count">
                {notes.length > 0 ? `${String(notes.length).padStart(2, '0')} notes` : '—'}
              </span>
            </div>

            <div className="sm-view-list">
              {notes.length === 0 ? (
                <div className="sm-view-empty">
                  <span>Notes and agreed action items from your check-ins will appear here.</span>
                </div>
              ) : (
                notes.map((n) => (
                  <article key={n.id} className="sm-view-note">
                    <div className="sm-view-note-head">
                      <span className="sm-view-note-author">{n.author}</span>
                      {n.date && <span className="sm-view-note-date">{n.date}</span>}
                    </div>
                    <p className="sm-view-note-text">{n.text}</p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>,
    slotHost
  );
}
