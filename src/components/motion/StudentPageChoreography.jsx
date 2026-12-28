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
  /(^|\s)(hub-home-grid|hub-main-col|hub-side-col|wm-widget-zone|wm-apple-widget-grid|sss-host-mount|sss-grid|sss-layout|sss-desk|sss-form-col|cs-host-mount|cs-grid|cs-body|cs-main|sap-host-mount|sap-grid|sap-course-grid|sap-cards|pdp-host-mount|pdp-grid|pdp-body|smv-host-mount|smv-grid|smv-layout|agx-grid|st-grid|sn-grid|sc-grid|astrix-home-shell|astrix-metric-grid|dean-canvas-section|dean-canvas-stack|dean-module-panel|dean-analytics-grid|insights-grid|insights-charts-grid|mentor-overview-grid|mentor-metrics-grid|mentor-panels-grid)(\s|$)/;

const PORTAL_HOST_IDS = new Set([
  'studentMainWidgetsMount',
  'studentCopilotDockMount',
  'studentAcademicsMount',
  'studentCareerMount',
  'studentServicesMount',
  'studentProductivityMount',
  'studentMentorMount',
  'studentOrbitalHeaderMount',
  'mentorOrbitalHeaderMount',
  'deanOrbitalHeaderMount',
  'mentorSinglePageMount',
  'deanSinglePageMount',
  'mentorModCalendarMount',
  'deanModCalendarMount',
  'calendarView',
  'insightsView',
  'messagesView'
]);

const SKIP_SELECTOR =
  '.dan-layer, .dan-orb, .dan-scrim, .menty-esel-menu, .modal-backdrop, .menty-sidebar-dock, .wg-drawer, [role="dialog"]';

function isElementVisible(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.hidden) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  return true;
}

function isVisibleNode(el) {
  if (!isElementVisible(el)) return false;
  if (el.matches(SKIP_SELECTOR)) return false;
  const style = window.getComputedStyle(el);
  if (style.position === 'fixed') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 12 && rect.height > 12;
}

/**
 * Unwraps transparent `display: contents` containers and portal/grid wrappers
 * so we collect the actual visual cards & sections in reading order.
 */
function collectVisualBlocks(root, depth = 0) {
  if (!root || depth > 5) return [];
  const blocks = [];
  const children = Array.from(root.children);

  for (const child of children) {
    if (child.hidden) continue;
    const tag = child.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK' || tag === 'TEMPLATE') continue;
    if (child.matches(SKIP_SELECTOR)) continue;
    if (child.getAttribute('aria-hidden') === 'true' && !child.querySelector('h1, h2, h3, article, section')) {
      continue;
    }

    const cs = window.getComputedStyle(child);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (cs.position === 'fixed') continue;

    const classNameStr = typeof child.className === 'string' ? child.className : '';
    const hasBorderOrCardBg =
      (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ||
      parseFloat(cs.borderTopWidth || '0') > 0;

    const isTransparentGridOrFlex =
      depth < 4 &&
      !hasBorderOrCardBg &&
      (cs.display === 'grid' || cs.display === 'flex' || cs.display === 'block') &&
      child.children.length > 1 &&
      !child.matches('header, nav, ul, button, a, article, h1, h2, h3, p, table');

    const isPortalHost =
      cs.display === 'contents' ||
      LAYOUT_WRAPPER_RE.test(classNameStr) ||
      isTransparentGridOrFlex ||
      PORTAL_HOST_IDS.has(child.id);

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

  // Sort by visual top-to-bottom, then left-to-right (respects CSS `order`)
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

function resolveActiveWorkspaceTarget(pathname) {
  // ── STUDENT INTERFACE ────────────────────────────────────────────────────
  if (pathname.startsWith('/student')) {
    // Campus Life is a full-bleed 3D Fibonacci sphere canvas — keep it untouched
    if (pathname.startsWith('/student/campus')) return null;

    // Standalone Student React pages (/student/projects, /student/tasks, /student/notes, /student/calendar)
    if (
      pathname.startsWith('/student/projects') ||
      pathname.startsWith('/student/tasks') ||
      pathname.startsWith('/student/notes') ||
      pathname.startsWith('/student/calendar')
    ) {
      const root =
        document.querySelector('.agx-main') ||
        document.querySelector('.sn-main') ||
        document.querySelector('main') ||
        document.querySelector('#root > div > div');
      return root ? { root, key: `student-standalone:${pathname}` } : null;
    }

    const expectedId = STUDENT_PANEL_BY_ROUTE[pathname];
    if (expectedId) {
      const target = document.getElementById(expectedId);
      if (target && isElementVisible(target)) {
        if (expectedId === 'messagesView' || expectedId === 'mentorModAiCopilot' || target.classList.contains('active')) {
          return { root: target, key: `student:${expectedId}` };
        }
      }
    }

    // Fallback: active panel inside #student-portal
    const portal = document.getElementById('student-portal');
    if (portal && isElementVisible(portal)) {
      const activePanel = portal.querySelector('.hub-tab-panel.active:not([hidden])');
      if (activePanel && activePanel.id !== 'hubPanelCampus' && isElementVisible(activePanel)) {
        return { root: activePanel, key: `student:${activePanel.id}` };
      }
    }

    const msgView = document.getElementById('messagesView');
    if (msgView && isElementVisible(msgView)) {
      return { root: msgView, key: 'student:messagesView' };
    }

    return null;
  }

  // ── MENTOR INTERFACE ─────────────────────────────────────────────────────
  if (pathname.startsWith('/mentor')) {
    const messagesView = document.getElementById('messagesView');
    if (messagesView && isElementVisible(messagesView)) {
      return { root: messagesView, key: 'mentor:messagesView' };
    }

    const insightsView = document.getElementById('insightsView');
    if (insightsView && isElementVisible(insightsView)) {
      return { root: insightsView, key: 'mentor:insightsView' };
    }

    const calendarView = document.getElementById('calendarView');
    if (calendarView && isElementVisible(calendarView)) {
      return { root: calendarView, key: 'mentor:calendarView' };
    }

    const singleHost = document.getElementById('mentorSinglePageHost');
    if (singleHost && isElementVisible(singleHost)) {
      const title = document.getElementById('mentorSinglePageTitle')?.textContent?.trim() || 'module';
      return { root: singleHost, key: `mentor:single:${title}` };
    }

    const mentorHome = document.getElementById('mentorHomeView');
    const dash = document.getElementById('dashboard');
    if (dash && isElementVisible(dash) && mentorHome && isElementVisible(mentorHome)) {
      return { root: mentorHome, key: 'mentor:home' };
    }

    return null;
  }

  // ── DEAN INTERFACE ───────────────────────────────────────────────────────
  if (pathname.startsWith('/dean')) {
    const deanConsole = document.getElementById('dean-console');
    if (!deanConsole || !isElementVisible(deanConsole)) return null;

    const singleHost = document.getElementById('deanSinglePageHost');
    if (singleHost && isElementVisible(singleHost)) {
      const title = document.getElementById('deanSinglePageTitle')?.textContent?.trim() || 'module';
      return { root: singleHost, key: `dean:single:${title}` };
    }

    const deanHome = document.getElementById('deanAstrixHome');
    if (deanHome && isElementVisible(deanHome)) {
      return { root: deanHome, key: 'dean:home' };
    }

    return null;
  }

  return null;
}

export default function StudentPageChoreography() {
  const { pathname } = useLocation();
  const activeRunRef = useRef({ timer: 0, cleanups: [] });
  // Track last animated target key + how many blocks we animated for it, plus timestamp
  const lastRunMetaRef = useRef({ key: '', blockCount: 0, at: 0 });

  useEffect(() => {
    const isWorkspaceRoute =
      pathname.startsWith('/student') ||
      pathname.startsWith('/mentor') ||
      pathname.startsWith('/dean');

    const clearActiveRun = () => {
      const run = activeRunRef.current;
      clearTimeout(run.timer);
      run.cleanups.forEach((fn) => fn());
      run.cleanups = [];
    };

    if (!isWorkspaceRoute || pathname.startsWith('/student/campus')) {
      clearActiveRun();
      lastRunMetaRef.current = { key: '', blockCount: 0, at: 0 };
      return undefined;
    }

    const triggerWave = () => {
      const target = resolveActiveWorkspaceTarget(pathname);
      if (!target || !target.root) return false;

      const blocks = collectVisualBlocks(target.root);
      // Do NOT record signature if the lazy portal hasn't rendered its cards yet!
      if (blocks.length === 0) return false;

      const now = Date.now();
      const prev = lastRunMetaRef.current;
      const sameKey = prev.key === target.key;

      // If we already animated this exact view with real blocks, don't re-animate
      // on incidental DOM mutations (clock ticks, hover tooltips, input typing).
      // Allow a single upgrade pass within 900ms if a lazy portal just mounted
      // significantly more cards than the initial skeleton/header.
      if (sameKey) {
        const isLazyUpgrade = blocks.length > prev.blockCount && now - prev.at < 900;
        if (!isLazyUpgrade) return true;
      }

      lastRunMetaRef.current = { key: target.key, blockCount: blocks.length, at: now };

      // Interrupt any in-flight wave cleanly (interrupt-ui rule)
      clearActiveRun();

      // Strip previous animation class synchronously and flush once so the wave
      // starts on the VERY FIRST painted frame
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

      return true;
    };

    // Reset last key on pathname change so navigating back always replays smoothly
    lastRunMetaRef.current = { key: '', blockCount: 0, at: 0 };

    // Run immediately + short retries for React.lazy portals and async workspace switches
    triggerWave();
    const timers = [
      window.setTimeout(triggerWave, 50),
      window.setTimeout(triggerWave, 160),
      window.setTimeout(triggerWave, 360),
      window.setTimeout(triggerWave, 650)
    ];

    // Debounced trigger for DOM mutations (lazy portal mounts, tab switches, Dean/Mentor subpage switches)
    let mutRaf = 0;
    const scheduleWave = () => {
      if (mutRaf) return;
      mutRaf = window.requestAnimationFrame(() => {
        mutRaf = 0;
        triggerWave();
      });
    };

    const observers = [];
    const observeEl = (el, opts) => {
      if (!el) return;
      const obs = new MutationObserver(scheduleWave);
      obs.observe(el, opts);
      observers.push(obs);
    };

    if (pathname.startsWith('/student')) {
      // Fix: actual Student workspace section ID is #student-portal (not #studentDashboardView)
      observeEl(document.getElementById('student-portal'), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['class', 'hidden', 'style']
      });
      observeEl(document.getElementById('messagesView'), {
        childList: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style']
      });
    } else if (pathname.startsWith('/mentor')) {
      observeEl(document.getElementById('dashboard'), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style']
      });
      observeEl(document.getElementById('insightsView'), {
        childList: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style']
      });
      observeEl(document.getElementById('calendarView'), {
        childList: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style']
      });
      observeEl(document.getElementById('messagesView'), {
        childList: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style']
      });
    } else if (pathname.startsWith('/dean')) {
      observeEl(document.getElementById('dean-console'), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['hidden', 'class', 'style']
      });
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
      if (mutRaf) cancelAnimationFrame(mutRaf);
      observers.forEach((o) => o.disconnect());
      clearActiveRun();
    };
  }, [pathname]);

  return null;
}
