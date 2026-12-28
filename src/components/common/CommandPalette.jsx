import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Compass,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  SunMoon,
  Trees,
  TrendingUp,
  UserRound,
  Users
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.jsx';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut
} from '../ui/command.jsx';

function normalizeRole(role) {
  const r = String(role || '').toLowerCase();
  if (r.includes('dean')) return 'dean';
  if (r.includes('student')) return 'student';
  return 'mentor';
}

function EyeMarkIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" />
      <rect x="7.2" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)" />
      <rect x="13.4" y="8" width="3.4" height="8" rx="1.7" fill="var(--background-primary, #171717)" />
    </svg>
  );
}

export default function CommandPalette() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [students, setStudents] = useState([]);

  const role = normalizeRole(user?.role);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };

    const onTriggerClick = (e) => {
      const btn = e.target?.closest?.('#topbarCommandTrigger');
      if (btn) {
        e.preventDefault();
        setOpen(true);
      }
    };

    const onOpenCustom = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onTriggerClick);
    window.addEventListener('menty:open-command-palette', onOpenCustom);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onTriggerClick);
      window.removeEventListener('menty:open-command-palette', onOpenCustom);
    };
  }, [open]);

  useEffect(() => {
    if (!open || role === 'student' || students.length > 0) return;
    fetch('/api/students')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.students)
          ? data.students
          : Array.isArray(data)
            ? data
            : [];
        if (list.length > 0) setStudents(list);
      })
      .catch(() => {});
  }, [open, role, students.length]);

  if (!open) return null;

  function runAndClose(fn) {
    setOpen(false);
    fn();
  }

  function clickSelector(selector) {
    document.querySelector(selector)?.click();
  }

  const mentorPages = [
    { label: 'Dashboard Overview', icon: LayoutDashboard, action: () => navigate('/mentor') },
    { label: 'My Students', icon: Users, action: () => navigate('/mentor/students') },
    { label: 'Meetings', icon: Calendar, action: () => navigate('/mentor/meetings') },
    { label: 'Calendar & Reminders', icon: Calendar, action: () => navigate('/mentor/calendar') },
    { label: 'Insights & Cohort Comparison', icon: TrendingUp, action: () => navigate('/mentor/insights') },
    { label: 'Messages', icon: MessageSquare, action: () => navigate('/mentor/messages') },
    { label: 'Intervention Centre', icon: ShieldAlert, action: () => clickSelector('[data-mentor-page="interventions"]') },
    { label: 'Compliance Summary', icon: ShieldCheck, action: () => clickSelector('[data-mentor-page="compliance"]') }
  ];

  const studentPages = [
    { label: 'Overview', icon: LayoutDashboard, action: () => navigate('/student') },
    { label: 'My Academics', icon: GraduationCap, action: () => navigate('/student/academics') },
    { label: 'Productivity & Focus', icon: Trees, action: () => navigate('/student/productivity') },
    { label: 'Campus Life', icon: Compass, action: () => navigate('/student/campus') },
    { label: 'Messages', icon: MessageSquare, action: () => navigate('/student/messages') },
    { label: 'Calendar & Reminders', icon: Calendar, action: () => navigate('/student/calendar') }
  ];

  const deanPages = [
    { label: "Dean's Dashboard", icon: LayoutDashboard, action: () => navigate('/dean') },
    { label: 'Calendar & Reminders', icon: Calendar, action: () => navigate('/dean/calendar') },
    { label: 'Performance Analytics', icon: TrendingUp, action: () => clickSelector('[data-dean-page="analytics"]') }
  ];

  const pages = role === 'dean' ? deanPages : role === 'student' ? studentPages : mentorPages;

  return createPortal(
    <div
      className="menty-cmd-backdrop"
      data-translucent=""
      role="presentation"
      style={{ background: 'var(--background-overlay)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        className="menty-cmd-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        style={{
          background: 'var(--modal-background)',
          borderColor: 'var(--border-primary)',
          borderRadius: 'var(--radius-card)',
          boxShadow: 'var(--shadow-modal)'
        }}
      >
        <Command label="Command Menu">
          <CommandInput autoFocus placeholder="Jump to a page, mentee, or action..." />
          <CommandList>
            <CommandEmpty>No matching pages, students, or actions.</CommandEmpty>

            <CommandGroup heading="Navigation">
              {pages.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.label}
                    value={item.label}
                    style={{ borderRadius: 'var(--radius-control)' }}
                    onSelect={() => runAndClose(item.action)}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Quick Actions">
              <CommandItem
                value="Ask Menty Co-Pilot"
                style={{ borderRadius: 'var(--radius-control)' }}
                onSelect={() =>
                  runAndClose(() =>
                    clickSelector('[data-open-assistant], [data-mentor-page="ai-copilot"]')
                  )
                }
              >
                <EyeMarkIcon size={15} />
                <span>Ask Menty Co-Pilot</span>
                <CommandShortcut style={{ fontFamily: 'var(--font-mono)' }}>CP</CommandShortcut>
              </CommandItem>
              <CommandItem
                value="Toggle Light Dark Theme"
                style={{ borderRadius: 'var(--radius-control)' }}
                onSelect={() =>
                  runAndClose(() => {
                    const cb = document.getElementById('themeToggleCheckbox');
                    if (cb) cb.click();
                  })
                }
              >
                <SunMoon size={15} />
                <span>Toggle Light / Dark Theme</span>
              </CommandItem>
              {role !== 'student' && (
                <>
                  <CommandItem
                    value="AI Risk Radar"
                    style={{ borderRadius: 'var(--radius-control)' }}
                    onSelect={() => runAndClose(() => clickSelector('#topbarRiskRadarBtn'))}
                  >
                    <Radar size={15} />
                    <span>Open AI Risk Radar</span>
                  </CommandItem>
                  <CommandItem
                    value="Policy Vault"
                    style={{ borderRadius: 'var(--radius-control)' }}
                    onSelect={() => runAndClose(() => clickSelector('#topbarKnowledgeVaultBtn'))}
                  >
                    <BookOpen size={15} />
                    <span>Open Policy Vault</span>
                  </CommandItem>
                </>
              )}
            </CommandGroup>

            {role !== 'student' && students.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Mentees">
                  {students.slice(0, 15).map((s) => (
                    <CommandItem
                      key={s.id}
                      value={`${s.name} ${s.rollNo || ''} ${s.course || ''}`}
                      style={{ borderRadius: 'var(--radius-control)' }}
                      onSelect={() =>
                        runAndClose(() => {
                          navigate('/mentor');
                          setTimeout(() => {
                            const input = document.getElementById('topbarSearchInput');
                            if (input) {
                              input.value = s.name;
                              input.dispatchEvent(new Event('input', { bubbles: true }));
                              const clearBtn = document.getElementById('topbarSearchClear');
                              if (clearBtn) clearBtn.hidden = false;
                            }
                          }, 60);
                        })
                      }
                    >
                      <UserRound size={15} />
                      <span>{s.name}</span>
                      <CommandShortcut className="tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
                        {s.rollNo || ''} · {s.attendanceHistory?.[s.attendanceHistory.length - 1]?.pct ?? s.attendance?.[s.attendance.length - 1] ?? '--'}%
                      </CommandShortcut>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </div>
    </div>,
    document.body
  );
}
