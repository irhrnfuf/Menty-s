import { memo, useEffect } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';
import DeanPerformanceAnalytics from './DeanPerformanceAnalytics.jsx';
import DeanAnalyticsOrbNode from './DeanAnalyticsOrbNode.jsx';
import { exportDeanReportPdf } from '../../utils/exportDeanReportPdf.js';
import './dean-editorial.css';

function getDeanGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning, Dr. Jenkins.';
  if (hour < 17) return 'Good afternoon, Dr. Jenkins.';
  return 'Good evening, Dr. Jenkins.';
}

function DeanConsole() {
  useEffect(() => {
    window.__mentyExportDeanPdf = exportDeanReportPdf;
    const syncGreeting = () => {
      const titleEl = document.getElementById('deanGreetingTitle');
      if (titleEl) titleEl.textContent = getDeanGreeting();
    };
    syncGreeting();
    const id = window.setInterval(syncGreeting, 30000);
    return () => {
      window.clearInterval(id);
      if (window.__mentyExportDeanPdf === exportDeanReportPdf) {
        delete window.__mentyExportDeanPdf;
      }
    };
  }, []);

  return (
    <>
      <LegacyMarkup selector="#dean-console" />
      <DeanPerformanceAnalytics />
      <DeanAnalyticsOrbNode />
    </>
  );
}

export default memo(DeanConsole);
