'use client';

/* PROTOTYPE — Three structurally distinct layouts for the AI Risk Radar modal,
 * switchable via ?variant=A|B|C while the modal is open.
 * Reads live window.__mentyRadarData (zero hardcoded counts) with a single fallback sample.
 */

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Search, Video, X } from 'lucide-react';
import './risk-radar-prototype.css';

const VARIANTS = [
  { key: 'A', label: 'A (Split Triage Dossier)' },
  { key: 'B', label: 'B (Risk Scatter Matrix)' },
  { key: 'C', label: 'C (Hairline Cohort Ledger)' }
];

const FALLBACK_DATA = {
  summary: { criticalCount: 1, warningCount: 0, safeCount: 0, averageCohortRiskScore: 45 },
  students: [
    {
      id: 'meera-nair',
      name: 'Meera Nair',
      rollNo: '22BCA041',
      course: 'BCA · Semester 4',
      attendance: 62,
      velocityDelta: 0,
      missedCourseworkCount: 2,
      daysSinceContact: 13,
      compositeScore: 45,
      riskTier: 'critical',
      riskLabel: 'Critical'
    }
  ]
};

function tierColor(tier) {
  if (tier === 'critical') return 'var(--rrp-coral)';
  if (tier === 'warning') return 'var(--rrp-amber)';
  return 'var(--rrp-mint)';
}

function tierLabel(tier) {
  if (tier === 'critical') return 'Critical';
  if (tier === 'warning') return 'Watchlist';
  return 'Safe';
}

export default function RiskRadarPrototype() {
  const [hostEl, setHostEl] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [variantKey, setVariantKey] = useState('A');
  const [radarData, setRadarData] = useState(() =>
    typeof window !== 'undefined' && window.__mentyRadarData
      ? window.__mentyRadarData
      : FALLBACK_DATA
  );
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const sync = () => {
      const modal = document.getElementById('cohortRiskRadarModal');
      const card = modal?.querySelector('.risk-radar-modal');
      if (!modal || !card) {
        setHostEl(null);
        setIsOpen(false);
        return;
      }
      setIsOpen(!modal.hasAttribute('hidden'));
      card.classList.add('rrp-host-active');
      let mount = document.getElementById('riskRadarProtoMount');
      if (!mount) {
        mount = document.createElement('div');
        mount.id = 'riskRadarProtoMount';
        card.appendChild(mount);
      }
      setHostEl((prev) => (prev === mount ? prev : mount));
      if (window.__mentyRadarData) {
        setRadarData(window.__mentyRadarData);
      }
    };
    sync();
    const id = setInterval(sync, 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onUpdate = (e) => {
      if (e?.detail) setRadarData(e.detail);
    };
    window.addEventListener('menty:radar-updated', onUpdate);
    return () => window.removeEventListener('menty:radar-updated', onUpdate);
  }, []);

  const currentIdx = VARIANTS.findIndex((v) => v.key === variantKey);
  const goVariant = (nextIdx) => {
    const wrapped = (nextIdx + VARIANTS.length) % VARIANTS.length;
    setVariantKey(VARIANTS[wrapped].key);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      if (e.key === 'ArrowLeft') goVariant(currentIdx - 1);
      if (e.key === 'ArrowRight') goVariant(currentIdx + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const closeModal = () => {
    document.getElementById('closeRiskRadarModal')?.click();
  };

  const students = radarData?.students || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filter !== 'all' && s.riskTier !== filter) return false;
      if (q && !`${s.name} ${s.rollNo} ${s.riskTier} ${s.course}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [students, filter, search]);

  const selected = useMemo(
    () => filtered.find((s) => s.id === selectedId) || filtered[0] || students[0] || null,
    [filtered, selectedId, students]
  );

  // Honest counts derived directly from the live student list
  const counts = {
    all: students.length,
    critical: students.filter((s) => s.riskTier === 'critical').length,
    warning: students.filter((s) => s.riskTier === 'warning').length,
    safe: students.filter((s) => s.riskTier === 'safe').length,
    avg:
      students.length > 0
        ? Math.round(students.reduce((sum, s) => sum + (s.compositeScore || 0), 0) / students.length)
        : 0
  };

  const handleQuickSync = (student) => {
    window.__mentyCareerToast?.(`Scheduled quick sync with ${student.name}`, 'success');
  };

  if (!hostEl) return null;

  return createPortal(
    <>
      <section className="rrp-root" aria-label="AI Risk Radar">
        <header className="rrp-head">
          <div>
            <h2 className="rrp-title">Risk Radar</h2>
            <p className="rrp-sub">Attendance velocity, missed labs, and mentor contact intervals</p>
          </div>
          <div className="rrp-head-right">
            <div className="rrp-stat-inline">
              <span className="rrp-stat-item is-critical">
                <strong>{counts.critical}</strong> Critical
              </span>
              <span className="rrp-stat-item is-warning">
                <strong>{counts.warning}</strong> Watchlist
              </span>
              <span className="rrp-stat-item is-safe">
                <strong>{counts.safe}</strong> Safe
              </span>
              <span className="rrp-stat-item">
                <strong>{counts.avg}</strong> Avg. risk
              </span>
            </div>
            <button type="button" className="rrp-close-btn" onClick={closeModal} aria-label="Close Risk Radar">
              <X size={16} />
            </button>
          </div>
        </header>

        {/* VARIANT A — Split Triage Dossier */}
        {variantKey === 'A' && (
          <div className="rrp-split">
            <aside className="rrp-queue">
              <div className="rrp-queue-head">
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--rrp-subtle)' }} />
                  <input
                    className="rrp-search"
                    placeholder="Search student or roll no."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="rrp-filter-row">
                  {['all', 'critical', 'warning', 'safe'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`rrp-chip ${filter === f ? 'is-active' : ''}`}
                      onClick={() => setFilter(f)}
                    >
                      {f === 'all' ? `All (${counts.all})` : `${tierLabel(f)} (${counts[f]})`}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                {filtered.length === 0 ? (
                  <div style={{ padding: 24, fontSize: '0.84rem', color: 'var(--rrp-subtle)', textAlign: 'center' }}>
                    No mentees in this filter
                  </div>
                ) : (
                  filtered.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`rrp-queue-row ${selected?.id === s.id ? 'is-selected' : ''}`}
                      onClick={() => setSelectedId(s.id)}
                    >
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.88rem', fontWeight: 500 }}>{s.name}</strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--rrp-subtle)' }}>{s.rollNo}</span>
                      </div>
                      <span className={`rrp-tier-pill is-${s.riskTier}`}>
                        {s.attendance}%
                      </span>
                    </button>
                  ))
                )}
              </div>
            </aside>

            {selected && (
              <div className="rrp-dossier">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 500 }}>{selected.name}</h3>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--rrp-muted)' }}>
                      {selected.rollNo} · {selected.course}
                    </p>
                  </div>
                  <span className={`rrp-tier-pill is-${selected.riskTier}`}>
                    <span className="rrp-dot" />
                    {tierLabel(selected.riskTier)} · {selected.compositeScore}/100
                  </span>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--rrp-subtle)', marginBottom: 6 }}>
                    <span>Composite risk score</span>
                    <span style={{ fontFamily: 'var(--rrp-font-mono)', color: 'var(--rrp-ink)' }}>{selected.compositeScore} / 100</span>
                  </div>
                  <div className="rrp-score-bar-track">
                    <div
                      className="rrp-score-bar-fill"
                      style={{ width: `${selected.compositeScore}%`, background: tierColor(selected.riskTier) }}
                    />
                  </div>
                </div>

                <div className="rrp-facts-4">
                  <div>
                    <span className="rrp-fact-k">Attendance</span>
                    <span className="rrp-fact-v" style={{ color: selected.attendance < 70 ? 'var(--rrp-coral)' : undefined }}>{selected.attendance}%</span>
                  </div>
                  <div>
                    <span className="rrp-fact-k">Velocity slope</span>
                    <span className="rrp-fact-v">{selected.velocityDelta >= 0 ? '+' : ''}{selected.velocityDelta.toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="rrp-fact-k">Missed labs</span>
                    <span className="rrp-fact-v">{selected.missedCourseworkCount}</span>
                  </div>
                  <div>
                    <span className="rrp-fact-k">Last contact</span>
                    <span className="rrp-fact-v">{selected.daysSinceContact}d ago</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button type="button" className="rrp-btn rrp-btn-primary" onClick={() => handleQuickSync(selected)}>
                    <Video size={14} /> Schedule quick sync
                  </button>
                  <button type="button" className="rrp-btn rrp-btn-secondary" onClick={closeModal}>
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VARIANT B — Risk Scatter Matrix */}
        {variantKey === 'B' && (
          <div className="rrp-matrix-grid">
            <div className="rrp-plot-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--rrp-subtle)' }}>
                <span>Attendance % vs. Risk Score</span>
                <span>75% statutory threshold</span>
              </div>
              <svg viewBox="0 0 600 320" width="100%" height="300" role="img" aria-label="Risk scatter matrix">
                <rect x="44" y="16" width="536" height="264" fill="rgba(243,241,236,0.02)" stroke="rgba(243,241,236,0.09)" rx="8" />
                {/* 75% vertical statutory line */}
                <line x1={44 + 0.75 * 536} y1="16" x2={44 + 0.75 * 536} y2="280" stroke="#3ea98a" strokeDasharray="4 4" strokeWidth="1.5" />
                <text x={44 + 0.75 * 536 - 6} y="32" fill="#3ea98a" fontSize="10" textAnchor="end" fontFamily="monospace">75%</text>
                {/* Axis labels */}
                <text x="312" y="304" fill="#848078" fontSize="11" textAnchor="middle">Attendance %</text>
                <text x="16" y="150" fill="#848078" fontSize="11" textAnchor="middle" transform="rotate(-90 16 150)">Risk Score</text>
                {students.map((s) => {
                  const cx = 44 + (Math.max(0, Math.min(100, s.attendance)) / 100) * 536;
                  const cy = 280 - (Math.max(0, Math.min(100, s.compositeScore)) / 100) * 264;
                  const active = selected?.id === s.id;
                  return (
                    <g key={s.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(s.id)}>
                      {active && <circle cx={cx} cy={cy} r="18" fill={tierColor(s.riskTier)} opacity="0.2" />}
                      <circle cx={cx} cy={cy} r={active ? 9 : 7} fill={tierColor(s.riskTier)} />
                      <text x={cx} y={cy - 14} fill="#f3f1ec" fontSize="11" textAnchor="middle" fontWeight={active ? 600 : 400}>
                        {s.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {selected && (
              <aside className="rrp-side-card">
                <span className={`rrp-tier-pill is-${selected.riskTier}`} style={{ alignSelf: 'flex-start' }}>
                  <span className="rrp-dot" /> {tierLabel(selected.riskTier)}
                </span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 500 }}>{selected.name}</h3>
                  <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--rrp-muted)' }}>
                    {selected.rollNo} · {selected.course}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--rrp-line)', paddingTop: 14, fontSize: '0.84rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--rrp-subtle)' }}>Attendance</span>
                    <strong>{selected.attendance}%</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--rrp-subtle)' }}>Risk score</span>
                    <strong>{selected.compositeScore}/100</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--rrp-subtle)' }}>Missed labs</span>
                    <strong>{selected.missedCourseworkCount}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--rrp-subtle)' }}>Last contact</span>
                    <strong>{selected.daysSinceContact}d ago</strong>
                  </div>
                </div>
                <button type="button" className="rrp-btn rrp-btn-primary" style={{ marginTop: 'auto' }} onClick={() => handleQuickSync(selected)}>
                  <Video size={14} /> Quick Sync
                </button>
              </aside>
            )}
          </div>
        )}

        {/* VARIANT C — Unslopped Hairline Cohort Ledger */}
        {variantKey === 'C' && (
          <div className="rrp-ledger">
            <div className="rrp-ledger-row rrp-ledger-head">
              <span>Mentee</span>
              <span>Attn</span>
              <span className="rrp-hide-sm">Slope</span>
              <span className="rrp-hide-sm">Labs</span>
              <span className="rrp-hide-sm">Contact</span>
              <span>Risk score</span>
              <span />
            </div>
            {filtered.map((s) => (
              <div key={s.id} className="rrp-ledger-row">
                <div>
                  <strong style={{ display: 'block', fontWeight: 500 }}>{s.name}</strong>
                  <span style={{ fontSize: '0.74rem', color: 'var(--rrp-subtle)' }}>{s.rollNo} · {s.course}</span>
                </div>
                <span style={{ color: s.attendance < 70 ? 'var(--rrp-coral)' : 'var(--rrp-ink)' }}>{s.attendance}%</span>
                <span className="rrp-hide-sm" style={{ color: 'var(--rrp-muted)' }}>
                  {s.velocityDelta >= 0 ? '+' : ''}{s.velocityDelta.toFixed(1)}%
                </span>
                <span className="rrp-hide-sm" style={{ color: s.missedCourseworkCount > 0 ? 'var(--rrp-amber)' : 'var(--rrp-muted)' }}>
                  {s.missedCourseworkCount} missed
                </span>
                <span className="rrp-hide-sm" style={{ color: 'var(--rrp-muted)' }}>{s.daysSinceContact}d ago</span>
                <span className={`rrp-tier-pill is-${s.riskTier}`}>
                  <span className="rrp-dot" />
                  {s.compositeScore}/100 · {tierLabel(s.riskTier)}
                </span>
                <button type="button" className="rrp-btn rrp-btn-secondary" onClick={() => handleQuickSync(s)}>
                  <Video size={13} /> Sync
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {import.meta.env.DEV && isOpen && (
        <div className="rrp-switcher" role="region" aria-label="Risk Radar prototype switcher">
          <button type="button" className="rrp-sw-btn" onClick={() => goVariant(currentIdx - 1)} aria-label="Previous variant">
            <ChevronLeft size={16} />
          </button>
          <span className="rrp-sw-label">
            <span className="rrp-sw-tag">PROTO</span>
            {VARIANTS[currentIdx].label}
          </span>
          <button type="button" className="rrp-sw-btn" onClick={() => goVariant(currentIdx + 1)} aria-label="Next variant">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </>,
    hostEl
  );
}
