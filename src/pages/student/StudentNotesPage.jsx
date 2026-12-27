'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Folder,
  Maximize2,
  Minimize2,
  Network,
  NotebookPen,
  PanelLeft,
  Paperclip,
  Pin,
  Plus,
  Search,
  Target,
  Trash2,
  X
} from 'lucide-react';
import ThemeToggleButton from '../../components/common/ThemeToggleButton.jsx';
import NotesGraphView from '../../components/notes/NotesGraphView.jsx';
import { useStudentProductivity } from '../../hooks/useStudentProductivity.js';
import { showUndoToast } from '../../utils/undoToast.js';

const NOTE_TEXT_COLORS = [
  { id: 'default', label: 'Default', swatch: '#96938d' },
  { id: 'mint', label: 'Mint', swatch: '#55b99b' },
  { id: 'amber', label: 'Amber', swatch: '#d8ad60' },
  { id: 'coral', label: 'Coral', swatch: '#d97962' },
  { id: 'indigo', label: 'Indigo', swatch: '#7c96e6' }
];

const URL_REGEX = /(https?:\/\/[^\s]+)/gi;

export default function StudentNotesPage() {
  const navigate = useNavigate();
  const { notes, addNote, updateNote, deleteNote, restoreNote } = useStudentProductivity();
  const [query, setQuery] = useState('');
  const [collapsedFolders, setCollapsedFolders] = useState({});
  const [viewMode, setViewMode] = useState('editor'); // 'editor' | 'graph'
  const [activeId, setActiveId] = useState(notes[0]?.id || null);
  const [tagInput, setTagInput] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const fileInputRef = useRef(null);
  const bodyRef = useRef(null);

  const allSubjects = useMemo(() => {
    const set = new Set();
    notes.forEach((n) => set.add((n.subject || 'General').trim() || 'General'));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (!q) return true;
        return (
          (n.title || '').toLowerCase().includes(q) ||
          (n.body || '').toLowerCase().includes(q) ||
          (n.subject || 'General').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notes, query]);

  const pinnedNotes = useMemo(() => filtered.filter((n) => n.pinned), [filtered]);

  const subjectGroups = useMemo(() => {
    const map = new Map();
    filtered.forEach((n) => {
      const sub = (n.subject || 'General').trim() || 'General';
      if (!map.has(sub)) map.set(sub, []);
      map.get(sub).push(n);
    });
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === 'General') return 1;
      if (b === 'General') return -1;
      return a.localeCompare(b);
    });
  }, [filtered]);

  const activeNote = filtered.find((n) => n.id === activeId) || notes.find((n) => n.id === activeId) || filtered[0] || null;
  const toneClass = `sn-tone-${activeNote?.color || 'default'}`;

  // Auto-grow infinite writing canvas cleanly
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(320, el.scrollHeight)}px`;
  }, [activeNote?.id, activeNote?.body, viewMode]);

  const handleNewNote = (subjectName = 'General') => {
    const cleanSub = typeof subjectName === 'string' && subjectName.trim() ? subjectName.trim() : 'General';
    const id = addNote({
      title: 'Untitled Note',
      body: '',
      color: 'default',
      subject: cleanSub,
      tags: []
    });
    setCollapsedFolders((prev) => ({ ...prev, [cleanSub]: false }));
    setActiveId(id);
    setViewMode('editor');
  };

  const toggleFolder = (key) => {
    setCollapsedFolders((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const attachFilesToNote = (fileList) => {
    if (!activeNote || !fileList?.length) return;
    const additions = Array.from(fileList).map((file, i) => ({
      id: `att-${Date.now()}-${i}`,
      type: 'file',
      name: file.name,
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      url: URL.createObjectURL(file)
    }));
    updateNote(activeNote.id, {
      attachments: [...(activeNote.attachments || []), ...additions]
    });
  };

  const handleBodyPaste = (e) => {
    if (!activeNote) return;
    const pastedFiles = e.clipboardData?.files;
    if (pastedFiles && pastedFiles.length > 0) {
      e.preventDefault();
      attachFilesToNote(pastedFiles);
      return;
    }
    const text = e.clipboardData?.getData('text/plain') || '';
    const urls = text.match(URL_REGEX);
    if (urls && urls.length > 0) {
      const existing = new Set((activeNote.attachments || []).map((a) => a.url));
      const newLinks = urls
        .filter((u) => !existing.has(u))
        .map((u, i) => ({ id: `att-url-${Date.now()}-${i}`, type: 'url', name: u, url: u }));
      if (newLinks.length > 0) {
        updateNote(activeNote.id, {
          attachments: [...(activeNote.attachments || []), ...newLinks]
        });
      }
    }
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    if (!activeNote || !tagInput.trim()) return;
    const tag = tagInput.trim();
    if (!(activeNote.tags || []).includes(tag)) {
      updateNote(activeNote.id, { tags: [...(activeNote.tags || []), tag] });
    }
    setTagInput('');
  };

  const wordCount = activeNote?.body
    ? activeNote.body.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className={`sn-shell ${!sidebarOpen || focusMode ? 'is-collapsed-sidebar' : ''}`}>
      {/* Left Notes List Pane */}
      <aside
        className="sn-sidebar"
        aria-label="Notes list"
        aria-hidden={!sidebarOpen || focusMode}
      >
        <div className="sn-sidebar-top">
          <div className="sn-sidebar-brand">
            <span className="sn-sidebar-title">Notes</span>
            <span className="sn-sidebar-count">{filtered.length}</span>
          </div>
          <button
            type="button"
            className="sn-new-btn"
            onClick={() => handleNewNote('General')}
            title="New note"
            aria-label="New note"
          >
            <Plus size={15} strokeWidth={2.2} />
          </button>
        </div>

        <div className="sn-search-box">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search notes, subjects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search notes, subjects, and tags"
          />
        </div>

        <div className="sn-list">
          {filtered.length === 0 ? (
            <div className="sn-empty-list">No matching notes</div>
          ) : (
            <>
              {pinnedNotes.length > 0 && (
                <div className="sn-folder-group">
                  <div className="sn-folder-head">
                    <button
                      type="button"
                      className="sn-folder-toggle"
                      aria-expanded={!collapsedFolders.__pinned}
                      onClick={() => toggleFolder('__pinned')}
                    >
                      {collapsedFolders.__pinned ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                      <Pin size={12} className="sn-pin-icon" />
                      <span className="sn-folder-name">Pinned</span>
                      <span className="sn-folder-count">{pinnedNotes.length}</span>
                    </button>
                  </div>
                  {!collapsedFolders.__pinned && (
                    <div className="sn-folder-items">
                      {pinnedNotes.map((note) => {
                        const isSelected = viewMode === 'editor' && activeNote?.id === note.id;
                        return (
                          <button
                            key={`pin-${note.id}`}
                            type="button"
                            className={`sn-list-item ${isSelected ? 'is-active' : ''}`}
                            aria-current={isSelected ? 'true' : undefined}
                            onClick={() => {
                              setActiveId(note.id);
                              setViewMode('editor');
                            }}
                          >
                            <div className="sn-list-item-head">
                              <strong>{note.title || 'Untitled Note'}</strong>
                            </div>
                            <p>{note.body || 'Empty note...'}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {subjectGroups.map(([subjectName, groupNotes]) => {
                const isCollapsed = Boolean(collapsedFolders[subjectName]);
                return (
                  <div key={subjectName} className="sn-folder-group">
                    <div className="sn-folder-head">
                      <button
                        type="button"
                        className="sn-folder-toggle"
                        aria-expanded={!isCollapsed}
                        onClick={() => toggleFolder(subjectName)}
                      >
                        {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                        <Folder size={13} className="sn-folder-icon" />
                        <span className="sn-folder-name">{subjectName}</span>
                        <span className="sn-folder-count">{groupNotes.length}</span>
                      </button>
                      <button
                        type="button"
                        className="sn-folder-add"
                        onClick={() => handleNewNote(subjectName)}
                        title={`New note in ${subjectName}`}
                        aria-label={`New note in ${subjectName}`}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    {!isCollapsed && (
                      <div className="sn-folder-items">
                        {groupNotes.map((note) => {
                          const isSelected = viewMode === 'editor' && activeNote?.id === note.id;
                          return (
                            <button
                              key={note.id}
                              type="button"
                              className={`sn-list-item ${isSelected ? 'is-active' : ''}`}
                              aria-current={isSelected ? 'true' : undefined}
                              onClick={() => {
                                setActiveId(note.id);
                                setViewMode('editor');
                              }}
                            >
                              <div className="sn-list-item-head">
                                <strong>{note.title || 'Untitled Note'}</strong>
                                {note.pinned && <Pin size={11} className="sn-pin-icon" aria-label="Pinned" />}
                              </div>
                              <p>{note.body || 'Empty note...'}</p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>

        <div className="sn-sidebar-footer">
          <button
            type="button"
            className="sn-back-btn"
            onClick={() => navigate('/student/productivity')}
          >
            <ArrowLeft size={14} />
            <span>Back to Productivity</span>
          </button>
        </div>
      </aside>

      {/* Right Infinite Distraction-Free Simplenote Editor */}
      <main
        className={`sn-editor-pane ${focusMode ? 'is-focus' : ''}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          attachFilesToNote(e.dataTransfer?.files);
        }}
      >
        {activeNote ? (
          <>
            {/* Toggle Bar */}
            <header className="sn-editor-bar">
              <div className="sn-bar-left">
                <button
                  type="button"
                  className={`sn-icon-btn ${sidebarOpen && !focusMode ? 'is-active-toggle' : ''}`}
                  onClick={() => {
                    if (focusMode) setFocusMode(false);
                    setSidebarOpen((v) => !v);
                  }}
                  title="Toggle notes sidebar"
                  aria-label="Toggle notes sidebar"
                >
                  <PanelLeft size={16} />
                </button>
                {(!sidebarOpen || focusMode) && (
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
                      startIcon={<NotebookPen size={14} strokeWidth={1.8} />}
                    >
                      Notes
                    </BreadcrumbItem>
                  </Breadcrumbs>
                )}
                <div className="sn-color-dots" role="group" aria-label="Note text color">
                  {NOTE_TEXT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`sn-color-dot ${(activeNote.color || 'default') === c.id ? 'is-selected' : ''}`}
                      style={{ background: c.swatch }}
                      title={`${c.label} text`}
                      aria-label={`${c.label} text`}
                      onClick={() => updateNote(activeNote.id, { color: c.id })}
                    />
                  ))}
                </div>
              </div>

              <div className="sn-editor-actions">
                <button
                  type="button"
                  className={`sn-icon-btn ${viewMode === 'graph' ? 'is-active-toggle' : ''}`}
                  onClick={() => setViewMode((m) => (m === 'graph' ? 'editor' : 'graph'))}
                  aria-pressed={viewMode === 'graph'}
                  aria-label={viewMode === 'graph' ? 'Return to note editor' : 'Open knowledge graph'}
                  title={viewMode === 'graph' ? 'Return to note editor' : 'Knowledge graph'}
                >
                  <Network size={15} />
                </button>
                {viewMode === 'editor' && (
                  <>
                    <button
                      type="button"
                      className={`sn-icon-btn ${activeNote.pinned ? 'is-pinned' : ''}`}
                      onClick={() => updateNote(activeNote.id, { pinned: !activeNote.pinned })}
                      title={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                      aria-label="Toggle pin"
                    >
                      <Pin size={15} />
                    </button>
                    <button
                      type="button"
                      className={`sn-icon-btn ${focusMode ? 'is-active-toggle' : ''}`}
                      onClick={() => setFocusMode((v) => !v)}
                      title={focusMode ? 'Exit focus mode' : 'Focus mode'}
                      aria-label="Toggle focus mode"
                    >
                      {focusMode ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                    </button>
                  </>
                )}
                <ThemeToggleButton />
              </div>
            </header>

            {viewMode === 'graph' ? (
              <NotesGraphView
                notes={filtered}
                activeNoteId={activeNote?.id}
                onSelectNote={(id) => {
                  setActiveId(id);
                  setViewMode('editor');
                }}
                onCreateNoteInSubject={(sub) => handleNewNote(sub)}
                onClose={() => setViewMode('editor')}
              />
            ) : (
              <>
                {/* Borderless Infinite Writing Surface */}
                <div className="sn-canvas sn-canvas--infinite">
                  <div className="sn-canvas-inner">
                    <div className="sn-subject-editor-row">
                      <Folder size={13} aria-hidden="true" />
                      <input
                        type="text"
                        list="sn-subject-datalist"
                        className="sn-subject-input"
                        value={activeNote.subject || ''}
                        onChange={(e) => updateNote(activeNote.id, { subject: e.target.value })}
                        onBlur={(e) => {
                          if (!e.target.value.trim()) {
                            updateNote(activeNote.id, { subject: 'General' });
                          }
                        }}
                        placeholder="Assign subject (e.g. Applied AI)..."
                        aria-label="Note subject folder"
                      />
                      <datalist id="sn-subject-datalist">
                        {allSubjects.map((sub) => (
                          <option key={sub} value={sub} />
                        ))}
                      </datalist>
                    </div>

                    <input
                      type="text"
                      className={`sn-title-input ${toneClass}`}
                      value={activeNote.title}
                      onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                      placeholder="Note title..."
                    />

                <textarea
                  ref={bodyRef}
                  className={`sn-body-input sn-body-infinite ${toneClass}`}
                  value={activeNote.body}
                  onChange={(e) => updateNote(activeNote.id, { body: e.target.value })}
                  onPaste={handleBodyPaste}
                  placeholder="Write freely... Paste URLs or drop PDFs & documents inline anywhere in your note."
                />

                {(activeNote.attachments || []).length > 0 && (
                  <div className="sn-inline-attachments">
                    {activeNote.attachments.map((att) => (
                      <span key={att.id} className="sn-inline-chip">
                        {att.type === 'url' ? <ExternalLink size={12} /> : <FileText size={12} />}
                        <a href={att.url} target="_blank" rel="noreferrer">
                          {att.name}
                        </a>
                        {att.size && <span className="sn-att-size">{att.size}</span>}
                        <button
                          type="button"
                          onClick={() =>
                            updateNote(activeNote.id, {
                              attachments: activeNote.attachments.filter((a) => a.id !== att.id)
                            })
                          }
                          aria-label={`Remove ${att.name}`}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

                <footer className="sn-tags-bar">
                  <div className="sn-tags-left">
                    {(activeNote.tags || []).map((tag) => (
                      <span key={tag} className="sn-tag-pill">
                        #{tag}
                        <button
                          type="button"
                          onClick={() =>
                            updateNote(activeNote.id, {
                              tags: activeNote.tags.filter((t) => t !== tag)
                            })
                          }
                          aria-label={`Remove tag ${tag}`}
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                    <form onSubmit={handleAddTag} className="sn-tag-form">
                      <input
                        type="text"
                        placeholder="Add a tag..."
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                      />
                    </form>
                  </div>

                  <div className="sn-tags-right">
                    <span className="sn-word-count">{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      hidden
                      accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.md"
                      onChange={(e) => attachFilesToNote(e.target.files)}
                    />
                    <button
                      type="button"
                      className="sn-icon-btn"
                      onClick={() => fileInputRef.current?.click()}
                      title="Attach PDF, document, or drop directly in note"
                      aria-label="Attach document"
                    >
                      <Paperclip size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="sn-icon-btn danger"
                      onClick={() => {
                        const deleted = activeNote;
                        const remaining = notes.filter((n) => n.id !== deleted.id);
                        deleteNote(deleted.id);
                        setActiveId(remaining[0]?.id || null);
                        showUndoToast(`Deleted "${deleted.title || 'Untitled Note'}"`, () => {
                          restoreNote(deleted);
                          setActiveId(deleted.id);
                        });
                      }}
                      title="Delete note"
                      aria-label="Delete note"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </footer>
              </>
            )}
          </>
        ) : (
          <div className="sn-empty-editor">
            <p>Select a note or create a new one.</p>
            <button type="button" className="agx-primary-btn" onClick={() => handleNewNote('General')}>
              <Plus size={15} /> New Note
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
