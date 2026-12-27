'use client';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import {
  ArrowLeft,
  Calendar,
  Plus,
  Search,
  SquareCheck,
  Target,
  X
} from 'lucide-react';
import {
  computeTaskStats,
  useStudentProductivity
} from '../../hooks/useStudentProductivity.js';
import { useStudentAvatar } from '../../hooks/useStudentAvatar.js';
import ThemeToggleButton from '../../components/common/ThemeToggleButton.jsx';
import { TaskWidget } from '../../components/ui/task-widget.jsx';
import { getStudentAvatarConfig } from '../../components/insights/RosterStudentAvatars.jsx';
import { showUndoToast } from '../../utils/undoToast.js';

const DEFAULT_ASSIGNEES = [
  { id: 'student-1', name: 'Meera' },
  { id: 'arjun', name: 'Arjun' }
];

const TASK_VIEWS = [
  { id: 'all', label: 'All Tasks' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' }
];

export default function StudentTasksPage() {
  const navigate = useNavigate();
  const {
    subjectTasks,
    addSubjectTask,
    toggleSubjectSubtask,
    deleteSubjectTask,
    restoreSubjectTask
  } = useStudentProductivity();
  const { avatar: meeraAvatar } = useStudentAvatar('student-1');
  const { avatar: meeraFallback } = useStudentAvatar(null);

  const [view, setView] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('priority');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Academic');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('High');
  const [dueDate, setDueDate] = useState('2026-12-19');
  const [stepsRaw, setStepsRaw] = useState('');

  const todayStr = '2026-12-19';

  const filtered = subjectTasks
    .filter((t) => {
      const stats = computeTaskStats(t);
      if (view === 'today' && t.dueDate !== todayStr) return false;
      if (view === 'upcoming' && (stats.status === 'Completed' || t.dueDate <= todayStr)) return false;
      if (view === 'completed' && stats.status !== 'Completed') return false;
      if (categoryFilter !== 'All' && (t.category || 'Academic') !== categoryFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'deadline') return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
      if (sortBy === 'progress') return computeTaskStats(b).progress - computeTaskStats(a).progress;
      const rank = { High: 0, Medium: 1, Low: 2 };
      return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
    });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!subject.trim() || !title.trim()) return;
    addSubjectTask({
      subject,
      category,
      title,
      priority,
      dueDate,
      steps: stepsRaw.split('\n').filter((s) => s.trim().length > 0)
    });
    setSubject('');
    setTitle('');
    setStepsRaw('');
    setCreating(false);
  };

  return (
    <div className="st-page-shell">
      <header className="st-page-topbar">
        <div className="st-page-nav-left">
          <button type="button" className="agx-back-btn" onClick={() => navigate('/student/productivity')}>
            <ArrowLeft size={14} />
            <span>Back to Productivity Page</span>
          </button>
          <Breadcrumbs>
            <BreadcrumbItem
              href="/student/productivity"
              onClick={(e) => {
                e.preventDefault();
                navigate('/student/productivity');
              }}
              startIcon={<Target size={14} strokeWidth={1.8} />}
            >
              Productivity
            </BreadcrumbItem>
            <BreadcrumbItem
              isCurrent
              startIcon={<SquareCheck size={14} strokeWidth={1.8} />}
            >
              Tasks
            </BreadcrumbItem>
          </Breadcrumbs>
        </div>

        <div className="st-page-actions">
          <button type="button" className="agx-primary-btn" onClick={() => setCreating(true)}>
            <Plus size={15} />
            <span>New Subject Task</span>
          </button>
          <ThemeToggleButton />
        </div>
      </header>

      <div className="st-page-body">
        <div className="st-page-head">
          <div>
            <span className="agx-eyebrow">TASK MANAGER</span>
            <h1>Subject Tasks &amp; Deadlines</h1>
          </div>
          <div className="st-task-toolbar">
            <div className="sn-search-box st-search">
              <Search size={14} />
              <input
                type="search"
                placeholder="Search subject or task..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Category filter">
              <option value="All">All Categories</option>
              <option value="Academic">Academic</option>
              <option value="Career">Career</option>
              <option value="Personal">Personal</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort tasks">
              <option value="priority">Sort: Priority</option>
              <option value="deadline">Sort: Deadline</option>
              <option value="progress">Sort: Progress</option>
            </select>
          </div>
        </div>

        <div className="st-view-tabs" role="tablist">
          {TASK_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              className={`st-view-tab ${view === v.id ? 'is-active' : ''}`}
              onClick={() => setView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>

        {creating && (
          <form className="agx-create-card" onSubmit={handleCreate}>
            <div className="agx-create-head">
              <h3>Add Subject Task</h3>
              <button type="button" className="agx-icon-btn" onClick={() => setCreating(false)} aria-label="Close">
                <X size={15} />
              </button>
            </div>
            <div className="agx-form-grid">
              <input
                type="text"
                placeholder="Subject (e.g. Operating Systems BCA401)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Academic">Academic</option>
                <option value="Career">Career</option>
                <option value="Personal">Personal</option>
              </select>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Deadline" />
            </div>
            <input
              type="text"
              placeholder="Task title (e.g. Lab Practical Submission)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <textarea
              rows={3}
              placeholder="Checkable steps (one per line)"
              value={stepsRaw}
              onChange={(e) => setStepsRaw(e.target.value)}
            />
            <div className="agx-form-actions">
              <button type="button" className="agx-secondary-btn" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" className="agx-primary-btn">
                Create Task
              </button>
            </div>
          </form>
        )}

        <div className="st-tasks-grid">
          {filtered.length === 0 ? (
            <div className="wm-empty-state">
              <SquareCheck size={20} />
              <span>No tasks match this view.</span>
            </div>
          ) : (
            filtered.map((t) => {
              const stats = computeTaskStats(t);
              const rawAssignees =
                Array.isArray(t.assignees) && t.assignees.length > 0 ? t.assignees : DEFAULT_ASSIGNEES;
              const resolvedAssignees = rawAssignees.map((u) => {
                const sid = u.studentId || u.id || '';
                return {
                  ...u,
                  avatarConfig: getStudentAvatarConfig(sid, u.name, meeraAvatar, meeraFallback)
                };
              });
              const taskData = {
                title: t.title,
                progress: stats.progress,
                completedCount: stats.completedCount,
                totalCount: stats.totalCount,
                priority: t.priority === 'High' ? 'Urgent' : t.priority || 'Medium',
                status: stats.status,
                subtasks: t.subtasks || [],
                assignees: resolvedAssignees
              };
              return (
                <div key={t.id} className="st-task-cell">
                  <div className="st-task-meta-line">
                    <span className="agx-cat-pill">{t.subject || t.category || 'Academic'}</span>
                    <span className="st-due-pill">
                      <Calendar size={11} /> {t.dueDate || 'No date'}
                    </span>
                  </div>
                  <TaskWidget
                    data={taskData}
                    onToggleSubtask={(stepId) => toggleSubjectSubtask(t.id, stepId)}
                    onDelete={() => {
                      const deleted = t;
                      deleteSubjectTask(deleted.id);
                      showUndoToast(`Deleted task "${deleted.title}"`, () => {
                        restoreSubjectTask(deleted);
                      });
                    }}
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
