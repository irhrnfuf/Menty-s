'use client';

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckSquare,
  ExternalLink,
  Flag,
  FolderKanban,
  Home,
  LayoutDashboard,
  Link2,
  PanelLeft,
  Plus,
  Target,
  Trash2,
  X
} from 'lucide-react';
import ThemeToggleButton from '../../components/common/ThemeToggleButton.jsx';
import {
  computeProjectProgress,
  useStudentProductivity
} from '../../hooks/useStudentProductivity.js';

const PROJECT_CATEGORIES = [
  'University Projects',
  'Personal Portfolio',
  'Career Development',
  'Learning Projects',
  'Research',
  'Creative Projects',
  'Personal Development'
];

const STATUS_OPTIONS = ['Planning', 'Active', 'On Hold', 'Completed'];

export default function StudentProjectsPage() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { projects, addProject, updateProject, deleteProject, toggleProjectSubtask } = useStudentProductivity();
  const [navSection, setNavSection] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [creating, setCreating] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('University Projects');
  const [newPriority, setNewPriority] = useState('High');
  const [newTargetDate, setNewTargetDate] = useState('2027-01-15');
  const [newSubtasksRaw, setNewSubtasksRaw] = useState('');
  const [newSubtaskInput, setNewSubtaskInput] = useState('');
  const [newResLabel, setNewResLabel] = useState('');
  const [newResUrl, setNewResUrl] = useState('');

  const activeProject = projects.find((p) => p.id === projectId) || projects[0] || null;
  const avgProgress = projects.length
    ? Math.round(projects.reduce((acc, p) => acc + computeProjectProgress(p), 0) / projects.length)
    : 0;
  const activeCount = projects.filter((p) => p.status === 'Active').length;
  const completedCount = projects.filter((p) => p.status === 'Completed').length;

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const subtasks = newSubtasksRaw
      .split('\n')
      .map((line, i) => ({ id: `st-${Date.now()}-${i}`, title: line.trim(), completed: false }))
      .filter((s) => s.title.length > 0);
    const id = addProject({
      title: newTitle.trim(),
      description: newDesc.trim() || 'Student project workspace.',
      category: newCategory,
      startDate: new Date().toISOString().slice(0, 10),
      targetDate: newTargetDate,
      priority: newPriority,
      status: 'Active',
      subtasks,
      milestones: [],
      resources: []
    });
    navigate(`/student/projects/${id}`);
    setCreating(false);
    setNewTitle('');
    setNewDesc('');
    setNewSubtasksRaw('');
  };

  const handleAddInlineSubtask = (e) => {
    e.preventDefault();
    if (!activeProject || !newSubtaskInput.trim()) return;
    updateProject(activeProject.id, {
      subtasks: [
        ...(activeProject.subtasks || []),
        { id: `st-${Date.now()}`, title: newSubtaskInput.trim(), completed: false }
      ]
    });
    setNewSubtaskInput('');
  };

  const handleAddResource = (e) => {
    e.preventDefault();
    if (!activeProject || !newResUrl.trim()) return;
    const url = newResUrl.trim().startsWith('http') ? newResUrl.trim() : `https://${newResUrl.trim()}`;
    updateProject(activeProject.id, {
      resources: [
        ...(activeProject.resources || []),
        { id: `res-${Date.now()}`, label: newResLabel.trim() || url, url }
      ]
    });
    setNewResLabel('');
    setNewResUrl('');
  };

  return (
    <div className={`agx-shell ${sidebarOpen ? '' : 'is-sidebar-collapsed'}`}>
      {/* Agndex-inspired Student Project Sidebar */}
      <aside className="agx-sidebar" aria-label="Project dashboard navigation" aria-hidden={!sidebarOpen}>
        <div className="agx-brand">
          <span className="agx-brand-icon">
            <FolderKanban size={16} />
          </span>
          <div>
            <strong>Projects</strong>
            <span>Student Workspace</span>
          </div>
        </div>

        <nav className="agx-nav">
          <button
            type="button"
            className={`agx-nav-item ${navSection === 'overview' ? 'is-active' : ''}`}
            onClick={() => setNavSection('overview')}
          >
            <LayoutDashboard size={15} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            className={`agx-nav-item ${navSection === 'tasks' ? 'is-active' : ''}`}
            onClick={() => setNavSection('tasks')}
          >
            <CheckSquare size={15} />
            <span>Tasks &amp; Milestones</span>
          </button>
          <button
            type="button"
            className={`agx-nav-item ${navSection === 'resources' ? 'is-active' : ''}`}
            onClick={() => setNavSection('resources')}
          >
            <Link2 size={15} />
            <span>Resources &amp; Links</span>
          </button>
        </nav>

        <div className="agx-sidebar-footer">
          {projectId && (
            <button
              type="button"
              className="agx-back-btn"
              onClick={() => navigate('/student/projects')}
            >
              <ArrowLeft size={14} />
              <span>All Projects</span>
            </button>
          )}
          <button
            type="button"
            className="agx-back-btn"
            onClick={() => navigate('/student/productivity')}
          >
            <ArrowLeft size={14} />
            <span>Back to Productivity</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="agx-main">
        <header className="agx-topbar">
          <div className="agx-utility-bar">
            <div className="agx-crumb-row">
              <button
                type="button"
                className={`agx-sidebar-toggle ${sidebarOpen ? 'is-active' : ''}`}
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-expanded={sidebarOpen}
                aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                <PanelLeft size={16} strokeWidth={1.8} />
              </button>
              <span className="agx-crumb-sep" aria-hidden="true" />
              <Breadcrumbs>
                <BreadcrumbItem
                  href="/student"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/student');
                  }}
                  startIcon={<Home size={14} strokeWidth={1.8} />}
                >
                  Home
                </BreadcrumbItem>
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
                  isCurrent={!activeProject}
                  href={activeProject ? '/student/projects' : undefined}
                  onClick={
                    activeProject
                      ? (e) => {
                          e.preventDefault();
                          navigate('/student/projects');
                        }
                      : undefined
                  }
                  startIcon={<FolderKanban size={14} strokeWidth={1.8} />}
                >
                  Projects
                </BreadcrumbItem>
                {activeProject && (
                  <BreadcrumbItem isCurrent>{activeProject.title}</BreadcrumbItem>
                )}
              </Breadcrumbs>
            </div>
            <div className="agx-utility-actions">
              <ThemeToggleButton />
            </div>
          </div>

          <div className="agx-title-row">
            <h1>
              {navSection === 'overview'
                ? 'Projects'
                : navSection === 'tasks'
                  ? 'Tasks & Milestones'
                  : 'Resources & Links'}
            </h1>
            <button
              type="button"
              className="agx-primary-btn"
              onClick={() => setCreating(true)}
            >
              <Plus size={15} />
              <span>New project</span>
            </button>
          </div>
        </header>

        {/* KPI Summary Row */}
        <section className="agx-kpi-row">
          <div className="agx-kpi-card">
            <span>TOTAL PROJECTS</span>
            <strong>{projects.length}</strong>
          </div>
          <div className="agx-kpi-card">
            <span>ACTIVE</span>
            <strong>{activeCount}</strong>
          </div>
          <div className="agx-kpi-card">
            <span>AVG PROGRESS</span>
            <strong>{avgProgress}%</strong>
          </div>
          <div className="agx-kpi-card">
            <span>COMPLETED</span>
            <strong>{completedCount}</strong>
          </div>
        </section>

        {creating && (
          <form className="agx-create-card" onSubmit={handleCreateProject}>
            <div className="agx-create-head">
              <h3>New project</h3>
              <button type="button" className="agx-icon-btn" onClick={() => setCreating(false)} aria-label="Close new project form">
                <X size={15} />
              </button>
            </div>
            <div className="agx-form-grid">
              <input
                type="text"
                aria-label="Project title"
                placeholder="Project title (e.g. Build an AI Stock Market Analyst)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <select aria-label="Project category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <select aria-label="Project priority" value={newPriority} onChange={(e) => setNewPriority(e.target.value)}>
                <option value="High">High priority</option>
                <option value="Medium">Medium priority</option>
                <option value="Low">Low priority</option>
              </select>
              <input
                type="date"
                value={newTargetDate}
                onChange={(e) => setNewTargetDate(e.target.value)}
                aria-label="Target date"
              />
            </div>
            <textarea
              rows={2}
              aria-label="Project description"
              placeholder="Short project description"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
            <textarea
              rows={3}
              aria-label="Initial subtasks"
              placeholder="Subtasks (one per line, e.g. Research datasets)"
              value={newSubtasksRaw}
              onChange={(e) => setNewSubtasksRaw(e.target.value)}
            />
            <div className="agx-form-actions">
              <button type="button" className="agx-secondary-btn" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" className="agx-primary-btn">
                Create project
              </button>
            </div>
          </form>
        )}

        <div className="agx-split">
          {/* Project Selector List */}
          <div className="agx-project-list">
            {projects.map((proj) => {
              const pct = computeProjectProgress(proj);
              const isSel = activeProject?.id === proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  className={`agx-project-item ${isSel ? 'is-selected' : ''}`}
                  onClick={() => navigate(`/student/projects/${proj.id}`)}
                >
                  <div className="agx-project-item-top">
                    <span className="agx-cat-pill">{proj.category}</span>
                    <span className={`agx-status-pill status-${(proj.status || 'Active').toLowerCase().replace(/\s+/g, '-')}`}>
                      {proj.status}
                    </span>
                  </div>
                  <strong>{proj.title}</strong>
                  <div className="agx-progress-row">
                    <div className="agx-progress-track">
                      <div className="agx-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span>{pct}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Project Detail */}
          {activeProject && (
            <section className="agx-detail-card">
              <div className="agx-detail-head">
                <div>
                  <span className="agx-cat-pill">{activeProject.category}</span>
                  <h2>{activeProject.title}</h2>
                  <p>{activeProject.description}</p>
                </div>
                <div className="agx-detail-actions">
                  <select
                    value={activeProject.status}
                    onChange={(e) => updateProject(activeProject.id, { status: e.target.value })}
                    aria-label="Project status"
                    className="agx-status-select"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="agx-icon-btn danger"
                    onClick={() => {
                      const ok = window.confirm(
                        `Delete "${activeProject.title}"? This removes its subtasks, milestones, and links.`
                      );
                      if (!ok) return;
                      deleteProject(activeProject.id);
                      navigate('/student/projects');
                    }}
                    title="Delete project"
                    aria-label={`Delete ${activeProject.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="agx-meta-strip">
                <span>
                  <Calendar size={13} /> {activeProject.startDate} → {activeProject.targetDate}
                </span>
                <span>
                  <Flag size={13} /> {activeProject.priority} Priority
                </span>
                <span>Progress: {computeProjectProgress(activeProject)}%</span>
              </div>

              {navSection !== 'resources' && (
                <div className="agx-section-block">
                  <h3>Subtasks</h3>
                  <div className="agx-checklist">
                    {(activeProject.subtasks || []).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        className={`agx-check-row ${st.completed ? 'is-done' : ''}`}
                        onClick={() => toggleProjectSubtask(activeProject.id, st.id)}
                      >
                        <span className="agx-checkbox">
                          {st.completed && <Check size={12} strokeWidth={2.6} />}
                        </span>
                        <span>{st.title}</span>
                      </button>
                    ))}
                  </div>
                  <form className="agx-inline-add" onSubmit={handleAddInlineSubtask}>
                    <input
                      type="text"
                      aria-label="New subtask"
                      placeholder="Add a subtask..."
                      value={newSubtaskInput}
                      onChange={(e) => setNewSubtaskInput(e.target.value)}
                    />
                    <button type="submit" className="agx-secondary-btn">Add subtask</button>
                  </form>
                </div>
              )}

              {(navSection === 'tasks' || navSection === 'overview') && (activeProject.milestones || []).length > 0 && (
                <div className="agx-section-block">
                  <h3>Milestones</h3>
                  <div className="agx-milestones">
                    {activeProject.milestones.map((ms) => (
                      <div key={ms.id} className="agx-milestone-row">
                        <span className={`agx-ms-dot ${ms.reached ? 'is-reached' : ''}`} />
                        <strong>{ms.title}</strong>
                        <span>{ms.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(navSection === 'resources' || navSection === 'overview') && (
                <div className="agx-section-block">
                  <h3>Resources &amp; Links</h3>
                  <div className="agx-resources">
                    {(activeProject.resources || []).map((r) => (
                      <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="agx-resource-link">
                        <ExternalLink size={13} />
                        <span>{r.label}</span>
                      </a>
                    ))}
                  </div>
                  <form className="agx-inline-add agx-resource-add" onSubmit={handleAddResource}>
                    <input
                      type="text"
                      aria-label="Resource label"
                      placeholder="Label (e.g. GitHub Repo)"
                      value={newResLabel}
                      onChange={(e) => setNewResLabel(e.target.value)}
                    />
                    <input
                      type="text"
                      aria-label="Resource URL"
                      placeholder="https://example.com"
                      value={newResUrl}
                      onChange={(e) => setNewResUrl(e.target.value)}
                    />
                    <button type="submit" className="agx-secondary-btn">Attach link</button>
                  </form>
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
