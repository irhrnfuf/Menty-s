'use client';

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import './student-page-choreography.css';

/* Legible, expressive drop-down wave with shrinking gaps:
   Each card visibly drops into place one after the next without dragging on.
   Tail items (7+) land together so long pages stay snappy. */
const WAVE_STEPS = [
  { delay: 0, dur: 440, drop: -22 },
  { delay: 85, dur: 430, drop: -20 },
  { delay: 165, dur: 420, drop: -18 },
  { delay: 240, dur: 410, drop: -17 },
  { delay: 310, dur: 400, drop: -16 },
  { delay: 375, dur: 390, drop: -15 },
  { delay: 435, dur: 380, drop: -14 },
  { delay: 490, dur: 370, drop: -13 }
];

const LAYOUT_WRAPPER_RE =
  /(^|\s)(hub-home-grid|hub-main-col|hub-side-col|wm-widget-zone|wm-apple-widget-grid|sss-host-mount|sss-grid|sss-layout|sss-desk|sss-form-col|cs-host-mount|cs-grid|cs-body|cs-main|sap-host-mount|sap-grid|sap-course-grid|sap-cards|pdp-host-mount|pdp-grid|pdp-body|smv-host-mount|smv-grid|smv-layout|agx-grid|st-grid|sn-grid|sc-grid)(\s|$)/;

function isVisibleNode(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.hidden) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (style.position === 'fixed') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/**
 * Unwraps transparent `display: contents` containers (like #hubPanelHome's
 * .hub-home-grid / #studentMainWidgetsMount / .mmw-student-slot) so we collect
 * the actual visual cards & sections in reading order.
 */
function collectVisualBlocks(root, depth = 0) {
  if (!root || depth > 5) return [];
  const blocks = [];
  const children = Array.from(root.children);

  for (const child of children) {
    if (child.hidden) continue;
    const tag = child.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'TEMPLATE') continue;
    if (child.getAttribute('aria-hidden') === 'true' && !child.querySelector('h1, h2, h3, article, section')) {
      continue;
    }

    const cs = window.getComputedStyle(child);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (cs.position === 'fixed') continue;

    // Unwrap display:contents, portal mounts, or multi-card layout grids
    // so individual cards drop in one after the next instead of moving as one giant block
    const classNameStr = typeof child.className === 'string' ? child.className : '';
    const hasBorderOrCardBg =
      (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ||
      parseFloat(cs.borderTopWidth || '0') > 0;

    const isTransparentGridOrFlex =
      depth < 4 &&
      !hasBorderOrCardBg &&
      (cs.display === 'grid' || cs.display === 'flex' || cs.display === 'block') &&
      child.children.length > 1 &&
      !child.matches('header, nav, ul, button, a, article, h1, h2, h3, p');

    const isPortalHost =
      cs.display === 'contents' ||
      LAYOUT_WRAPPER_RE.test(classNameStr) ||
      isTransparentGridOrFlex ||
      child.id === 'studentMainWidgetsMount' ||
      child.id === 'studentCopilotDockMount' ||
      child.id === 'studentAcademicsMount' ||
      child.id === 'studentCareerMount' ||
      child.id === 'studentServicesMount' ||
      child.id === 'studentProductivityMount' ||
      child.id === 'studentMentorMount';

    if (isPortalHost) {
      blocks.push(...collectVisualBlocks(child, depth + 1));
      continue;
    }

    // If this single wrapper is the entire studio page (<section class="sss-studio">, etc.),
    // step one level inside so its header + cards drop in one after the next.
    if (
      depth <= 1 &&
      children.filter((c) => !c.hidden && window.getComputedStyle(c).display !== 'none').length === 1 &&
      child.children.length > 1
    ) {
      blocks.push(...collectVisualBlocks(child, depth + 1));
      continue;
    }

    if (isVisibleNode(child)) {
      blocks.push(child);
    }
  }

  // Sort by visual top-to-bottom, then left-to-right (respects CSS `order` on #hubPanelHome!)
  blocks.sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    if (Math.abs(ra.top - rb.top) > 18) return ra.top - rb.top;
    return ra.left - rb.left;
  });

  return blocks;
}

const STUDENT_PANEL_BY_ROUTE = {
  '/student': 'hubPanelHome',
  '/student/': 'hubPanelHome',
  '/student/academics': 'hubPanelAcademics',
  '/student/productivity': 'hubPanelProductivity',
  '/student/career': 'hubPanelCareer',
  '/student/services': 'hubPanelServices',
  '/student/mentor': 'hubPanelMentor',
  '/student/messages': 'messagesView',
  '/student/ai-copilot': 'mentorModAiCopilot'
};

function resolveStudentRoot(pathname) {
  if (!pathname.startsWith('/student')) return null;
  // Campus Life is a full-bleed 3D Fibonacci sphere canvas — keep it untouched
  if (pathname.startsWith('/student/campus')) return null;

  // Standalone Student React pages (/student/projects, /student/tasks, /student/notes, /student/calendar)
  if (
    pathname.startsWith('/student/projects') ||
    pathname.startsWith('/student/tasks') ||
    pathname.startsWith('/student/notes') ||
    pathname.startsWith('/student/calendar')
  ) {
    return (
      document.querySelector('.agx-main') ||
      document.querySelector('.sn-main') ||
      document.querySelector('main') ||
      document.querySelector('#root > div > div')
    );
  }

  // Exact panel lookup for Student workspace tabs
  const expectedId = STUDENT_PANEL_BY_ROUTE[pathname];
  if (expectedId) {
    const target = document.getElementById(expectedId);
    if (target && !target.hidden) {
      if (expectedId === 'messagesView' || expectedId === 'mentorModAiCopilot') {
        return target;
      }
      if (target.classList.contains('active')) {
        return target;
      }
    }
    return null;
  }

  const activePanel = document.querySelector('#studentDashboardView .hub-tab-panel.active:not([hidden])');
  if (activePanel && activePanel.id !== 'hubPanelCampus') {
    return activePanel;
  }

  return null;
}

export default function StudentPageChoreography() {
  const { pathname } = useLocation();
  const activeRunRef = useRef({ raf1: 0, raf2: 0, timer: 0, cleanups: [] });
  const lastSignatureRef = useRef('');

  useEffect(() => {
    const clearActiveRun = () => {
      const run = activeRunRef.current;
      cancelAnimationFrame(run.raf1);
      cancelAnimationFrame(run.raf2);
      clearTimeout(run.timer);
      run.cleanups.forEach((fn) => fn());
      run.cleanups = [];
    };

    const triggerWave = (forceKey) => {
      if (!pathname.startsWith('/student') || pathname.startsWith('/student/campus')) {
        clearActiveRun();
        lastSignatureRef.current = '';
        return;
      }

      const root = resolveStudentRoot(pathname);
      if (!root) return;

      const sig = `${pathname}::${root.id || root.className}::${forceKey}`;
      if (sig === lastSignatureRef.current) return;
      lastSignatureRef.current = sig;

      // Interrupt any in-flight wave cleanly (interrupt-ui rule)
      clearActiveRun();

      const blocks = collectVisualBlocks(root);
      if (blocks.length === 0) return;

      // Strip previous animation class synchronously and flush once so the wave
      // starts on the VERY FIRST painted frame (zero 2-frame flash before dropping)
      blocks.forEach((el) => {
        el.classList.remove('st-drop-item');
        el.style.removeProperty('--st-drop-delay');
        el.style.removeProperty('--st-drop-dur');
        el.style.removeProperty('--st-drop-y');
      });

      void blocks[0]?.offsetHeight;

      blocks.forEach((el, idx) => {
        const step = WAVE_STEPS[Math.min(idx, WAVE_STEPS.length - 1)];
        el.style.setProperty('--st-drop-delay', `${step.delay}ms`);
        el.style.setProperty('--st-drop-dur', `${step.dur}ms`);
        el.style.setProperty('--st-drop-y', `${step.drop}px`);
        el.classList.add('st-drop-item');

        const onEnd = (ev) => {
          if (ev.target !== el) return;
          el.classList.remove('st-drop-item');
          el.style.removeProperty('--st-drop-delay');
          el.style.removeProperty('--st-drop-dur');
          el.style.removeProperty('--st-drop-y');
          el.removeEventListener('animationend', onEnd);
        };
        el.addEventListener('animationend', onEnd);
        activeRunRef.current.cleanups.push(() => {
          el.removeEventListener('animationend', onEnd);
          el.classList.remove('st-drop-item');
          el.style.removeProperty('--st-drop-delay');
          el.style.removeProperty('--st-drop-dur');
          el.style.removeProperty('--st-drop-y');
        });
      });

      // Safety cleanup after max wave duration + buffer
      activeRunRef.current.timer = window.setTimeout(() => {
        activeRunRef.current.cleanups.forEach((fn) => fn());
        activeRunRef.current.cleanups = [];
      }, 1150);
    };

    // Run immediately on route change, plus two short retries for portal/lazy mounts
    triggerWave('route');
    const lateTimer1 = window.setTimeout(() => {
      const root = resolveStudentRoot(pathname);
      if (root && !lastSignatureRef.current.startsWith(`${pathname}::${root.id || root.className}`)) {
        triggerWave('late1');
      }
    }, 60);
    const lateTimer2 = window.setTimeout(() => {
      const root = resolveStudentRoot(pathname);
      if (root && !lastSignatureRef.current.startsWith(`${pathname}::${root.id || root.className}`)) {
        triggerWave('late2');
      }
    }, 180);

    // Observe active panel switches inside #studentDashboardView & #messagesView
    const observers = [];
    const view = document.getElementById('studentDashboardView');
    if (view && pathname.startsWith('/student')) {
      const obs = new MutationObserver(() => {
        const activePanel = view.querySelector('.hub-tab-panel.active:not([hidden])');
        if (activePanel && activePanel.id !== 'hubPanelCampus') {
          triggerWave(`panel-${activePanel.id}`);
        }
      });
      obs.observe(view, {
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'hidden']
      });
      observers.push(obs);
    }

    const msgView = document.getElementById('messagesView');
    if (msgView && pathname.startsWith('/student/messages')) {
      const obs = new MutationObserver(() => {
        if (!msgView.hidden) {
          triggerWave('panel-messagesView');
        }
      });
      obs.observe(msgView, { attributes: true, attributeFilter: ['hidden', 'class'] });
      observers.push(obs);
    }

    return () => {
      clearTimeout(lateTimer1);
      clearTimeout(lateTimer2);
      observers.forEach((o) => o.disconnect());
      clearActiveRun();
    };
  }, [pathname]);

  return null;
}
