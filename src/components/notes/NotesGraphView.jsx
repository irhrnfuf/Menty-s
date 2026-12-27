'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import './notes-graph-view.css';

function hashAngle(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 360) * (Math.PI / 180);
}

function buildGraphData(notes) {
  const safeNotes = Array.isArray(notes) ? notes : [];
  const subjectCounts = new Map();
  for (const n of safeNotes) {
    const sub = (n.subject || 'General').trim() || 'General';
    subjectCounts.set(sub, (subjectCounts.get(sub) || 0) + 1);
  }

  const subjects = Array.from(subjectCounts.keys()).sort((a, b) => a.localeCompare(b));
  const nodes = [];
  const edges = [];

  // Place subject hubs on a balanced ring
  const hubRadius = Math.max(115, subjects.length * 36);
  const hubCoords = new Map();

  subjects.forEach((sub, idx) => {
    const angle = (idx / Math.max(1, subjects.length)) * Math.PI * 2 - Math.PI / 2;
    const x = subjects.length === 1 ? 0 : Math.cos(angle) * hubRadius;
    const y = subjects.length === 1 ? 0 : Math.sin(angle) * hubRadius;
    hubCoords.set(sub, { x, y, angle });
    nodes.push({
      id: `sub:${sub}`,
      kind: 'subject',
      label: sub,
      subject: sub,
      count: subjectCounts.get(sub) || 0,
      r: 9,
      x,
      y,
      vx: 0,
      vy: 0,
      phaseX: hashAngle(`px:${sub}`),
      phaseY: hashAngle(`py:${sub}`),
      speed: 0.42 + (idx % 3) * 0.09
    });
  });

  // Place note nodes around their subject hub
  const perSubIndex = new Map();
  const titleToNodeId = new Map();

  safeNotes.forEach((note) => {
    const sub = (note.subject || 'General').trim() || 'General';
    const count = subjectCounts.get(sub) || 1;
    const localIdx = perSubIndex.get(sub) || 0;
    perSubIndex.set(sub, localIdx + 1);

    const hub = hubCoords.get(sub) || { x: 0, y: 0, angle: 0 };
    const spread = (localIdx / Math.max(1, count)) * Math.PI * 2 + hashAngle(note.id || note.title || '') * 0.25;
    const dist = 68 + (localIdx % 3) * 20;
    const nodeId = `note:${note.id}`;

    if (note.title && note.title.trim()) {
      titleToNodeId.set(note.title.trim().toLowerCase(), nodeId);
    }

    nodes.push({
      id: nodeId,
      kind: 'note',
      noteId: note.id,
      label: note.title?.trim() || 'Untitled Note',
      preview: (note.body || '').trim().slice(0, 96),
      subject: sub,
      pinned: Boolean(note.pinned),
      r: note.pinned ? 6.5 : 5.5,
      x: hub.x + Math.cos(spread) * dist,
      y: hub.y + Math.sin(spread) * dist,
      vx: 0,
      vy: 0,
      phaseX: hashAngle(`px:${note.id}`),
      phaseY: hashAngle(`py:${note.id}`),
      speed: 0.55 + ((localIdx + count) % 4) * 0.11
    });

    edges.push({
      id: `e-sub-${note.id}`,
      source: `sub:${sub}`,
      target: nodeId,
      kind: 'subject'
    });
  });

  // Tag edges between notes sharing a tag
  const tagBuckets = new Map();
  safeNotes.forEach((note) => {
    (note.tags || []).forEach((tag) => {
      const clean = String(tag || '').trim().toLowerCase();
      if (!clean) return;
      if (!tagBuckets.has(clean)) tagBuckets.set(clean, []);
      tagBuckets.get(clean).push(`note:${note.id}`);
    });
  });

  const seenPairs = new Set();
  tagBuckets.forEach((bucket, tag) => {
    for (let i = 0; i < bucket.length; i += 1) {
      for (let j = i + 1; j < bucket.length; j += 1) {
        const a = bucket[i];
        const b = bucket[j];
        const key = a < b ? `${a}|${b}` : `${b}|${a}`;
        if (seenPairs.has(key)) continue;
        seenPairs.add(key);
        edges.push({
          id: `e-tag-${key}`,
          source: a,
          target: b,
          kind: 'tag',
          tag
        });
      }
    }
  });

  // [[WikiLink]] edges from note bodies
  const wikiRegex = /\[\[([^\]]+)\]\]/g;
  safeNotes.forEach((note) => {
    const body = note.body || '';
    let match;
    while ((match = wikiRegex.exec(body)) !== null) {
      const targetTitle = match[1].trim().toLowerCase();
      const targetNodeId = titleToNodeId.get(targetTitle);
      const sourceNodeId = `note:${note.id}`;
      if (targetNodeId && targetNodeId !== sourceNodeId) {
        const key = sourceNodeId < targetNodeId ? `${sourceNodeId}|${targetNodeId}` : `${targetNodeId}|${sourceNodeId}`;
        if (!seenPairs.has(`wiki:${key}`)) {
          seenPairs.add(`wiki:${key}`);
          edges.push({
            id: `e-wiki-${key}`,
            source: sourceNodeId,
            target: targetNodeId,
            kind: 'link'
          });
        }
      }
    }
  });

  return { nodes, edges };
}

function stepPhysics(nodes, edges, pinnedDragId, hoveredNodeId = null, timeSec = 0, ambient = false) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const REPULSION = 3100;
  const SPRING_K = 0.02;
  const GRAVITY = 0.0065;
  const DAMPING = 0.86;

  // Pairwise repulsion so labels stay cleanly separated even while drifting
  for (let i = 0; i < nodes.length; i += 1) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j += 1) {
      const b = nodes[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy + 25;
      const dist = Math.sqrt(distSq);
      const minGap = a.kind === 'subject' && b.kind === 'subject' ? 195 : 118;
      const force = REPULSION / distSq + (dist < minGap ? (minGap - dist) * 0.048 : 0);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      if (a.id !== pinnedDragId && a.id !== hoveredNodeId) {
        a.vx -= fx;
        a.vy -= fy;
      }
      if (b.id !== pinnedDragId && b.id !== hoveredNodeId) {
        b.vx += fx;
        b.vy += fy;
      }
    }
  }

  // Edge springs
  for (const e of edges) {
    const a = byId.get(e.source);
    const b = byId.get(e.target);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const ideal = e.kind === 'subject' ? 96 : 132;
    const pull = (dist - ideal) * SPRING_K;
    const fx = (dx / dist) * pull;
    const fy = (dy / dist) * pull;
    if (a.id !== pinnedDragId && a.id !== hoveredNodeId) {
      a.vx += fx;
      a.vy += fy;
    }
    if (b.id !== pinnedDragId && b.id !== hoveredNodeId) {
      b.vx -= fx;
      b.vy -= fy;
    }
  }

  // Gentle centering gravity + continuous organic drift (linear-phase harmonic buoyancy)
  let energy = 0;
  for (const n of nodes) {
    if (n.id === pinnedDragId) {
      n.vx = 0;
      n.vy = 0;
      continue;
    }
    if (n.id === hoveredNodeId) {
      // Steadily damp hovered node so clicking is effortless while neighbors stay alive
      n.vx *= 0.6;
      n.vy *= 0.6;
      n.x += n.vx;
      n.y += n.vy;
      continue;
    }

    if (ambient) {
      const amp = n.kind === 'subject' ? 0.042 : 0.068;
      const spd = n.speed || 0.55;
      n.vx += Math.cos(timeSec * spd + (n.phaseX || 0)) * amp;
      n.vy += Math.sin(timeSec * spd * 0.87 + (n.phaseY || 0)) * amp;
    }

    n.vx += -n.x * GRAVITY;
    n.vy += -n.y * GRAVITY;
    n.vx *= DAMPING;
    n.vy *= DAMPING;
    n.x += n.vx;
    n.y += n.vy;
    energy += Math.abs(n.vx) + Math.abs(n.vy);
  }
  return energy;
}

export default function NotesGraphView({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNoteInSubject,
  onClose
}) {
  const containerRef = useRef(null);
  const nodesRef = useRef([]);
  const edgesRef = useRef([]);
  const rafRef = useRef(0);
  const dragRef = useRef(null);
  const panRef = useRef(null);

  const [renderTick, setRenderTick] = useState(0);
  const [hoveredId, setHoveredId] = useState(null);
  const hoveredIdRef = useRef(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });

  useEffect(() => {
    hoveredIdRef.current = hoveredId;
  }, [hoveredId]);

  const graphKey = useMemo(
    () =>
      (notes || [])
        .map((n) => `${n.id}:${n.title}:${n.subject}:${n.pinned ? 1 : 0}:${(n.tags || []).join(',')}`)
        .join('|'),
    [notes]
  );

  const runSimulation = useCallback((instant = false) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (instant) {
      for (let i = 0; i < 110; i += 1) {
        stepPhysics(nodesRef.current, edgesRef.current, null, null, 0, false);
      }
      setRenderTick((t) => t + 1);
      return;
    }
    const tick = (nowMs) => {
      const draggingId = dragRef.current?.nodeId || null;
      const timeSec = nowMs * 0.001;
      stepPhysics(
        nodesRef.current,
        edgesRef.current,
        draggingId,
        hoveredIdRef.current,
        timeSec,
        true
      );
      setRenderTick((t) => t + 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const { nodes, edges } = buildGraphData(notes);
    nodesRef.current = nodes;
    edgesRef.current = edges;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Pre-relax 45 ticks so the graph enters already organized rather than exploding
    for (let i = 0; i < (prefersReduced ? 110 : 45); i += 1) {
      stepPhysics(nodesRef.current, edgesRef.current, null);
    }
    setRenderTick((t) => t + 1);
    if (!prefersReduced) {
      runSimulation(false);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [graphKey, notes, runSimulation]);

  // Adjacency map for Obsidian-style hover highlight
  const adjacency = useMemo(() => {
    const map = new Map();
    for (const e of edgesRef.current) {
      if (!map.has(e.source)) map.set(e.source, new Set());
      if (!map.has(e.target)) map.set(e.target, new Set());
      map.get(e.source).add(e.target);
      map.get(e.target).add(e.source);
    }
    return map;
  }, [renderTick]);

  const activeFocusId = hoveredId || (selectedSubject ? `sub:${selectedSubject}` : null);

  const isNodeHighlighted = (id) => {
    if (!activeFocusId) return true;
    if (id === activeFocusId) return true;
    return adjacency.get(activeFocusId)?.has(id) || false;
  };

  const isEdgeHighlighted = (edge) => {
    if (!activeFocusId) return true;
    return edge.source === activeFocusId || edge.target === activeFocusId;
  };

  const clientToWorld = (clientX, clientY) => {
    const el = containerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: (clientX - rect.left - rect.width / 2 - camera.x) / camera.zoom,
      y: (clientY - rect.top - rect.height / 2 - camera.y) / camera.zoom
    };
  };

  const handleNodePointerDown = (e, node) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      moved: false
    };
    runSimulation(false);
  };

  const handleNodePointerMove = (e, node) => {
    const d = dragRef.current;
    if (!d || d.nodeId !== node.id) return;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 4) {
      d.moved = true;
    }
    const world = clientToWorld(e.clientX, e.clientY);
    node.x = world.x;
    node.y = world.y;
    setRenderTick((t) => t + 1);
  };

  const handleNodePointerUp = (e, node) => {
    const d = dragRef.current;
    if (!d || d.nodeId !== node.id) return;
    const wasClick = !d.moved;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore capture errors
    }

    if (wasClick) {
      if (node.kind === 'note' && node.noteId) {
        onSelectNote?.(node.noteId);
      } else if (node.kind === 'subject') {
        setSelectedSubject((prev) => (prev === node.subject ? null : node.subject));
      }
    }
  };

  const handleCanvasPointerDown = (e) => {
    if (e.button !== 0) return;
    panRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      camX: camera.x,
      camY: camera.y,
      moved: false
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleCanvasPointerMove = (e) => {
    const p = panRef.current;
    if (!p) return;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    if (Math.hypot(dx, dy) > 4) p.moved = true;
    setCamera((prev) => ({ ...prev, x: p.camX + dx, y: p.camY + dy }));
  };

  const handleCanvasPointerUp = (e) => {
    const p = panRef.current;
    if (!p) return;
    if (!p.moved) setSelectedSubject(null);
    panRef.current = null;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    setCamera((prev) => ({
      ...prev,
      zoom: Math.min(2.2, Math.max(0.45, Number((prev.zoom * factor).toFixed(3))))
    }));
  };

  const nodes = nodesRef.current;
  const edges = edgesRef.current;
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes, renderTick]);
  const hoveredNode = hoveredId ? nodeMap.get(hoveredId) : null;
  const subjectCount = nodes.filter((n) => n.kind === 'subject').length;
  const noteCount = nodes.filter((n) => n.kind === 'note').length;

  return (
    <div
      ref={containerRef}
      className="ngv-root"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={handleCanvasPointerUp}
      onPointerCancel={handleCanvasPointerUp}
      onWheel={handleWheel}
    >
      {/* Top-left subtle graph summary */}
      <div className="ngv-hud-top">
        <div className="ngv-hud-title">
          <span>Knowledge Graph</span>
          <span className="ngv-hud-stats">
            {noteCount} {noteCount === 1 ? 'note' : 'notes'} · {subjectCount}{' '}
            {subjectCount === 1 ? 'subject' : 'subjects'}
          </span>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <svg className="ngv-svg" role="img" aria-label="Interactive notes knowledge graph">
        <g
          style={{
            transform: `translate(calc(50% + ${camera.x}px), calc(50% + ${camera.y}px)) scale(${camera.zoom})`,
            transformOrigin: '0 0'
          }}
        >
          {/* Edges */}
          {edges.map((edge) => {
            const s = nodeMap.get(edge.source);
            const t = nodeMap.get(edge.target);
            if (!s || !t) return null;
            const hi = isEdgeHighlighted(edge);
            return (
              <line
                key={edge.id}
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                className={`ngv-edge ngv-edge--${edge.kind} ${hi ? 'is-hi' : 'is-dim'}`}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const hi = isNodeHighlighted(node.id);
            const isCurrent = node.kind === 'note' && node.noteId === activeNoteId;
            const isHub = node.kind === 'subject';
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className={`ngv-node ${isHub ? 'is-subject' : 'is-note'} ${isCurrent ? 'is-current' : ''} ${hi ? 'is-hi' : 'is-dim'}`}
                tabIndex={0}
                role="button"
                aria-label={isHub ? `Subject ${node.label} (${node.count} notes)` : `Open note ${node.label}`}
                onPointerEnter={() => setHoveredId(node.id)}
                onPointerLeave={() => setHoveredId((prev) => (prev === node.id ? null : prev))}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                onPointerMove={(e) => handleNodePointerMove(e, node)}
                onPointerUp={(e) => handleNodePointerUp(e, node)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (node.kind === 'note' && node.noteId) onSelectNote?.(node.noteId);
                    else if (node.kind === 'subject') {
                      setSelectedSubject((prev) => (prev === node.subject ? null : node.subject));
                    }
                  }
                }}
              >
                {/* Invisible generous hit circle */}
                <circle r={Math.max(16, node.r + 8)} fill="transparent" />
                <circle
                  r={node.r}
                  className={`ngv-dot ${isHub ? 'ngv-dot--subject' : 'ngv-dot--note'} ${node.pinned ? 'is-pinned' : ''}`}
                />
                <text y={node.r + 14} textAnchor="middle" className="ngv-label">
                  {node.label.length > 26 ? `${node.label.slice(0, 25)}…` : node.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom-left inspection pill (hovered node or focused subject) */}
      <div className="ngv-hud-bottom-left">
        {selectedSubject && !hoveredNode ? (
          <div className="ngv-inspect-pill">
            <span className="ngv-inspect-label">{selectedSubject}</span>
            <button
              type="button"
              className="ngv-inspect-action"
              onClick={() => onCreateNoteInSubject?.(selectedSubject)}
            >
              <Plus size={12} />
              <span>New note here</span>
            </button>
          </div>
        ) : hoveredNode ? (
          <div className="ngv-inspect-pill">
            <span className="ngv-inspect-label">{hoveredNode.label}</span>
            <span className="ngv-inspect-meta">
              {hoveredNode.kind === 'subject'
                ? `${hoveredNode.count} ${hoveredNode.count === 1 ? 'note' : 'notes'} · click to focus`
                : `${hoveredNode.subject} · click to open`}
            </span>
          </div>
        ) : (
          <span className="ngv-hint">
            Click a note to open · Drag nodes to arrange · Use [[Note Title]] or #tags to connect notes
          </span>
        )}
      </div>

      {/* Bottom-right zoom controls */}
      <div className="ngv-zoom-controls" onPointerDown={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="ngv-zoom-btn"
          onClick={() => setCamera((c) => ({ ...c, zoom: Math.min(2.2, Number((c.zoom * 1.18).toFixed(2))) }))}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus size={14} />
        </button>
        <button
          type="button"
          className="ngv-zoom-btn"
          onClick={() => setCamera((c) => ({ ...c, zoom: Math.max(0.45, Number((c.zoom / 1.18).toFixed(2))) }))}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          className="ngv-zoom-btn"
          onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}
          aria-label="Reset graph view"
          title="Reset view"
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  );
}
