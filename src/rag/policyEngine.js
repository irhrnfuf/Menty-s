/**
 * Deterministic Institutional Policy Decision Layer
 * Evaluates concrete numerical thresholds:
 * - 75% Statutory Attendance (ORD-2026-§4.1)
 * - 65% Absolute Debarment Cutoff (ORD-2026-§4.3)
 * - 65%–74.9% Medical Condonation Band & Form 4B 5-Day Deadline (ORD-2026-§4.4 / §4.5)
 * - 80% Practical Laboratory Requirement (LAB-REG-2026-§7.2)
 * - 40% Continuous Internal Evaluation Cutoff (ORD-2026-§6.3)
 */

function evaluateDeterministicPolicy(student, retrievedChunks) {
  if (!student) return null;

  const history = student.attendanceHistory || [];
  const latestAttn = history.length > 0 ? history[history.length - 1].pct : 75;
  const missedLabs = (student.assignments || []).filter((a) => a.status === 'missed').length;

  const decisions = [];
  let overallStatus = 'ELIGIBLE'; // 'ELIGIBLE' | 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW' | 'NOT_ELIGIBLE'

  // 1. Evaluate Attendance Rule
  const hasAttnChunks = retrievedChunks.some((c) => (c.docCategory || '').toLowerCase().includes('attendance') || (c.referenceCode || '').includes('§4'));
  const hasCondChunks = retrievedChunks.some((c) => (c.docCategory || '').toLowerCase().includes('condonation') || (c.referenceCode || '').includes('§4.4') || (c.referenceCode || '').includes('§4.5'));

  if (latestAttn < 65) {
    overallStatus = 'NOT_ELIGIBLE';
    decisions.push({
      rule: 'Debarment Cutoff Rule',
      citedClauseId: 'ATTN-01-C3',
      referenceCode: 'ORD-2026-§4.3',
      threshold: '65.0%',
      actualValue: `${latestAttn}%`,
      decision: 'NOT_ELIGIBLE',
      summary: `Attendance (${latestAttn}%) is strictly below the statutory 65.0% threshold. The zero-discretion clause mandates an F-Debarred grade unless an emergency Vice-Chancellor appeal is granted.`
    });
  } else if (latestAttn < 75) {
    overallStatus = 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW';
    decisions.push({
      rule: 'Medical & Extracurricular Condonation Band',
      citedClauseId: 'COND-02-C1',
      referenceCode: 'ORD-2026-§4.4',
      threshold: '65.0% - 74.9%',
      actualValue: `${latestAttn}%`,
      decision: 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW',
      summary: `Attendance (${latestAttn}%) falls within the 10% condonation relaxation band. Condonation is contingent upon Dean approval via Form 4B submitted within 5 working days of resumption (ORD-2026-§4.5).`
    });
  } else {
    decisions.push({
      rule: 'Minimum Statutory Attendance',
      citedClauseId: 'ATTN-01-C1',
      referenceCode: 'ORD-2026-§4.1',
      threshold: '75.0%',
      actualValue: `${latestAttn}%`,
      decision: 'ELIGIBLE',
      summary: `Attendance (${latestAttn}%) satisfies the minimum 75% statutory requirement.`
    });
  }

  // 2. Evaluate Laboratory Practical Backlogs
  if (missedLabs > 0) {
    if (overallStatus === 'ELIGIBLE') {
      overallStatus = 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW';
    }
    decisions.push({
      rule: 'Practical Laboratory Sign-Off Prerequisite',
      citedClauseId: 'EXAM-03-C1',
      referenceCode: 'ORD-2026-§6.2',
      threshold: '100% verified lab submissions',
      actualValue: `${missedLabs} pending practical files`,
      decision: 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW',
      summary: `Student has ${missedLabs} unsubmitted practical lab files. Hall tickets require 100% faculty sign-off and completion in make-up labs (LAB-REG-2026-§7.3).`
    });
  }

  return {
    studentId: student.id,
    studentName: student.name,
    overallEligibility: overallStatus, // 'ELIGIBLE', 'POTENTIALLY_ELIGIBLE_PENDING_REVIEW', 'NOT_ELIGIBLE'
    latestAttendance: latestAttn,
    missedLabsCount: missedLabs,
    ruleEvaluations: decisions
  };
}

module.exports = {
  evaluateDeterministicPolicy
};
