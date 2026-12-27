'use client';

import { useMemo, useState } from 'react';
import './dean-cohort-treemap.css';

const DEPT_SUB_SHARES = {
  BCA: { compliant: 4, followUp: 2, atRisk: 2 },
  CSE: { compliant: 6, followUp: 2, atRisk: 0 },
  ECE: { compliant: 5, followUp: 3, atRisk: 0 },
  MBA: { compliant: 6, followUp: 2, atRisk: 0 }
};

export default function DeanCohortTreemap({ departments = [], riskDist = [], totalStudents = 32 }) {
  const [hovered, setHovered] = useState(null);

  const clusters = useMemo(() => {
    const riskByDept = new Map(
      (riskDist || []).map((r) => [String(r.code || r.department || '').toUpperCase(), Number(r.count || 0)])
    );

    const base =
      departments.length > 0
        ? departments
        : [
            { code: 'BCA', name: 'Computer Applications', attendance: 79, followUp: 78 },
            { code: 'CSE', name: 'Computer Science & Engineering', attendance: 89, followUp: 92 },
            { code: 'ECE', name: 'Electronics & Communication', attendance: 86, followUp: 84 },
            { code: 'MBA', name: 'School of Management', attendance: 91, followUp: 88 }
          ];

    return base.map((d) => {
      const code = String(d.code || '').toUpperCase();
      const preset = DEPT_SUB_SHARES[code] || { compliant: 5, followUp: 2, atRisk: 1 };
      const liveRisk = riskByDept.get(code) ?? riskByDept.get(String(d.name || '').toUpperCase());
      const atRisk = typeof liveRisk === 'number' && liveRisk > 0 ? liveRisk : preset.atRisk;
      const total = Math.max(atRisk + 1, preset.compliant + preset.followUp + preset.atRisk);
      const remaining = Math.max(0, total - atRisk);
      const followUp = Math.min(remaining, preset.followUp);
      const compliant = Math.max(0, remaining - followUp);

      const tiles = [
        { id: `${code}-compliant`, label: 'Compliant', shortLabel: 'Compliant', count: compliant, toneStep: 1 },
        { id: `${code}-followup`, label: 'Followed Up', shortLabel: 'Follow-up', count: followUp, toneStep: 2 },
        { id: `${code}-atrisk`, label: 'At-Risk', shortLabel: 'At-Risk', count: atRisk, toneStep: 3 }
      ].filter((t) => t.count > 0);

      return {
        code,
        name: d.name,
        total,
        tiles
      };
    });
  }, [departments, riskDist]);

  const grandTotal = useMemo(
    () => clusters.reduce((sum, c) => sum + c.total, 0) || totalStudents || 32,
    [clusters, totalStudents]
  );

  return (
    <section className="dct-card" aria-label="Cohort distribution by school">
      <div className="dct-header">
        <div>
          <span className="da-kicker">02 · SCHOOL &amp; COHORT BREAKDOWN</span>
          <div className="dct-headline-row">
            <h3>Cohort Distribution by School</h3>
            <span className="dct-total">{grandTotal} students</span>
          </div>
        </div>

        <div className="dct-meta-right">
          {hovered ? (
            <span className="dct-readout">
              <strong>{hovered.school}</strong> · {hovered.label} ·{' '}
              <strong>
                {hovered.count} {hovered.count === 1 ? 'student' : 'students'}
              </strong>{' '}
              ({Math.round((hovered.count / hovered.schoolTotal) * 100)}% of {hovered.code})
            </span>
          ) : (
            <span className="dct-hint">Hover any tile to inspect school sub-cohort share</span>
          )}
        </div>
      </div>

      <div className={`dct-treemap ${hovered ? 'has-hover' : ''}`}>
        {clusters.map((cluster) => {
          const primaryTile = cluster.tiles[0];
          const secondaryTiles = cluster.tiles.slice(1);
          const primaryFlex = primaryTile ? Math.max(1.1, primaryTile.count) : 1;
          const secondarySum = secondaryTiles.reduce((s, t) => s + t.count, 0) || 1;

          return (
            <div key={cluster.code} className={`dct-cluster dept-${cluster.code.toLowerCase()}`}>
              <div className="dct-cluster-head">
                <span className="dct-cluster-name">{cluster.name}</span>
                <span className="dct-cluster-code">{cluster.code}</span>
              </div>

              <div className="dct-cluster-body">
                {primaryTile && (() => {
                  const pct = Math.round((primaryTile.count / cluster.total) * 100);
                  const payload = {
                    id: primaryTile.id,
                    code: cluster.code,
                    school: cluster.name,
                    schoolTotal: cluster.total,
                    label: primaryTile.label,
                    count: primaryTile.count
                  };
                  return (
                    <button
                      type="button"
                      style={{ flex: primaryFlex }}
                      className={`dct-tile step-${primaryTile.toneStep} ${
                        hovered?.id === primaryTile.id ? 'is-hovered' : ''
                      }`}
                      title={`${cluster.name} · ${primaryTile.label}: ${primaryTile.count} students (${pct}%)`}
                      onPointerEnter={() => setHovered(payload)}
                      onPointerLeave={() => setHovered((prev) => (prev?.id === primaryTile.id ? null : prev))}
                      onFocus={() => setHovered(payload)}
                      onBlur={() => setHovered((prev) => (prev?.id === primaryTile.id ? null : prev))}
                    >
                      <span className="dct-tile-label">{primaryTile.label}</span>
                      <strong className="dct-tile-val">
                        {primaryTile.count} <small>{pct}%</small>
                      </strong>
                    </button>
                  );
                })()}

                {secondaryTiles.length > 0 && (
                  <div className="dct-sub-col" style={{ flex: secondarySum }}>
                    {secondaryTiles.map((tile) => {
                      const pct = Math.round((tile.count / cluster.total) * 100);
                      const payload = {
                        id: tile.id,
                        code: cluster.code,
                        school: cluster.name,
                        schoolTotal: cluster.total,
                        label: tile.label,
                        count: tile.count
                      };
                      const displayLabel = pct <= 38 ? tile.shortLabel : tile.label;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          style={{ flex: Math.max(1, tile.count) }}
                          className={`dct-tile step-${tile.toneStep} ${
                            hovered?.id === tile.id ? 'is-hovered' : ''
                          }`}
                          title={`${cluster.name} · ${tile.label}: ${tile.count} students (${pct}%)`}
                          onPointerEnter={() => setHovered(payload)}
                          onPointerLeave={() => setHovered((prev) => (prev?.id === tile.id ? null : prev))}
                          onFocus={() => setHovered(payload)}
                          onBlur={() => setHovered((prev) => (prev?.id === tile.id ? null : prev))}
                        >
                          <span className="dct-tile-label">{displayLabel}</span>
                          <strong className="dct-tile-val">
                            {tile.count} <small>{pct}%</small>
                          </strong>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
