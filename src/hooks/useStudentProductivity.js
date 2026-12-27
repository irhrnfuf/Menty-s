import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'menty_student_productivity_v1';
const SYNC_EVENT = 'menty:productivity-updated';

const INITIAL_DATA = {
  profile: {
    fullName: 'Meera Nair',
    email: 'meera.nair@student.university.edu',
    title: 'Enrolled Student · BCA Sem 4',
    studyHours: '9:00 AM – 6:00 PM',
    lastUpdated: 'Dec 19, 2026'
  },
  projects: [
    {
      id: 'proj-stock-analyst',
      title: 'Build an AI Stock Market Analyst',
      description: 'End-to-end equity research assistant with time-series forecasting and sentiment signals.',
      category: 'Learning Projects',
      startDate: '2026-12-01',
      targetDate: '2027-01-18',
      priority: 'High',
      status: 'Active',
      subtasks: [
        { id: 'st-1', title: 'Research financial datasets.', completed: true },
        { id: 'st-2', title: 'Identify suitable ML algorithms.', completed: true },
        { id: 'st-3', title: 'Build data preprocessing pipeline.', completed: false },
        { id: 'st-4', title: 'Train prediction model.', completed: false },
        { id: 'st-5', title: 'Develop dashboard.', completed: false },
        { id: 'st-6', title: 'Deploy application.', completed: false }
      ],
      milestones: [
        { id: 'ms-1', title: 'Dataset & Baseline Ready', date: '2026-12-12', reached: true },
        { id: 'ms-2', title: 'Model Evaluation Demo', date: '2027-01-05', reached: false }
      ],
      resources: [
        { id: 'res-1', label: 'Yahoo Finance Dataset Notes', url: 'https://finance.yahoo.com' },
        { id: 'res-2', label: 'Project GitHub Repository', url: 'https://github.com' }
      ]
    },
    {
      id: 'proj-dbms',
      title: 'DBMS Normalization & Query Engine',
      description: 'University semester project covering B+ Tree indexing and query plan visualization.',
      category: 'University Projects',
      startDate: '2026-11-18',
      targetDate: '2026-12-28',
      priority: 'Medium',
      status: 'Active',
      subtasks: [
        { id: 'db-1', title: 'Design ER schema and 3NF tables', completed: true },
        { id: 'db-2', title: 'Implement B+ Tree node splitting', completed: true },
        { id: 'db-3', title: 'Write benchmark report & viva deck', completed: false }
      ],
      milestones: [
        { id: 'dbm-1', title: 'Lab Viva Submission', date: '2026-12-27', reached: false }
      ],
      resources: []
    }
  ],
  subjectTasks: [
    {
      id: 'task-os-lab',
      subject: 'Operating Systems (BCA401)',
      category: 'Academic',
      title: 'Process Scheduling & Semaphore Lab',
      priority: 'High',
      dueDate: '2026-12-19',
      subtasks: [
        { id: 'os-1', title: 'Implement Round-Robin scheduler in C', completed: true },
        { id: 'os-2', title: 'Verify producer-consumer mutex locks', completed: true },
        { id: 'os-3', title: 'Export lab output screenshots', completed: false },
        { id: 'os-4', title: 'Submit lab record before viva', completed: false }
      ]
    },
    {
      id: 'task-web-sem',
      subject: 'Web Technologies (BCA403)',
      category: 'Academic',
      title: 'REST API & Accessibility Audit',
      priority: 'Medium',
      dueDate: '2026-12-22',
      subtasks: [
        { id: 'wt-1', title: 'Validate form keyboard navigation', completed: true },
        { id: 'wt-2', title: 'Test dark/light contrast tokens', completed: false },
        { id: 'wt-3', title: 'Push deployment link to portal', completed: false }
      ]
    }
  ],
  notes: [
    {
      id: 'note-btree',
      title: 'B-Tree Splitting Invariants',
      body: 'Every internal node (except root) holds at least ceil(M/2) - 1 keys.\nWhen a child overflows M keys, promote the median key upward and split into two balanced halves.',
      color: 'default',
      subject: 'DBMS (BCA402)',
      tags: ['DBMS', 'BCA402'],
      pinned: true,
      updatedAt: '2026-12-18T10:15:00.000Z',
      attachments: [
        { id: 'att-1', type: 'url', name: 'Visualizing B-Trees (USFCA)', url: 'https://www.cs.usfca.edu/~galles/visualization/BTree.html' }
      ]
    },
    {
      id: 'note-syscalls',
      title: 'System Calls vs Library Calls',
      body: 'trap instruction initiates ring-0 kernel privilege switch.\nfork() clones address space lazily using copy-on-write (COW) pages until either process mutates memory.',
      color: 'mint',
      subject: 'Operating Systems (BCA401)',
      tags: ['OS', 'BCA401'],
      pinned: false,
      updatedAt: '2026-12-17T18:40:00.000Z',
      attachments: []
    }
  ],
  calendarEvents: [
    { id: 'ev-1', title: 'OS Semaphore Lab Viva', date: '2026-12-19', time: '10:30 AM', category: 'Labs' },
    { id: 'ev-2', title: 'DBMS Indexing Quiz', date: '2026-12-22', time: '02:00 PM', category: 'Exams' },
    { id: 'ev-3', title: 'Web Tech Audit Due', date: '2026-12-24', time: '05:00 PM', category: 'Deadlines' },
    { id: 'ev-4', title: 'DBMS Viva Submission', date: '2026-12-28', time: '11:00 AM', category: 'Deadlines' }
  ],
  workspaceWidgets: [],
  productivityWidgets: [
    { id: 'pw-task', type: 'task', size: 'md', x: 16, y: 16, z: 1 },
    { id: 'pw-calendar', type: 'calendar', size: 'md', x: 464, y: 16, z: 2 }
  ]
};

export function computeTaskStats(task) {
  const subtasks = Array.isArray(task?.subtasks) ? task.subtasks : [];
  const totalCount = subtasks.length;
  const completedCount = subtasks.filter((s) => s.completed).length;
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const status =
    totalCount > 0 && completedCount === totalCount
      ? 'Completed'
      : completedCount > 0
        ? 'In Progress'
        : 'Not Started';
  return { progress, completedCount, totalCount, status };
}

export function computeProjectProgress(project) {
  const subtasks = Array.isArray(project?.subtasks) ? project.subtasks : [];
  if (!subtasks.length) return 0;
  const done = subtasks.filter((s) => s.completed).length;
  return Math.round((done / subtasks.length) * 100);
}

const OVERVIEW_V2_MIGRATION_KEY = 'menty_overview_layout_v2_migrated';

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DATA;
    const parsed = JSON.parse(raw);
    let workspaceWidgets = Array.isArray(parsed.workspaceWidgets)
      ? parsed.workspaceWidgets.filter(
          (w) => w?.type !== 'today-checkmarks' && w?.type !== 'forest'
        )
      : [];

    // One-time migration: move legacy default cards out to the Widgets drawer so
    // the default Student Overview opens cleanly with Scenic+Clock and Forest+Pie Chart.
    if (!localStorage.getItem(OVERVIEW_V2_MIGRATION_KEY)) {
      workspaceWidgets = [];
      localStorage.setItem(OVERVIEW_V2_MIGRATION_KEY, '1');
      const migrated = { ...parsed, workspaceWidgets };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    }

    return {
      profile: parsed.profile ? { ...INITIAL_DATA.profile, ...parsed.profile } : INITIAL_DATA.profile,
      projects: Array.isArray(parsed.projects) ? parsed.projects : INITIAL_DATA.projects,
      subjectTasks: Array.isArray(parsed.subjectTasks) ? parsed.subjectTasks : INITIAL_DATA.subjectTasks,
      notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_DATA.notes,
      calendarEvents: Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : INITIAL_DATA.calendarEvents,
      workspaceWidgets,
      productivityWidgets: Array.isArray(parsed.productivityWidgets)
        ? parsed.productivityWidgets.filter((w) => w?.type !== 'today-checkmarks')
        : INITIAL_DATA.productivityWidgets
    };
  } catch {
    return INITIAL_DATA;
  }
}

function writeStore(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  queueMicrotask(() => {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  });
}

const SIZE_ORDER = ['sm', 'md', 'lg'];

export function useStudentProductivity() {
  const [state, setState] = useState(readStore);

  useEffect(() => {
    const onSync = () => setState(readStore());
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const updateStore = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      writeStore(next);
      return next;
    });
  }, []);

  const updateProfile = useCallback(
    (patch) => {
      updateStore((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
          lastUpdated: new Date().toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })
        }
      }));
    },
    [updateStore]
  );

  const addProject = useCallback(
    (project) => {
      const id = `proj-${Date.now()}`;
      updateStore((prev) => ({
        ...prev,
        projects: [{ id, status: 'Planning', priority: 'Medium', subtasks: [], milestones: [], resources: [], ...project }, ...prev.projects]
      }));
      return id;
    },
    [updateStore]
  );

  const updateProject = useCallback(
    (projectId, patch) => {
      updateStore((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p))
      }));
    },
    [updateStore]
  );

  const deleteProject = useCallback(
    (projectId) => {
      updateStore((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId)
      }));
    },
    [updateStore]
  );

  const toggleProjectSubtask = useCallback(
    (projectId, subtaskId) => {
      updateStore((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            subtasks: p.subtasks.map((s) => (s.id === subtaskId ? { ...s, completed: !s.completed } : s))
          };
        })
      }));
    },
    [updateStore]
  );

  const addSubjectTask = useCallback(
    ({ subject, category = 'Academic', title, priority = 'Medium', dueDate = '', steps = [] }) => {
      const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const subtasks = steps
        .map((s, idx) => ({ id: `${id}-s${idx}`, title: String(s).trim(), completed: false }))
        .filter((s) => s.title.length > 0);
      updateStore((prev) => ({
        ...prev,
        subjectTasks: [
          {
            id,
            subject: subject.trim(),
            category,
            title: title.trim(),
            priority,
            dueDate: dueDate || new Date().toISOString().slice(0, 10),
            subtasks
          },
          ...prev.subjectTasks
        ]
      }));
      return id;
    },
    [updateStore]
  );

  const updateSubjectTask = useCallback(
    (taskId, patch) => {
      updateStore((prev) => ({
        ...prev,
        subjectTasks: prev.subjectTasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t))
      }));
    },
    [updateStore]
  );

  const toggleSubjectSubtask = useCallback(
    (taskId, subtaskId) => {
      updateStore((prev) => ({
        ...prev,
        subjectTasks: prev.subjectTasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, completed: !s.completed } : s))
          };
        })
      }));
    },
    [updateStore]
  );

  const deleteSubjectTask = useCallback(
    (taskId) => {
      updateStore((prev) => ({
        ...prev,
        subjectTasks: prev.subjectTasks.filter((t) => t.id !== taskId)
      }));
    },
    [updateStore]
  );

  const restoreSubjectTask = useCallback(
    (task) => {
      if (!task?.id) return;
      updateStore((prev) => {
        if (prev.subjectTasks.some((t) => t.id === task.id)) return prev;
        return { ...prev, subjectTasks: [task, ...prev.subjectTasks] };
      });
    },
    [updateStore]
  );

  const addNote = useCallback(
    (partial = {}) => {
      const id = `note-${Date.now()}`;
      const nextNote = {
        id,
        title: partial.title || 'Untitled Note',
        body: partial.body || '',
        color: partial.color || 'default',
        subject: partial.subject || 'General',
        tags: partial.tags || [],
        pinned: Boolean(partial.pinned),
        updatedAt: new Date().toISOString(),
        attachments: partial.attachments || []
      };
      updateStore((prev) => ({
        ...prev,
        notes: [nextNote, ...prev.notes]
      }));
      return id;
    },
    [updateStore]
  );

  const updateNote = useCallback(
    (noteId, patch) => {
      updateStore((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
        )
      }));
    },
    [updateStore]
  );

  const deleteNote = useCallback(
    (noteId) => {
      updateStore((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId)
      }));
    },
    [updateStore]
  );

  const restoreNote = useCallback(
    (note) => {
      if (!note?.id) return;
      updateStore((prev) => {
        if (prev.notes.some((n) => n.id === note.id)) return prev;
        return { ...prev, notes: [note, ...prev.notes] };
      });
    },
    [updateStore]
  );

  const addCalendarEvent = useCallback(
    (ev) => {
      const id = `ev-${Date.now()}`;
      updateStore((prev) => ({
        ...prev,
        calendarEvents: [
          ...prev.calendarEvents,
          { id, category: 'Deadlines', time: '09:00 AM', ...ev }
        ]
      }));
      return id;
    },
    [updateStore]
  );

  const deleteCalendarEvent = useCallback(
    (evId) => {
      updateStore((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== evId)
      }));
    },
    [updateStore]
  );

  const addWidget = useCallback(
    (target, type, size = 'md', coords = null) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => {
        const list = prev[key] || [];
        const maxZ = list.reduce((acc, w) => Math.max(acc, w.z || 0), 0);
        const existing = list.find((w) => w.type === type);
        if (existing) {
          if (coords && typeof coords.x === 'number' && typeof coords.y === 'number') {
            return {
              ...prev,
              [key]: list.map((w) =>
                w.id === existing.id
                  ? { ...w, x: Math.max(0, Math.round(coords.x)), y: Math.max(0, Math.round(coords.y)), z: maxZ + 1 }
                  : w
              )
            };
          }
          return prev;
        }
        const fallbackIdx = list.length;
        const defaultX = coords && typeof coords.x === 'number' ? coords.x : (fallbackIdx % 2) * 448 + 16;
        const defaultY = coords && typeof coords.y === 'number' ? coords.y : Math.floor(fallbackIdx / 2) * 208 + 16;
        return {
          ...prev,
          [key]: [
            ...list,
            {
              id: `${key}-${type}-${Date.now()}`,
              type,
              size,
              x: Math.max(0, Math.round(defaultX)),
              y: Math.max(0, Math.round(defaultY)),
              z: maxZ + 1
            }
          ]
        };
      });
    },
    [updateStore]
  );

  const moveWidget = useCallback(
    (target, widgetId, x, y) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((w) =>
          w.id === widgetId ? { ...w, x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) } : w
        )
      }));
    },
    [updateStore]
  );

  const bringWidgetToFront = useCallback(
    (target, widgetId) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => {
        const list = prev[key] || [];
        const maxZ = list.reduce((acc, w) => Math.max(acc, w.z || 0), 0);
        const targetItem = list.find((w) => w.id === widgetId);
        if (!targetItem || (targetItem.z || 0) === maxZ) return prev;
        return {
          ...prev,
          [key]: list.map((w) => (w.id === widgetId ? { ...w, z: maxZ + 1 } : w))
        };
      });
    },
    [updateStore]
  );

  const resetWidgetLayout = useCallback(
    (target) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => {
        const list = prev[key] || [];
        const colX = [16, 496];
        const colY = [16, 16];
        const laidOut = list.map((w, idx) => {
          const col = colY[0] <= colY[1] ? 0 : 1;
          const x = colX[col];
          const y = colY[col];
          const h = (w.size || 'md') === 'lg' ? 390 : 182;
          colY[col] = y + h + 20;
          return { ...w, x, y, z: idx + 1 };
        });
        return {
          ...prev,
          [key]: laidOut
        };
      });
    },
    [updateStore]
  );

  const setWidgetSize = useCallback(
    (target, widgetId, nextSize) => {
      if (!SIZE_ORDER.includes(nextSize)) return;
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((w) => (w.id === widgetId ? { ...w, size: nextSize } : w))
      }));
    },
    [updateStore]
  );

  const setWidgetDimensions = useCallback(
    (target, widgetId, width, height, nextSize) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((w) =>
          w.id === widgetId
            ? {
                ...w,
                w: Math.round(width),
                h: Math.round(height),
                ...(SIZE_ORDER.includes(nextSize) ? { size: nextSize } : {})
              }
            : w
        )
      }));
    },
    [updateStore]
  );

  const clearWidgetDimensions = useCallback(
    (target) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((w) => {
          const next = { ...w };
          delete next.w;
          delete next.h;
          return next;
        })
      }));
    },
    [updateStore]
  );

  const cycleWidgetSize = useCallback(
    (target, widgetId, direction = 1) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((w) => {
          if (w.id !== widgetId) return w;
          const idx = SIZE_ORDER.indexOf(w.size || 'md');
          const nextIdx = Math.max(0, Math.min(SIZE_ORDER.length - 1, idx + direction));
          return { ...w, size: SIZE_ORDER[nextIdx] };
        })
      }));
    },
    [updateStore]
  );

  const reorderWidgets = useCallback(
    (target, fromId, toId) => {
      if (!fromId || !toId || fromId === toId) return;
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => {
        const list = [...(prev[key] || [])];
        const fromIdx = list.findIndex((w) => w.id === fromId);
        const toIdx = list.findIndex((w) => w.id === toId);
        if (fromIdx < 0 || toIdx < 0) return prev;
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return { ...prev, [key]: list };
      });
    },
    [updateStore]
  );

  const removeWidget = useCallback(
    (target, widgetId) => {
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => ({
        ...prev,
        [key]: (prev[key] || []).filter((w) => w.id !== widgetId)
      }));
    },
    [updateStore]
  );

  const restoreWidget = useCallback(
    (target, widget) => {
      if (!widget?.id) return;
      const key = target === 'workspace' ? 'workspaceWidgets' : 'productivityWidgets';
      updateStore((prev) => {
        const list = prev[key] || [];
        if (list.some((w) => w.id === widget.id)) return prev;
        return { ...prev, [key]: [...list, widget] };
      });
    },
    [updateStore]
  );

  return {
    ...state,
    updateProfile,
    addProject,
    updateProject,
    deleteProject,
    toggleProjectSubtask,
    addSubjectTask,
    updateSubjectTask,
    toggleSubjectSubtask,
    deleteSubjectTask,
    restoreSubjectTask,
    addNote,
    updateNote,
    deleteNote,
    restoreNote,
    addCalendarEvent,
    deleteCalendarEvent,
    addWidget,
    moveWidget,
    bringWidgetToFront,
    resetWidgetLayout,
    cycleWidgetSize,
    setWidgetSize,
    setWidgetDimensions,
    clearWidgetDimensions,
    reorderWidgets,
    removeWidget,
    restoreWidget
  };
}
