'use client';

/* Student Services Studio — Form 4B Medical Condonation
 * Promoted from Prototype Variant A (Split Dossier Studio) with:
 * - Interactive 3-section accordion (Absence details, Medical authority, Supporting certificate)
 * - Precision 3-segment filing progress meter (solid amber partial / mint complete, zero gradient slop)
 * - Live printable #fcfbf8 official Form 4B paper sheet with honest lifecycle status
 * - Accessible drag-and-drop upload, inline validation, and live backend submission
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileCheck2,
  Printer,
  UploadCloud,
  X
} from 'lucide-react';
import { SignaturePad } from '../common/SignaturePad.jsx';
import { SlideToConfirm } from '../common/SlideToConfirm.jsx';
import {
  SIGNATURE_H,
  SIGNATURE_W,
  renderSignaturePieces
} from '../common/signatureUtils.jsx';
import './student-services-studio.css';

const SECTIONS = [
  { id: 'absence', num: 1, title: 'Absence details', short: 'Absence', counted: true },
  { id: 'authority', num: 2, title: 'Medical authority', short: 'Authority', counted: true },
  { id: 'proof', num: 3, title: 'Supporting certificate', short: 'Proof', counted: false },
  { id: 'signature', num: 4, title: 'Student signature', short: 'Signature', counted: true }
];

const METER_SECTIONS = SECTIONS.filter((s) => s.counted);

const LIFECYCLE_STEPS = [
  { id: 'submitted', label: '1. Submitted' },
  { id: 'mentor', label: '2. Mentor review' },
  { id: 'dean', label: '3. Dean seal' },
  { id: 'cleared', label: '4. Hall ticket' }
];

function AnimatedPct({ value }) {
  const ref = useRef(null);
  const currentRef = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || currentRef.current === value) {
      currentRef.current = value;
      el.textContent = `${Math.round(value)}%`;
      return;
    }
    const obj = { val: currentRef.current };
    const tween = gsap.to(obj, {
      val: value,
      duration: 0.36,
      ease: 'power3.out',
      onUpdate: () => {
        if (ref.current) ref.current.textContent = `${Math.round(obj.val)}%`;
      },
      onComplete: () => {
        currentRef.current = value;
      }
    });
    return () => {
      tween.kill();
      currentRef.current = obj.val;
    };
  }, [value]);

  return (
    <span ref={ref} className={`sss-meter-pct ${value === 100 ? 'is-complete' : ''}`}>
      {Math.round(value)}%
    </span>
  );
}

const CONFETTI_COLORS = ['#d8ad60', '#d97962', '#c8b078', '#f3f1ec', '#e5c17b', '#c9654e'];

function createMiniConfetti(rect) {
  const count = 44;
  const baseLeft = rect ? rect.left : window.innerWidth * 0.35;
  const baseWidth = rect ? rect.width : 320;
  const baseTop = rect ? rect.top + rect.height * 0.45 : window.innerHeight * 0.65;

  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const originX = baseLeft + baseWidth * (0.12 + t * 0.76);
    const spreadAngle = -Math.PI * 0.88 + t * (Math.PI * 0.76) + (Math.random() - 0.5) * 0.28;
    const dist = 75 + Math.random() * 145;
    const dx = Math.round(Math.cos(spreadAngle) * dist);
    const dyPeak = Math.round(Math.sin(spreadAngle) * dist - 22);
    const dyEnd = Math.round(dyPeak + 54 + Math.random() * 48);
    return {
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      left: originX,
      top: baseTop,
      dx: `${dx}px`,
      dyPeak: `${dyPeak}px`,
      dy: `${dyEnd}px`,
      rot: `${Math.round((Math.random() - 0.5) * 640)}deg`,
      dur: `${820 + Math.round(Math.random() * 380)}ms`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      round: i % 3 === 0,
      w: i % 3 === 0 ? 7 : 6 + (i % 3) * 2,
      h: i % 3 === 0 ? 7 : 10 + (i % 2) * 3
    };
  });
}

export default function StudentServicesStudio() {
  const [hostEl, setHostEl] = useState(null);
  const [openSection, setOpenSection] = useState('absence');
  const [form, setForm] = useState({
    reason: '',
    dates: '',
    hospital: '',
    doctorReg: '',
    fileName: '',
    fileSize: ''
  });
  const [errors, setErrors] = useState({});
  const [isDrag, setIsDrag] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signatureData, setSignatureData] = useState({ signed: false, strokes: [] });
  const [status, setStatus] = useState('NOT_SUBMITTED'); // NOT_SUBMITTED | SUBMITTED_PENDING_REVIEW | RECOMMENDED_BY_MENTOR | APPROVED_BY_DEAN
  const [confetti, setConfetti] = useState([]);
  const submitRowRef = useRef(null);
  const confettiTimerRef = useRef(0);
  const fileInputRef = useRef(null);
  const sigCloseTimerRef = useRef(0);
  const focusTimerRef = useRef(0);

  useEffect(() => () => {
    clearTimeout(sigCloseTimerRef.current);
    clearTimeout(confettiTimerRef.current);
    clearTimeout(focusTimerRef.current);
  }, []);

  const focusField = (id, sectionToOpen = null) => {
    if (sectionToOpen) {
      setOpenSection(sectionToOpen);
    }
    clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => {
      document.getElementById(id)?.focus();
    }, sectionToOpen ? 240 : 0);
  };

  const popMiniConfetti = () => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const rect = submitRowRef.current?.getBoundingClientRect() || null;
    setConfetti(createMiniConfetti(rect));
    clearTimeout(confettiTimerRef.current);
    confettiTimerRef.current = window.setTimeout(() => setConfetti([]), 1350);
  };

  const student =
    typeof window !== 'undefined' && window.__mentyCareerState?.student
      ? window.__mentyCareerState.student
      : { name: 'Meera Nair', rollNo: '22BCA041', course: 'BCA · Semester 4' };
  const studentId =
    typeof window !== 'undefined' && window.__mentyCareerState?.studentId
      ? window.__mentyCareerState.studentId
      : '22BCA041';

  // Mount portal inside #hubPanelServices and hide legacy markup cleanly
  useEffect(() => {
    const syncHost = () => {
      const panel = document.getElementById('hubPanelServices');
      if (!panel) {
        setHostEl(null);
        return;
      }
      panel.classList.add('sss-host-active');
      let mount = document.getElementById('studentServicesStudioMount');
      if (!mount) {
        mount = document.createElement('div');
        mount.id = 'studentServicesStudioMount';
        panel.appendChild(mount);
      }
      setHostEl((prev) => (prev === mount ? prev : mount));
    };
    syncHost();
    const timer = setInterval(syncHost, 350);
    return () => clearInterval(timer);
  }, []);

  // Compute live completion across the 3 compulsory sections (5 items: 2 + 2 + 1)
  // Supporting certificate (section 3) is non-compulsory and excluded from the meter
  const absenceDone = (form.reason.trim() ? 1 : 0) + (form.dates.trim() ? 1 : 0);
  const authorityDone = (form.hospital.trim() ? 1 : 0) + (form.doctorReg.trim() ? 1 : 0);
  const proofDone = form.fileName ? 1 : 0;
  const signatureDone = signatureData.signed || signatureData.strokes.length > 0 ? 1 : 0;

  const sectionProgress = {
    absence: { done: absenceDone, total: 2, pct: (absenceDone / 2) * 100 },
    authority: { done: authorityDone, total: 2, pct: (authorityDone / 2) * 100 },
    proof: { done: proofDone, total: 1, pct: (proofDone / 1) * 100 },
    signature: { done: signatureDone, total: 1, pct: (signatureDone / 1) * 100 }
  };

  const totalDone = absenceDone + authorityDone + signatureDone;
  const totalFields = 5;
  const totalPct = Math.round((totalDone / totalFields) * 100);

  const handleField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleFile = (file) => {
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    setForm((prev) => ({ ...prev, fileName: file.name, fileSize: `${kb} KB` }));
    if (errors.fileName) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.fileName;
        return next;
      });
    }
  };

  const getPreview = (id) => {
    if (id === 'absence') {
      if (!absenceDone) return 'Diagnosis & date range';
      return form.reason.trim() || form.dates.trim();
    }
    if (id === 'authority') {
      if (!authorityDone) return 'Hospital & physician license';
      return form.hospital.trim() || form.doctorReg.trim();
    }
    if (id === 'proof') {
      return form.fileName ? `${form.fileName} (${form.fileSize})` : 'PDF, PNG, or JPG · max 5 MB';
    }
    return signatureDone ? 'Signed' : 'Draw signature on the line';
  };

  const handleSubmit = async () => {
    const nextErrors = {};
    if (!form.reason.trim()) nextErrors.reason = 'Enter a medical diagnosis or justification';
    if (!form.dates.trim()) nextErrors.dates = 'Enter the absence date range';
    if (!form.hospital.trim()) nextErrors.hospital = 'Enter the hospital or clinic name';
    if (!form.doctorReg.trim()) nextErrors.doctorReg = 'Enter the doctor registration number';
    if (!signatureDone) nextErrors.signature = 'Add your signature before submitting';
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.reason || nextErrors.dates) setOpenSection('absence');
      else if (nextErrors.hospital || nextErrors.doctorReg) setOpenSection('authority');
      else if (nextErrors.signature) setOpenSection('signature');
      return false;
    }

    // Trigger instant celebratory confetti on the exact frame the valid slider submits
    popMiniConfetti();
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/apply-condonation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          reason: form.reason.trim(),
          hospitalName: form.hospital.trim(),
          doctorRegNo: form.doctorReg.trim(),
          medicalLeaveDates: form.dates.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success !== false) {
        setStatus('SUBMITTED_PENDING_REVIEW');
        window.__mentyCareerToast?.('Form 4B submitted for Faculty Mentor & Dean review', 'success');
        return true;
      } else {
        setConfetti([]);
        window.__mentyCareerToast?.(data.message || 'Submission could not be completed', 'error');
        return false;
      }
    } catch {
      setConfetti([]);
      window.__mentyCareerToast?.('Network error submitting Form 4B', 'error');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const isSubmitted = status !== 'NOT_SUBMITTED';
  const activeLifecycleIdx =
    status === 'NOT_SUBMITTED'
      ? -1
      : status === 'SUBMITTED_PENDING_REVIEW'
      ? 1
      : status === 'RECOMMENDED_BY_MENTOR'
      ? 2
      : 3;

  if (!hostEl) return null;

  return createPortal(
    <section className="sss-root" aria-label="Student Services">
      <header className="sss-header">
        <h1 className="sss-h1">Student Services</h1>

        <div className="sss-header-right">
          <button
            type="button"
            className="sss-btn sss-btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={14} strokeWidth={1.7} /> Print / PDF
          </button>
        </div>
      </header>

      <div className="sss-grid">
        {/* Left: Precision Progress Meter + 3-Section Interactive Accordion */}
        <div className="sss-editor-shell">
          <div className="sss-meter-card" role="region" aria-label="Form completion progress">
            <div className="sss-meter-top">
              <span className="sss-meter-label">Filing progress</span>
              <div className="sss-meter-meta">
                <span className="sss-meter-count">
                  {totalDone} of {totalFields} fields
                </span>
                <AnimatedPct value={totalPct} />
              </div>
            </div>

            <div className="sss-seg-track">
              {METER_SECTIONS.map((sec) => {
                const prog = sectionProgress[sec.id];
                const isDone = prog.done === prog.total;
                const isActive = openSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    className={`sss-seg-btn ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
                    onClick={() => setOpenSection(sec.id)}
                    aria-label={`Jump to ${sec.title} (${prog.done}/${prog.total} complete)`}
                  >
                    <div className="sss-seg-rail">
                      <div
                        className={`sss-seg-fill ${isDone ? 'is-done' : ''}`}
                        style={{ width: `${prog.pct}%` }}
                      />
                    </div>
                    <span className={`sss-seg-caption ${isDone ? 'is-centered' : ''}`}>
                      <span>{sec.short}</span>
                      {!isDone && <span>{prog.done}/{prog.total}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sss-accordion">
            {SECTIONS.map((sec) => {
              const prog = sectionProgress[sec.id];
              const isOpen = openSection === sec.id;
              const isDone = prog.done === prog.total;
              const isPartial = prog.done > 0 && !isDone;

              return (
                <div className="sss-acc-item" key={sec.id}>
                  <button
                    type="button"
                    className="sss-acc-trigger"
                    onClick={() => setOpenSection(isOpen ? '' : sec.id)}
                    aria-expanded={isOpen}
                    aria-controls={`sss-panel-${sec.id}`}
                  >
                    <div className="sss-acc-left">
                      <span
                        className={`sss-acc-badge ${isDone ? 'is-done' : isPartial ? 'is-partial' : ''}`}
                      >
                        {isDone ? <Check size={12} strokeWidth={2.2} /> : sec.num}
                      </span>
                      <div className="sss-acc-title-wrap">
                        <span className="sss-acc-title">{sec.title}</span>
                        {!isOpen && (
                          <span className="sss-acc-preview">{getPreview(sec.id)}</span>
                        )}
                      </div>
                    </div>

                    <div className="sss-acc-right">
                      <span className={`sss-acc-fraction ${isDone ? 'is-done' : ''}`}>
                        {prog.done}/{prog.total}
                      </span>
                      <ChevronDown
                        size={15}
                        strokeWidth={1.7}
                        className={`sss-acc-chevron ${isOpen ? 'is-open' : ''}`}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`sss-panel-${sec.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="sss-acc-body">
                          {sec.id === 'absence' && (
                            <>
                              <div className="sss-field">
                                <label htmlFor="sss-reason">Medical diagnosis or justification</label>
                                <input
                                  id="sss-reason"
                                  className="sss-input"
                                  placeholder="e.g. Acute viral fever & inpatient care"
                                  value={form.reason}
                                  aria-invalid={Boolean(errors.reason)}
                                  onChange={(e) => handleField('reason', e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      focusField('sss-dates');
                                    }
                                  }}
                                />
                                {errors.reason && <span className="sss-error">{errors.reason}</span>}
                              </div>
                              <div className="sss-field">
                                <label htmlFor="sss-dates">Absence date range</label>
                                <input
                                  id="sss-dates"
                                  className="sss-input"
                                  placeholder="e.g. 2026-09-02 to 2026-09-12"
                                  value={form.dates}
                                  aria-invalid={Boolean(errors.dates)}
                                  onChange={(e) => handleField('dates', e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      focusField('sss-hospital', 'authority');
                                    }
                                  }}
                                />
                                {errors.dates && <span className="sss-error">{errors.dates}</span>}
                              </div>
                              <div className="sss-acc-next-row">
                                <button
                                  type="button"
                                  className="sss-btn sss-btn-secondary"
                                  onClick={() => setOpenSection('authority')}
                                >
                                  Next: Medical authority <ArrowRight size={13} />
                                </button>
                              </div>
                            </>
                          )}

                          {sec.id === 'authority' && (
                            <>
                              <div className="sss-grid-2">
                                <div className="sss-field">
                                  <label htmlFor="sss-hospital">Hospital / clinic</label>
                                  <input
                                    id="sss-hospital"
                                    className="sss-input"
                                    placeholder="St. Luke Teaching Hospital"
                                    value={form.hospital}
                                    aria-invalid={Boolean(errors.hospital)}
                                    onChange={(e) => handleField('hospital', e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        focusField('sss-reg');
                                      }
                                    }}
                                  />
                                  {errors.hospital && <span className="sss-error">{errors.hospital}</span>}
                                </div>
                                <div className="sss-field">
                                  <label htmlFor="sss-reg">Doctor registration no.</label>
                                  <input
                                    id="sss-reg"
                                    className="sss-input"
                                    placeholder="MED-REG-KA-99418"
                                    value={form.doctorReg}
                                    aria-invalid={Boolean(errors.doctorReg)}
                                    onChange={(e) => handleField('doctorReg', e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        setOpenSection('proof');
                                      }
                                    }}
                                  />
                                  {errors.doctorReg && <span className="sss-error">{errors.doctorReg}</span>}
                                </div>
                              </div>
                              <div className="sss-acc-next-row">
                                <button
                                  type="button"
                                  className="sss-btn sss-btn-secondary"
                                  onClick={() => setOpenSection('proof')}
                                >
                                  Next: Upload certificate <ArrowRight size={13} />
                                </button>
                              </div>
                            </>
                          )}

                          {sec.id === 'proof' && (
                            <>
                              <input
                                ref={fileInputRef}
                                type="file"
                                hidden
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) => handleFile(e.target.files?.[0])}
                              />
                              {form.fileName ? (
                                <div className="sss-file-chip">
                                  <span className="sss-file-chip-left">
                                    <FileCheck2 size={15} strokeWidth={1.7} />
                                    <span className="sss-file-name">{form.fileName}</span>
                                    {form.fileSize && <span style={{ opacity: 0.7 }}>{form.fileSize}</span>}
                                  </span>
                                  <button
                                    type="button"
                                    className="sss-file-remove"
                                    onClick={() => setForm((p) => ({ ...p, fileName: '', fileSize: '' }))}
                                    aria-label="Remove attached certificate"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className={`sss-dropzone ${isDrag ? 'is-drag' : ''}`}
                                  onClick={() => fileInputRef.current?.click()}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    setIsDrag(true);
                                  }}
                                  onDragLeave={() => setIsDrag(false)}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDrag(false);
                                    handleFile(e.dataTransfer.files?.[0]);
                                  }}
                                >
                                  <UploadCloud size={22} strokeWidth={1.6} />
                                  <span style={{ fontSize: '0.86rem', fontWeight: 500, color: 'var(--sss-ink)' }}>
                                    Drop medical certificate or click to browse
                                  </span>
                                  <span style={{ fontSize: '0.75rem' }}>PDF, PNG, JPG · Max 5 MB</span>
                                </button>
                              )}
                              <div className="sss-acc-next-row">
                                <button
                                  type="button"
                                  className="sss-btn sss-btn-secondary"
                                  onClick={() => setOpenSection('signature')}
                                >
                                  Next: Student signature <ArrowRight size={13} />
                                </button>
                              </div>
                            </>
                          )}

                          {sec.id === 'signature' && (
                            <>
                              <SignaturePad
                                pen={48}
                                smooth={52}
                                corner={14}
                                onChange={(data) => {
                                  setSignatureData(data);
                                  clearTimeout(sigCloseTimerRef.current);
                                  if (data.signed) {
                                    // Let the Signed pill finish folding, then retract the 4th accordion segment
                                    sigCloseTimerRef.current = window.setTimeout(() => {
                                      setOpenSection((prev) => (prev === 'signature' ? '' : prev));
                                    }, 720);
                                  }
                                  if (errors.signature && (data.signed || data.strokes.length > 0)) {
                                    setErrors((prev) => {
                                      const next = { ...prev };
                                      delete next.signature;
                                      return next;
                                    });
                                  }
                                }}
                              />
                              {errors.signature && <span className="sss-error">{errors.signature}</span>}
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          <div className="sss-submit-row" ref={submitRowRef}>
            <SlideToConfirm
              label={submitting ? 'Submitting...' : 'Slide to submit'}
              confirmedLabel="Submitted"
              fullWidth
              ready={totalPct === 100}
              disabled={submitting}
              stayConfirmed={isSubmitted}
              onConfirm={handleSubmit}
            />
          </div>
        </div>

        {/* Right: Crisp Live Official Paper Form 4B + Honest Lifecycle */}
        <div className="sss-desk">
          <article className="sss-paper" aria-label="Live Form 4B dossier preview">
            <div className="sss-paper-head">
              <div>
                <h2>Form 4B — Medical Condonation</h2>
                <span className="sss-paper-meta">Ordinance ORD-2026-§4.4 · Fall 2026</span>
              </div>
              <span className="sss-paper-meta">{student.rollNo}</span>
            </div>

            <table className="sss-paper-table">
              <tbody>
                <tr>
                  <td>Student</td>
                  <td>
                    {student.name} · {student.course}
                  </td>
                </tr>
                <tr>
                  <td>Diagnosis / Justification</td>
                  <td>{form.reason.trim() || '—'}</td>
                </tr>
                <tr>
                  <td>Absence dates</td>
                  <td>{form.dates.trim() || '—'}</td>
                </tr>
                <tr>
                  <td>Hospital / Clinic</td>
                  <td>{form.hospital.trim() || '—'}</td>
                </tr>
                <tr>
                  <td>Physician license</td>
                  <td>{form.doctorReg.trim() || '—'}</td>
                </tr>
                <tr>
                  <td>Supporting proof</td>
                  <td>{form.fileName || 'None attached'}</td>
                </tr>
              </tbody>
            </table>

            <div className="sss-paper-sig-row">
              <div className="sss-paper-sig-block">
                <div className="sss-paper-sig-box">
                  {signatureData.strokes.length > 0 ? (
                    <svg
                      className="sss-paper-sig-svg"
                      viewBox={`0 0 ${SIGNATURE_W} ${SIGNATURE_H}`}
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      role="img"
                      aria-label={`Signature of ${student.name}`}
                    >
                      {signatureData.strokes.map((s, i) =>
                        renderSignaturePieces(s, s.length, `paper-sig-${i}`)
                      )}
                    </svg>
                  ) : (
                    <span className="sss-paper-sig-placeholder">—</span>
                  )}
                </div>
                <span className="sss-paper-sig-caption">Student signature · {student.name}</span>
              </div>
              <span className="sss-paper-sig-caption">
                {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>

            <div className={`sss-paper-seal ${isSubmitted ? 'is-submitted' : ''}`}>
              <span>
                {isSubmitted ? 'SUBMITTED · MENTOR REVIEW PENDING' : 'DRAFT · NOT YET SUBMITTED'}
              </span>
              <span>INR 500 / course</span>
            </div>
          </article>

          <div className="sss-lifecycle" aria-label="Endorsement lifecycle">
            {LIFECYCLE_STEPS.map((st, idx) => {
              const isDone = isSubmitted && idx < activeLifecycleIdx;
              const isActive = isSubmitted && idx === activeLifecycleIdx;
              return (
                <div
                  key={st.id}
                  className={`sss-life-step ${isDone ? 'is-done' : ''} ${isActive ? 'is-active' : ''}`}
                >
                  <span className="sss-life-bar" />
                  <span>{st.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {confetti.length > 0 && typeof document !== 'undefined' && createPortal(
        <div className="sss-confetti-layer" aria-hidden="true">
          {confetti.map((p) => (
            <span
              key={p.id}
              className="sss-confetti-piece"
              style={{
                left: p.left,
                top: p.top,
                width: p.w,
                height: p.h,
                background: p.color,
                borderRadius: p.round ? '999px' : '2px',
                '--dx': p.dx,
                '--dy-peak': p.dyPeak,
                '--dy': p.dy,
                '--rot': p.rot,
                '--dur': p.dur
              }}
            />
          ))}
        </div>,
        document.body
      )}
    </section>,
    hostEl
  );
}
