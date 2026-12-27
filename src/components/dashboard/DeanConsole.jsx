import { memo, useEffect } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';
import DeanPerformanceAnalytics from './DeanPerformanceAnalytics.jsx';
import DeanAnalyticsOrbNode from './DeanAnalyticsOrbNode.jsx';
import { exportDeanReportPdf } from '../../utils/exportDeanReportPdf.js';
import './dean-editorial.css';

function DeanConsole() {
  useEffect(() => {
    window.__mentyExportDeanPdf = exportDeanReportPdf;
    return () => {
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
